import { WebSocketServer } from 'ws';
import * as Y from 'yjs';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as syncProtocol from 'y-protocols/sync';
import { encoding, decoding } from 'lib0';
import YjsDocument from '../models/YjsDocument.js';
import { logError } from "./logError.js";

const wsReadyStateOpen = 1;
const docs = new Map(); // docname -> Promise<Y.Doc>
const docAwareness = new Map(); // docname -> Awareness, while anyone is connected
const docConnections = new Map(); // docname -> Set<conn>
const saveTimers = new Map(); // docname -> Timeout (debounced persistence)
const evictTimers = new Map(); // docname -> Timeout (idle-doc memory cleanup)
const messageSync = 0;
const messageAwareness = 1;

// How long to wait after the last edit before persisting to MongoDB.
// Debounced rather than "save on every keystroke" — a live typing session
// can produce many Yjs updates per second, and writing to Mongo on every
// one of them would be both slow and unnecessary (we only need the doc
// durable if the process is about to go away, or after activity settles).
const SAVE_DEBOUNCE_MS = 3000;

// How long an idle (zero-connection) document stays in memory before being
// evicted, so a user briefly reloading the page doesn't force a reload
// from MongoDB on every navigation, while a long-abandoned session's
// memory still gets reclaimed eventually.
const EVICT_GRACE_MS = 30000;

async function loadPersistedState(docname) {
  try {
    const record = await YjsDocument.findOne({ docName: docname }).lean();
    return record?.state ?? null;
  } catch (err) {
    // A load failure should not prevent collaboration from working — it
    // just means this session starts from an empty document instead of
    // its last persisted state. Fail open, not closed.
    logError(`yjs-server: failed to load persisted state for "${docname}":`, err);
    return null;
  }
}

async function persistState(docname, doc) {
  try {
    const state = Buffer.from(Y.encodeStateAsUpdate(doc));
    await YjsDocument.findOneAndUpdate(
      { docName: docname },
      { docName: docname, state },
      { upsert: true }
    );
  } catch (err) {
    logError(`yjs-server: failed to persist state for "${docname}":`, err);
  }
}

function scheduleSave(docname, doc) {
  clearTimeout(saveTimers.get(docname));
  saveTimers.set(
    docname,
    setTimeout(() => {
      saveTimers.delete(docname);
      persistState(docname, doc);
    }, SAVE_DEBOUNCE_MS)
  );
}

function cancelEviction(docname) {
  const timer = evictTimers.get(docname);
  if (timer) {
    clearTimeout(timer);
    evictTimers.delete(docname);
  }
}

function scheduleEviction(docname, doc) {
  cancelEviction(docname);
  evictTimers.set(
    docname,
    setTimeout(async () => {
      evictTimers.delete(docname);
      const connections = docConnections.get(docname);
      if (connections && connections.size > 0) {
        return; // someone reconnected during the grace period
      }
      // Final flush before freeing memory, so a genuinely-idle session's
      // last few seconds of edits (still pending in the debounce timer)
      // aren't lost.
      clearTimeout(saveTimers.get(docname));
      saveTimers.delete(docname);
      await persistState(docname, doc);
      if (docConnections.get(docname)?.size > 0) return; // reconnected while saving
      docs.delete(docname);
      docConnections.delete(docname);
    }, EVICT_GRACE_MS).unref()
  );
}

// The promise (not the finished document) is stored, so two people opening a
// session at the same moment share one document instead of getting one each.
const getYDoc = (docname) => {
  let loading = docs.get(docname);
  if (!loading) {
    loading = (async () => {
      const doc = new Y.Doc();
      const persisted = await loadPersistedState(docname);
      if (persisted) Y.applyUpdate(doc, new Uint8Array(persisted.buffer ?? persisted), 'persistence-load');
      return doc;
    })();
    docs.set(docname, loading);
  }
  return loading;
};

// One presence list (cursors, names) per session, shared by its connections.
// Each Awareness runs its own timer, so it is destroyed with the last connection.
const getAwareness = (docname, doc) => {
  let awareness = docAwareness.get(docname);
  if (!awareness) {
    awareness = new awarenessProtocol.Awareness(doc);
    awareness.setLocalState(null); // the server itself is not a participant
    docAwareness.set(docname, awareness);
  }
  return awareness;
};

const getDocConnections = (docname) => {
  let connections = docConnections.get(docname);
  if (!connections) {
    connections = new Set();
    docConnections.set(docname, connections);
  }
  return connections;
};

const setupWSConnection = async (conn, req, docName) => {
  conn.binaryType = 'arraybuffer';

  // getYDoc is async (it may need to load persisted state from MongoDB),
  // but the WebSocket connection is already open by the time we get here.
  // Buffer any messages that arrive during that brief async gap instead
  // of dropping them, so a fast client can't race the load.
  const pending = [];
  let handleMessage = (message) => {
    pending.push(message);
  };
  conn.on('message', (message) => handleMessage(message));

  const doc = await getYDoc(docName);
  cancelEviction(docName); // this doc is active again; don't free it under us
  const connections = getDocConnections(docName);
  if (conn.readyState !== wsReadyStateOpen) return; // left while the document was loading
  const awareness = getAwareness(docName, doc);
  const ownClientIds = new Set(); // presence entries that arrived through this connection
  connections.add(conn);

  const updateHandler = (update, origin) => {
    if (origin !== conn) {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageSync);
      syncProtocol.writeUpdate(encoder, update);
      const message = encoding.toUint8Array(encoder);

      if (conn.readyState === wsReadyStateOpen) {
        conn.send(message);
      }
    }
    scheduleSave(docName, doc);
  };

  doc.on('update', updateHandler);

  // Passes cursor/presence changes on to this connection, unless it sent them.
  const awarenessHandler = ({ added, updated, removed }, origin) => {
    if (origin === conn) {
      for (const id of added) ownClientIds.add(id);
      for (const id of removed) ownClientIds.delete(id);
      return;
    }
    if (conn.readyState !== wsReadyStateOpen) return;
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageAwareness);
    encoding.writeVarUint8Array(
      encoder,
      awarenessProtocol.encodeAwarenessUpdate(awareness, [...added, ...updated, ...removed])
    );
    conn.send(encoding.toUint8Array(encoder));
  };
  awareness.on('update', awarenessHandler);

  handleMessage = (message) => {
    try {
      const encoder = encoding.createEncoder();
      const decoder = decoding.createDecoder(new Uint8Array(message));
      const messageType = decoding.readVarUint(decoder);

      switch (messageType) {
        case messageSync:
          encoding.writeVarUint(encoder, messageSync);
          syncProtocol.readSyncMessage(decoder, encoder, doc, conn);
          if (encoding.length(encoder) > 1) {
            conn.send(encoding.toUint8Array(encoder));
          }
          break;

        case messageAwareness:
          awarenessProtocol.applyAwarenessUpdate(
            awareness,
            decoding.readVarUint8Array(decoder),
            conn
          );
          break;
      }
    } catch (err) {
      logError('Error processing Y.js message:', err);
    }
  };
  for (const message of pending) handleMessage(message);
  pending.length = 0;

  conn.on('close', () => {
    connections.delete(conn);
    doc.off('update', updateHandler);
    // Tells the others that this person's cursor is gone.
    awarenessProtocol.removeAwarenessStates(awareness, [...ownClientIds], null);
    awareness.off('update', awarenessHandler);
    if (connections.size === 0) {
      awareness.destroy();
      docAwareness.delete(docName);
      scheduleEviction(docName, doc);
    }
  });

  // Send initial sync
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, messageSync);
  syncProtocol.writeSyncStep1(encoder, doc);
  conn.send(encoding.toUint8Array(encoder));

  const awarenessStates = awareness.getStates();
  if (awarenessStates.size > 0) {
    const encoder2 = encoding.createEncoder();
    encoding.writeVarUint(encoder2, messageAwareness);
    encoding.writeVarUint8Array(
      encoder2,
      awarenessProtocol.encodeAwarenessUpdate(awareness, Array.from(awarenessStates.keys()))
    );
    conn.send(encoding.toUint8Array(encoder2));
  }
};

// Attach WebSocket server to existing HTTP server
// `authorize(url, docName)` decides whether a connection may open a document.
export const startYjsServer = (httpServer, { authorize }) => {
  const wss = new WebSocketServer({ noServer: true });

  // Handle WebSocket upgrade requests
  httpServer.on('upgrade', async (request, socket, head) => {
    const refuse = (status) => {
      socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
      socket.destroy();
    };
    socket.on('error', () => socket.destroy());

    try {
      const url = new URL(request.url, 'http://localhost');
      // Only handle Y.js WebSocket connections (paths starting with /yjs/)
      if (!url.pathname.startsWith('/yjs/')) return refuse('404 Not Found');
      const docName = decodeURIComponent(url.pathname.slice('/yjs/'.length));
      if (!docName || !(await authorize(url, docName))) return refuse('401 Unauthorized');

      wss.handleUpgrade(request, socket, head, (ws) => {
        setupWSConnection(ws, request, docName).catch((err) => {
          logError(`yjs-server: failed to set up connection for "${docName}":`, err);
          ws.close();
        });
      });
    } catch (err) {
      console.error('yjs-server: failed to handle a connection request:', err.message);
      refuse('400 Bad Request');
    }
  });

  console.log('Y.js WebSocket server integrated with Express on /yjs/ path (MongoDB-backed persistence enabled)');
  return wss;
};

// Exported for tests only — lets a test suite reset state between runs
// without needing to restart the process.
export const __testing = {
  docs,
  docConnections,
  saveTimers,
  evictTimers,
  getYDoc,
  persistState,
  loadPersistedState,
};

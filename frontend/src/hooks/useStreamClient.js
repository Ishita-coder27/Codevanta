import { useState, useEffect } from "react";
import { StreamChat } from "stream-chat";
import toast from "react-hot-toast";
import { initializeStreamClient, disconnectStreamClient } from "../lib/stream";
import { sessionApi } from "../api/sessions";

// Stream keeps one connection per page, so a new one has to wait until the last one has closed.
let closing = Promise.resolve();

const NOT_CONNECTED = { streamClient: null, call: null, chatClient: null, channel: null };

/** Connects the host or participant of a running session to its video call and chat. */
function useStreamClient(session, loadingSession, isHost, isParticipant) {
  const [connection, setConnection] = useState(NOT_CONNECTED);
  const [isInitializingCall, setIsInitializingCall] = useState(true);

  // Only the call decides when to connect. The session itself changes whenever somebody joins,
  // and reconnecting then would pull the chat away from under the page.
  const belongsHere = !loadingSession && (isHost || isParticipant) && session?.status !== "completed";
  const callId = belongsHere ? session?.callId : undefined;

  useEffect(() => {
    if (!callId) return;
    let left = false;
    let videoCall = null;
    let chat = null;

    const connect = async () => {
      setIsInitializingCall(true);
      try {
        await closing;
        const { token, userId, userName, userImage } = await sessionApi.getStreamToken();
        if (left) return;
        const user = { id: userId, name: userName, image: userImage };

        const streamClient = await initializeStreamClient(user, token);
        if (left) return;
        videoCall = streamClient.call("default", callId);
        await videoCall.join({ create: true });
        if (left) return;

        chat = StreamChat.getInstance(import.meta.env.VITE_STREAM_API_KEY);
        await chat.connectUser(user, token);
        const channel = chat.channel("messaging", callId);
        await channel.watch();
        if (!left) setConnection({ streamClient, call: videoCall, chatClient: chat, channel });
      } catch (error) {
        if (left) return;
        toast.error("Failed to join video call");
        console.error("Error init call", error);
      } finally {
        if (!left) setIsInitializingCall(false);
      }
    };

    const connecting = connect();

    return () => {
      left = true;
      setConnection(NOT_CONNECTED); // first, so nothing on the page still uses what is about to close
      closing = connecting.then(async () => {
        for (const close of [() => videoCall?.leave(), () => chat?.disconnectUser(), disconnectStreamClient]) {
          try {
            await close();
          } catch {
            // Already closed, for example because the host ended the call
          }
        }
      });
    };
  }, [callId]);

  return { ...connection, isInitializingCall };
}

export default useStreamClient;

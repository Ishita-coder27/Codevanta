import express from "express";
import { existsSync } from "fs";
import path from "path";
import cors from "cors";
import { serve } from "inngest/express";
import { clerkMiddleware } from "@clerk/express";

import { ENV } from "./lib/env.js";
import { connectDB } from "./lib/db.js";
import { inngest, functions } from "./lib/inngest.js";
import { startYjsServer } from "./lib/yjs-server.js";
import chatRoutes from "./routes/chatRoutes.js";
import sessionRoutes from "./routes/sessionRoute.js";
import problemRoutes from "./routes/problemRoutes.js";
import submissionRoutes from "./routes/submissionRoutes.js";
import recordingRoutes from "./routes/recordingRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import sheetRoutes from "./routes/sheetRoutes.js";
import { canEditDocument } from "./lib/sessionAccess.js";
import { logError } from "./lib/logError.js";

const app = express();

const __dirname = path.resolve();

// middleware
app.set("trust proxy", 1); // Render sits in front: needed for per-visitor rate limits
// The raw body is kept so that webhook signatures can be checked.
app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }));
// credentials:true meaning?? => server allows a browser to include cookies on request
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true }));
app.use(clerkMiddleware()); // this adds auth field to request object: req.auth()

app.use("/api/inngest", serve({ client: inngest, functions }));
app.use("/api/chat", chatRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/problems", problemRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/recordings", recordingRoutes);
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/sheet", sheetRoutes);

app.get("/health", (req, res) => {
  res.status(200).json({ msg: "api is up and running" });
});

// The site is served from here only if it was built next to the server. Otherwise it has a host of its own.
const site = path.join(__dirname, "../frontend/dist");
if (ENV.NODE_ENV === "production" && existsSync(path.join(site, "index.html"))) {
  app.use(express.static(site));
  app.get("/{*any}", (req, res) => res.sendFile(path.join(site, "index.html")));
} else if (ENV.CLIENT_URL) {
  app.get("/", (req, res) => res.redirect(ENV.CLIENT_URL));
}

const startServer = async () => {
  try {
    await connectDB();
    const httpServer = app.listen(ENV.PORT, () => console.log("Server is running on port:", ENV.PORT));
    
    // Start Y.js WebSocket server integrated with Express
    startYjsServer(httpServer, { authorize: canEditDocument });
  } catch (error) {
    logError(" Error starting the server", error);
  }
};

startServer();

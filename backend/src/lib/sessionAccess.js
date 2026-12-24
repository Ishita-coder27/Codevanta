import mongoose from "mongoose";
import { verifyToken } from "@clerk/express";
import Session from "../models/Session.js";
import User from "../models/User.js";

/**
 * Decides who may open a live editor connection: only the host and the
 * participant of that session. The browser sends its Clerk token as `?token=`.
 */
export async function canEditDocument(url, docName) {
  try {
    const sessionId = docName.replace(/^session-/, "");
    const token = url.searchParams.get("token");
    if (!token || !docName.startsWith("session-") || !mongoose.isValidObjectId(sessionId)) return false;

    const { sub: clerkId } = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
      jwtKey: process.env.CLERK_JWT_KEY, // optional: checks tokens without asking Clerk
    });
    const user = await User.findOne({ clerkId }).select("_id").lean();
    if (!user) return false;

    return Boolean(
      await Session.exists({ _id: sessionId, $or: [{ host: user._id }, { participant: user._id }] })
    );
  } catch {
    return false; // expired or invalid token
  }
}

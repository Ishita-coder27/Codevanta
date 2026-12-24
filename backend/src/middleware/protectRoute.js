import { clerkClient, getAuth } from "@clerk/express";
import User from "../models/User.js";
import { upsertStreamUser } from "../lib/stream.js";
import { logError } from "../lib/logError.js";

// Copies a Clerk user into our database the first time we see them. A new person's
// first page sends several requests at once, so this must be safe to run in parallel.
export const createFromClerk = async (clerkId, knownName = "") => {
  const clerkUser = await clerkClient.users.getUser(clerkId);
  const email = clerkUser.emailAddresses?.[0]?.emailAddress;
  if (!email) return null;
  const fullName = `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() || knownName;

  let user;
  try {
    user = await User.create({
      clerkId,
      email,
      name: fullName || email.split("@")[0],
      profileImage: clerkUser.imageUrl || "",
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return User.findOne({ clerkId }); // another request got there first
  }

  await upsertStreamUser({ id: user.clerkId, name: user.name, image: user.profileImage });
  return user;
};

export const protectRoute = async (req, res, next) => {
  try {
    // Use getAuth instead of requireAuth to avoid redirects on API routes
    const clerkId = getAuth(req)?.userId;
    if (!clerkId) {
      return res.status(401).json({ message: "Unauthorized - no valid session" });
    }

    const user = (await User.findOne({ clerkId })) || (await createFromClerk(clerkId));
    if (!user) return res.status(404).json({ message: "User not found" });

    // attach user to req
    req.user = user;
    next();
  } catch (error) {
    logError("Error in protectRoute middleware", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// Optional auth middleware - attaches user if authenticated but doesn't require it
export const optionalAuth = async (req, res, next) => {
  try {
    const auth = getAuth(req);
    const clerkId = auth?.userId;

    if (clerkId) {
      const user = await User.findOne({ clerkId });
      if (user) {
        req.user = user;
      }
    }

    next();
  } catch (error) {
    // Continue without user if auth fails
    next();
  }
};

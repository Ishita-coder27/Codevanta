import { clerkClient } from "@clerk/express";
import { redeemCode, ssoEnabled } from "../lib/acadenceSso.js";
import { createFromClerk } from "../middleware/protectRoute.js";
import User from "../models/User.js";

const TICKET_SECONDS = 60;

const splitName = (name) => {
  const [firstName, ...rest] = String(name || "").trim().split(/\s+/);
  return { firstName: firstName || "Learner", lastName: rest.join(" ") || undefined };
};

async function findOrCreateClerkUser(person) {
  const linked = await clerkClient.users.getUserList({ externalId: [person.id], limit: 1 });
  if (linked.data[0]) return linked.data[0];

  const matches = await clerkClient.users.getUserList({ emailAddress: [person.email], limit: 10 });
  // Only trust an existing account if it has proven it owns this address too.
  const owner = matches.data.find((user) =>
    user.emailAddresses.some(
      (e) => e.emailAddress.toLowerCase() === person.email && e.verification?.status === "verified"
    )
  );
  if (owner) {
    return owner.externalId ? owner : clerkClient.users.updateUser(owner.id, { externalId: person.id });
  }

  const account = { emailAddress: [person.email], externalId: person.id, skipPasswordRequirement: true };
  try {
    return await clerkClient.users.createUser({ ...account, ...splitName(person.name) });
  } catch (error) {
    // Clerk refuses names when they are turned off in its settings. The account works without one.
    if (!error.errors?.some((e) => /^(first|last)_name$/.test(e.meta?.paramName))) throw error;
    return clerkClient.users.createUser(account);
  }
}

/**
 * POST /api/auth/acadence
 * Signs in someone arriving from Acadence. Returns a short-lived Clerk ticket
 * that the browser swaps for a normal Clerk session.
 */
export async function acadenceLogin(req, res) {
  try {
    if (!ssoEnabled()) {
      return res.status(503).json({ message: "Signing in with Acadence is not set up yet" });
    }
    const { code } = req.body;
    if (typeof code !== "string" || !code) {
      return res.status(400).json({ message: "Sign-in code is required" });
    }

    const person = await redeemCode(code);
    if (!person) {
      return res.status(400).json({ message: "This sign-in link has expired. Open Codevanta from Acadence again." });
    }

    const user = await findOrCreateClerkUser(person);
    if (person.token) {
      if (!(await User.exists({ clerkId: user.id }))) await createFromClerk(user.id, person.name);
      await User.updateOne({ clerkId: user.id }, { acadenceToken: person.token });
    }
    const { token } = await clerkClient.signInTokens.createSignInToken({
      userId: user.id,
      expiresInSeconds: TICKET_SECONDS,
    });
    res.status(200).json({ ticket: token, userId: user.id });
  } catch (error) {
    // Clerk explains problems (such as a required username) in `errors`.
    console.error("Acadence sign-in failed:", error.errors?.[0]?.longMessage || error.message);
    res.status(502).json({ message: "We couldn't sign you in with Acadence. Please try again." });
  }
}

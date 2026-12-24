import { rateLimit } from "express-rate-limit";

const base = { standardHeaders: true, legacyHeaders: false };

// Running code uses CPU time here and on a free public service, so keep it fair.
export const runLimiter = rateLimit({
  ...base,
  windowMs: 60 * 1000,
  limit: 20,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: "You're running code very quickly. Please wait a minute." },
});

export const coachLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 40,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: "You've asked the coach a lot this hour. Please try again later." },
});

export const signInLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 60,
  message: { message: "Too many sign-in attempts. Please wait a few minutes." },
});

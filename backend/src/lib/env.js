import dotenv from "dotenv";

dotenv.config({ quiet: true });

// The example file's "your_..." values count as not set
const real = (value) => (value?.startsWith("your_") ? "" : value);

export const ENV = {
  PORT: process.env.PORT,
  DB_URL: process.env.DB_URL,
  NODE_ENV: process.env.NODE_ENV,
  CLIENT_URL: process.env.CLIENT_URL,
  PISTON_API_URL: process.env.PISTON_API_URL,
  INNGEST_EVENT_KEY: real(process.env.INNGEST_EVENT_KEY),
  INNGEST_SIGNING_KEY: real(process.env.INNGEST_SIGNING_KEY),
  // Shared login: lets people arrive already signed in from Acadence.
  ACADENCE_API_URL: (process.env.ACADENCE_API_URL || "").trim().replace(/\/+$/, ""),
  ACADENCE_SSO_SECRET: process.env.ACADENCE_SSO_SECRET,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY, // hints and reviews
  STREAM_API_KEY: real(process.env.STREAM_API_KEY),
  STREAM_API_SECRET: real(process.env.STREAM_API_SECRET),
};

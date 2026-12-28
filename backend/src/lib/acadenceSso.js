import { ENV } from "./env.js";

// Acadence may be asleep, and then needs about a minute to answer. The person only waits a moment for their points.
const WAKE_UP_MS = 90_000;
const POINTS_WAIT_MS = 8000;

export const ssoEnabled = () => Boolean(ENV.ACADENCE_API_URL && ENV.ACADENCE_SSO_SECRET);

/** Swaps the one-time code from Acadence for the person's id, name and verified email. */
export async function redeemCode(code) {
  const res = await fetch(`${ENV.ACADENCE_API_URL}/api/sso/redeem`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-SSO-Secret": ENV.ACADENCE_SSO_SECRET },
    body: JSON.stringify({ app: "codevanta", code }),
    signal: AbortSignal.timeout(WAKE_UP_MS),
  });
  if (res.status === 400) return null; // expired or already used
  if (!res.ok) throw new Error(`Acadence sign-in answered ${res.status}`);
  return res.json();
}

/**
 * Counts a solved problem towards the person's Acadence points and streak.
 * Returns the points earned. Never throws: the submission is saved either way.
 */
export async function recordSolved(token, slug, timezoneOffset) {
  if (!ssoEnabled() || !token) return 0;
  const report = fetch(`${ENV.ACADENCE_API_URL}/api/activity`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "X-Timezone-Offset": String(Number(timezoneOffset) || 0),
    },
    body: JSON.stringify({ eventId: slug }),
    signal: AbortSignal.timeout(WAKE_UP_MS),
  })
    .then(async (res) => (res.ok ? (await res.json()).pointsAwarded || 0 : 0))
    .catch((error) => {
      console.error("Could not tell Acadence about a solved problem:", error.message);
      return 0;
    });
  // After the wait the report still goes on, so the points arrive even if they can't be shown now
  return Promise.race([report, new Promise((resolve) => setTimeout(resolve, POINTS_WAIT_MS, 0).unref())]);
}

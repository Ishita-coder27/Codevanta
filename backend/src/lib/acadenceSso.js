import { ENV } from "./env.js";

export const ssoEnabled = () => Boolean(ENV.ACADENCE_API_URL && ENV.ACADENCE_SSO_SECRET);

/** Swaps the one-time code from Acadence for the person's id, name and verified email. */
export async function redeemCode(code) {
  const res = await fetch(`${ENV.ACADENCE_API_URL}/api/sso/redeem`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-SSO-Secret": ENV.ACADENCE_SSO_SECRET },
    body: JSON.stringify({ app: "codevanta", code }),
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 400) return null; // expired or already used
  if (!res.ok) throw new Error(`Acadence sign-in answered ${res.status}`);
  return res.json();
}

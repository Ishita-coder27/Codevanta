import { useClerk, useSignIn, useUser } from "@clerk/clerk-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import axiosInstance from "../lib/axios";
import { whenAwake } from "../suite/whenAwake";

// Pages an Acadence study plan can point at
const PAGES = ["/sheet", "/problems"];

/** Landing page for people opening Codevanta from Acadence: signs them in and moves on. */
function AcadenceSignInPage() {
  const navigate = useNavigate();
  const { isLoaded, signIn, setActive } = useSignIn();
  const { user, isSignedIn } = useUser();
  const [ready, setReady] = useState(false);
  const { signOut } = useClerk();
  const [error, setError] = useState("");
  const started = useRef(false);
  const page = useRef("/dashboard");

  useEffect(() => {
    if (!isLoaded || started.current) return;
    started.current = true; // the code only works once

    const params = new URLSearchParams(window.location.hash.slice(1));
    const code = params.get("code");
    if (PAGES.includes(params.get("to"))) page.current = params.get("to");
    window.history.replaceState(window.history.state, "", window.location.pathname);

    const run = async () => {
      if (!code) throw new Error("This sign-in link is incomplete.");
      const { data } = await whenAwake(() => axiosInstance.post("/auth/acadence", { code }));

      if (user?.id !== data.userId) {
        // Someone else is signed in on this browser: switch accounts first.
        if (user) await signOut(() => {});
        const attempt = await signIn.create({ strategy: "ticket", ticket: data.ticket });
        if (attempt.status !== "complete") {
          throw new Error("Your Codevanta account needs an extra sign-in step. Please log in directly.");
        }
        await setActive({ session: attempt.createdSessionId });
      }
      setReady(true);
    };

    run().catch((err) =>
      setError(err.response?.data?.message || err.errors?.[0]?.longMessage || err.message)
    );
  }, [isLoaded, setActive, signIn, signOut, user]);

  // Move on once Clerk has really switched to the new session.
  useEffect(() => {
    if (ready && isSignedIn) navigate(page.current, { replace: true });
  }, [ready, isSignedIn, navigate]);

  return (
    <main className="min-h-screen grid place-content-center justify-items-center gap-4 p-6 text-center">
      <suite-signal mood={error ? "sad" : "think"} style={{ "--size": "112px" }} aria-hidden="true" />
      <h1 className="s-display text-4xl" role="status">{error ? "Sign-in didn't work" : "Signing you in..."}</h1>
      <p className="s-muted max-w-md">
        {error || "Bringing over your Acadence account. The server can take up to a minute to wake up."}
      </p>
      {error && <Link to="/" className="s-btn quiet small">Go to Codevanta</Link>}
    </main>
  );
}

export default AcadenceSignInPage;

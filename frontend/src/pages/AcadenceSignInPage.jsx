import { useClerk, useSignIn, useUser } from "@clerk/clerk-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Loader2 } from "lucide-react";
import axiosInstance from "../lib/axios";

/** Landing page for people opening Codevanta from Acadence: signs them in and moves on. */
function AcadenceSignInPage() {
  const navigate = useNavigate();
  const { isLoaded, signIn, setActive } = useSignIn();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (!isLoaded || started.current) return;
    started.current = true; // the code only works once

    const code = new URLSearchParams(window.location.hash.slice(1)).get("code");
    window.history.replaceState(window.history.state, "", window.location.pathname);

    const run = async () => {
      if (!code) throw new Error("This sign-in link is incomplete.");
      const { data } = await axiosInstance.post("/auth/acadence", { code });

      if (user?.id !== data.userId) {
        // Someone else is signed in on this browser: switch accounts first.
        if (user) await signOut(() => {});
        const attempt = await signIn.create({ strategy: "ticket", ticket: data.ticket });
        if (attempt.status !== "complete") {
          throw new Error("Your Codevanta account needs an extra sign-in step. Please log in directly.");
        }
        await setActive({ session: attempt.createdSessionId });
      }
      navigate("/dashboard", { replace: true });
    };

    run().catch((err) =>
      setError(err.response?.data?.message || err.errors?.[0]?.longMessage || err.message)
    );
  }, [isLoaded, navigate, setActive, signIn, signOut, user]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div role="status" className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 text-center">
        {!error && <Loader2 className="size-8 mx-auto mb-4 animate-spin text-orange-500" />}
        <h1 className="text-xl font-bold text-slate-900 mb-2">
          {error ? "Sign-in didn't work" : "Signing you in..."}
        </h1>
        <p className="text-sm text-slate-600">
          {error || "Bringing over your Acadence account. The server can take up to a minute to wake up."}
        </p>
        {error && (
          <Link to="/" className="inline-block mt-5 text-sm font-semibold text-orange-600 hover:text-orange-700">
            Go to Codevanta
          </Link>
        )}
      </div>
    </div>
  );
}

export default AcadenceSignInPage;

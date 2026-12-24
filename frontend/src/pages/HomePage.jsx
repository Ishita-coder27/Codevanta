import Headline from "../suite/Headline";
import { useState } from "react";
import { Link } from "react-router";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/clerk-react";
import { Check, X } from "lucide-react";
import { AUTH_INTENTS, setAuthIntent } from "../lib/authIntent";
import { celebrate } from "../suite/suite";

const TESTS = ["abc", "ace", "hi!"];
const OPTIONS = [
  { code: "out + letter", run: (out, letter) => out + letter },
  { code: "letter + out", run: (out, letter) => letter + out },
  { code: "letter", run: (_, letter) => letter },
];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** A tiny puzzle: fill the blank and watch the tests run. */
function Puzzle() {
  const [choice, setChoice] = useState(null);
  const [results, setResults] = useState([]);
  const [running, setRunning] = useState(false);
  const passed = results.length === TESTS.length && results.every((r) => r.ok);
  const failed = results.some((r) => !r.ok) && !running;

  const run = async (option) => {
    setChoice(option);
    setRunning(true);
    setResults([]);
    const done = [];
    for (const input of TESTS) {
      await wait(380);
      const output = [...input].reduce(option.run, "");
      done.push({ input, output, ok: output === [...input].reverse().join("") });
      setResults([...done]);
    }
    setRunning(false);
    if (done.every((r) => r.ok)) celebrate();
  };

  return (
    <div className="puzzle">
      <div className="puzzle-top">
        <suite-signal mood={running ? "think" : passed ? "happy" : failed ? "sad" : "idle"} style={{ "--size": "64px" }} aria-hidden="true" />
        <p aria-live="polite">{running ? "Running the tests..." : passed ? "You got it! Three out of three." : failed ? "Not quite. Look at what came out." : "Make this turn a word around."}</p>
      </div>
      <pre><code>{`function reverse(word) {
  let out = "";
  for (const letter of word)
    out = `}<mark>{choice?.code || "     ?     "}</mark>{`;
  return out;
}`}</code></pre>
      <div className="puzzle-options">
        {OPTIONS.map((o) => <button key={o.code} disabled={running} aria-pressed={choice === o} onClick={() => run(o)}>{o.code}</button>)}
      </div>
      <ul>
        {TESTS.map((input, i) => {
          const r = results[i];
          return (
            <li key={input} className={r ? (r.ok ? "ok" : "no") : ""}>
              {r ? r.ok ? <Check className="size-4" aria-label="Passed" /> : <X className="size-4" aria-label="Failed" /> : <span className="dot" />}
              <code>reverse("{input}")</code>
              {r && <code>"{r.output}"</code>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const PARTS = [
  ["75 problems, in order", "Twelve topics from arrays to graphs. Star the ones you want to see again."],
  ["Five languages", "Write JavaScript, Python, C++, C or Java and run it against real tests."],
  ["Code with a friend", "Open a live session to share one editor, see each other's cursor and talk over video."],
];

export default function HomePage() {
  return (
    <div className="cv-home s-wrap">
      <header>
        <span className="topbar-brand"><img src="/logo.png" alt="" /><span className="s-display">Codevanta</span></span>
        <SignedIn><UserButton /></SignedIn>
        <SignedOut><SignInButton mode="modal"><button className="s-btn quiet small">Log in</button></SignInButton></SignedOut>
      </header>

      <section className="cv-hero">
        <div>
          <h1 className="s-display"><Headline>Get good by solving, not by scrolling</Headline></h1>
          <p>Work through 75 interview problems on your own, or open a session and crack them with a friend.</p>
          <SignedIn><Link to="/sheet" className="s-btn">Open the sheet</Link></SignedIn>
          <SignedOut>
            <SignInButton mode="modal">
              <button className="s-btn" onClick={() => setAuthIntent(AUTH_INTENTS.EXPLORE_PROBLEMS)}>Start solving</button>
            </SignInButton>
          </SignedOut>
        </div>
        <Puzzle />
      </section>

      <section className="cv-parts">
        {PARTS.map(([title, text]) => (
          <div key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

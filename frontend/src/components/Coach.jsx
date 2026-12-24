import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Lightbulb, Sparkles } from "lucide-react";
import axiosInstance from "../lib/axios";

/** Asks the AI for a hint, or for a review once the solution was accepted. */
export default function Coach({ slug, language, code, accepted }) {
  const [state, setState] = useState({ status: "closed" });
  const kind = accepted ? "review" : "hint";

  const ask = async () => {
    setState({ status: "thinking" });
    try {
      const { data } = await axiosInstance.post(`/problems/${slug}/coach`, { kind, language, code });
      setState({ status: "answer", text: data.text });
    } catch (error) {
      setState({ status: "error", text: error.response?.data?.message || "We couldn't reach the coach. Please try again." });
    }
  };

  return (
    <div className="coach">
      <button type="button" className="s-btn quiet small" onClick={ask} disabled={state.status === "thinking" || !code?.trim()}>
        {accepted ? <Sparkles className="size-4" /> : <Lightbulb className="size-4" />}
        {accepted ? "Review my solution" : state.status === "answer" ? "Another hint" : "Give me a hint"}
      </button>
      {state.status !== "closed" && (
        <div className="coach-says" role="status" key={state.status}>
          <suite-signal mood={state.status === "thinking" ? "think" : state.status === "error" ? "sad" : "idle"} style={{ "--size": "48px" }} aria-hidden="true" />
          <div>{state.status === "thinking" ? "Reading your code..." : <ReactMarkdown>{state.text}</ReactMarkdown>}</div>
        </div>
      )}
    </div>
  );
}

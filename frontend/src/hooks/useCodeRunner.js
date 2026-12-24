import { useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../lib/axios";
import { celebrate } from "../suite/suite";

/**
 * Runs code against a problem's tests.
 * - run: the visible tests only
 * - submit: every test, and the result is saved to the learner's submissions
 */
export function useCodeRunner(slug, { onSubmitted } = {}) {
  const [output, setOutput] = useState(null);
  const [running, setRunning] = useState(null); // "run" | "submit" | null

  const execute = async (action, language, code) => {
    if (!slug || running) return;
    if (!code?.trim()) {
      toast.error("Write some code first");
      return;
    }
    setRunning(action);
    setOutput(null);
    try {
      const { data } = await axiosInstance.post(
        `/problems/${slug}/${action}`,
        { language, code },
        { headers: { "X-Timezone-Offset": new Date().getTimezoneOffset() } }
      );
      setOutput(data);
      if (action === "submit") {
        if (data.status === "Accepted") {
          celebrate();
          toast.success(data.acadencePoints ? `All tests passed! +${data.acadencePoints} points in Acadence` : "All tests passed!");
        }
        onSubmitted?.();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't reach the server. Please try again.");
    } finally {
      setRunning(null);
    }
  };

  return { output, setOutput, running, execute };
}

import { Check, X, Loader2Icon, Clock } from "lucide-react";

const LANGUAGE_CONFIG = {
  javascript: { label: "JavaScript" },
  python: { label: "Python" },
  c: { label: "C" },
  cpp: { label: "C++" },
  java: { label: "Java" },
};

const getStatusColor = (status) => {
  switch (status) {
    case "Accepted":
      return "bg-good-soft border-good text-good";
    case "Wrong Answer":
      return "bg-bad-soft border-bad text-bad";
    case "Runtime Error":
      return "bg-accent-soft border-accent text-accent-ink";
    case "Time Limit Exceeded":
      return "bg-warn-soft border-warn text-warn";
    case "Compilation Error":
      return "bg-accent-soft border-accent text-accent-ink";
    default:
      return "bg-page border-line text-fg";
  }
};

function SubmissionsPanel({ submissions, isLoading }) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2Icon className="size-8 animate-spin text-accent-ink" />
      </div>
    );
  }

  if (submissions.length === 0) {
    return (
      <div className="text-center py-8">
        <Clock className="size-12 mx-auto mb-3 text-dim" />
        <p className="text-dim font-medium">No submissions yet</p>
        <p className="text-sm text-dim mt-1">
          Submit your first solution to see it here!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {submissions.map((submission) => (
        <div
          key={submission._id}
          className={`p-4 border rounded-lg transition-all hover:shadow-md ${getStatusColor(
            submission.status
          )}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {submission.status === "Accepted" ? (
                <Check className="size-5" />
              ) : (
                <X className="size-5" />
              )}
              <span className="font-semibold">{submission.status}</span>
            </div>
            <span className="text-xs">
              {new Date(submission.createdAt).toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span>
              <strong>Language:</strong> {LANGUAGE_CONFIG[submission.language]?.label || submission.language}
            </span>
            <span>
              <strong>Test Cases:</strong> {submission.testCasesPassed}/{submission.totalTestCases}
            </span>
          </div>
          {submission.errorMessage && (
            <div className="mt-2 text-xs bg-surface p-2 rounded border border-current">
              <strong>Error:</strong> {submission.errorMessage}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default SubmissionsPanel;

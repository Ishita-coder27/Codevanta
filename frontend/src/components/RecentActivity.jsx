import { useState, useEffect } from "react";
import { CheckCircle, Code2, Clock } from "lucide-react";
import DifficultyBadge from "./DifficultyBadge";
import { formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router";
import axiosInstance from "../lib/axios";

function RecentActivity() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchRecentSubmissions();
  }, []);

  const fetchRecentSubmissions = async () => {
    try {
      const response = await axiosInstance.get("/submissions/recent");
      setSubmissions(response.data.submissions || []);
    } catch (error) {
      console.error("Error fetching submissions:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-8 flex justify-center bg-surface">
        <div className="size-8 rounded-full border-2 border-accent border-t-accent animate-spin" />
      </div>
    );
  }

  if (submissions.length === 0) {
    return (
      <div className="card p-8 text-center space-y-4 bg-surface">
        <div className="size-16 mx-auto rounded-full bg-page flex items-center justify-center">
          <Code2 className="size-8 text-dim" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-fg">No solved problems yet</p>
          <p className="text-sm text-dim">
            Start solving problems to see your progress here.
          </p>
        </div>
        <button
          onClick={() => navigate("/problems")}
          className="mt-4 px-4 py-2 bg-accent text-ink rounded-lg hover:bg-accent transition"
        >
          Start Solving
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {submissions.map((submission) => (
        <div
          key={submission._id}
          className="group flex items-center gap-4 p-4 rounded-lg bg-surface border border-line hover:border-good hover:bg-good-soft transition-all cursor-pointer"
          onClick={() => navigate(`/problem/${submission.problemSlug}`)}
        >
          <div className="size-10 rounded-lg flex items-center justify-center shrink-0 bg-good-soft text-good">
            <CheckCircle className="size-5" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-medium text-fg truncate group-hover:text-good transition-colors">
                {submission.problemId?.title || "Problem"}
              </h4>
              <DifficultyBadge level={submission.problemId?.difficulty} />
            </div>
            <div className="flex items-center gap-3 text-xs text-dim">
              <span className="flex items-center gap-1">
                <Clock className="size-3" />
                {formatDistanceToNow(new Date(submission.createdAt), { addSuffix: true })}
              </span>
              <span>•</span>
              <span className="uppercase font-medium">{submission.language}</span>
              {submission.runtime > 0 && (
                <>
                  <span>•</span>
                  <span>{submission.runtime.toFixed(0)}ms</span>
                </>
              )}
            </div>
          </div>

          <div className="px-3 py-1 bg-good-soft text-good rounded-lg text-xs font-semibold">
            Accepted
          </div>
        </div>
      ))}
    </div>
  );
}

export default RecentActivity;

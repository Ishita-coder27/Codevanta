import { Code2, Loader2, Plus, X, Search } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import axiosInstance from "../lib/axios";

function CreateSessionModal({
  isOpen,
  onClose,
  roomConfig,
  setRoomConfig,
  onCreateRoom,
  isCreating,
}) {
  const [allProblems, setAllProblems] = useState([]);
  const [displayedProblems, setDisplayedProblems] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const searchDebounceRef = useRef(null);

  // Fetch problems once the modal is opened
  useEffect(() => {
    if (isOpen) {
      fetchProblems();
    }
  }, [isOpen]);

  const fetchProblems = async (limit = 100) => {
    try {
      setLoading(true);
      // Fetch limited set of problems with pagination
      const response = await axiosInstance.get("/problems", {
        params: { limit, page: 1 }
      });
      const problems = response.data.problems || [];
      setAllProblems(problems);
      
      // Select random 6 problems
      const randomCount = Math.min(6, problems.length);
      const randomProblems = problems
        .sort(() => Math.random() - 0.5)
        .slice(0, randomCount);
      setDisplayedProblems(randomProblems);
    } catch (error) {
      console.error("Error fetching problems:", error);
      setDisplayedProblems([]);
    } finally {
      setLoading(false);
    }
  };

  // Debounced search
  useEffect(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    if (searchQuery.trim() === "") {
      // Show random problems when no search
      const randomCount = Math.min(6, allProblems.length);
      const randomProblems = allProblems
        .sort(() => Math.random() - 0.5)
        .slice(0, randomCount);
      setDisplayedProblems(randomProblems);
    } else {
      // Debounce search to avoid excessive filtering
      searchDebounceRef.current = setTimeout(() => {
        const filtered = allProblems.filter((p) =>
          p.title.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setDisplayedProblems(filtered);
      }, 200);
    }

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, [searchQuery, allProblems]);

  const problems = displayedProblems;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-raised transition-opacity" 
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative w-full max-w-2xl bg-surface rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-line bg-page">
          <h3 className="text-xl font-bold text-fg">Create New Session</h3>
          <button 
            onClick={onClose}
            className="p-2 rounded-lg text-dim hover:bg-raised hover:text-dim transition-colors"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Search Bar */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-fg">
              Search Problems
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search by problem name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-page border border-line text-fg rounded-xl px-4 py-3 pl-11 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all shadow-sm"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-dim" />
            </div>
            <p className="text-xs text-dim">
              {searchQuery ? `Found ${problems.length} problem(s)` : `Showing ${problems.length} random problems`}
            </p>
          </div>

          {/* Problem Selection */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-fg">
              Select Challenge <span className="text-bad">*</span>
            </label>

            <div className="relative">
              <select
                className="w-full bg-page border border-line text-fg rounded-xl px-4 py-3.5 appearance-none focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                value={roomConfig.problem}
                disabled={loading || problems.length === 0}
                onChange={(e) => {
                  const selectedProblem = problems.find((p) => p.title === e.target.value);
                  setRoomConfig({
                    difficulty: selectedProblem?.difficulty || "",
                    problem: e.target.value,
                  });
                }}
              >
                <option value="" disabled>
                  {loading ? "Loading problems..." : problems.length === 0 ? "No problems found" : "Choose a coding challenge..."}
                </option>
                {problems.map((problem) => (
                  <option key={problem._id} value={problem.title}>
                    {problem.title} • {problem.difficulty}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-dim">
                <Code2 className="size-5" />
              </div>
            </div>
          </div>

          {/* Room Summary */}
          {roomConfig.problem && (
            <div className="p-4 rounded-xl bg-accent-soft border border-accent flex items-start gap-4">
              <div className="p-2 bg-accent-soft rounded-lg shrink-0">
                <Code2 className="size-5 text-accent-ink" />
              </div>
              <div>
                <h4 className="font-semibold text-accent-ink text-sm mb-1">Session Summary</h4>
                <div className="space-y-1">
                  <p className="text-sm text-dim">
                    Challenge: <span className="text-fg font-medium">{roomConfig.problem}</span>
                  </p>
                  <p className="text-sm text-dim">
                    Difficulty: <span className="text-fg font-medium capitalize">{roomConfig.difficulty}</span>
                  </p>
                  <p className="text-sm text-dim">
                    Mode: <span className="text-fg font-medium">1-on-1 Pair Programming</span>
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-line bg-page flex justify-end gap-3">
          <button 
            className="px-5 py-2.5 rounded-lg text-sm font-medium text-dim hover:text-fg hover:bg-raised transition-colors"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            className="btn-primary py-2.5 text-sm min-w-[140px] shadow-lg "
            onClick={onCreateRoom}
            disabled={isCreating || !roomConfig.problem}
          >
            {isCreating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Creating...</span>
              </>
            ) : (
              <>
                <Plus className="size-4" />
                <span>Create Session</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CreateSessionModal;

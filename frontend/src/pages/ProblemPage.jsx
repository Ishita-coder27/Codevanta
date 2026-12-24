import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import axiosInstance from "../lib/axios";
import toast from "react-hot-toast";
import {
  Loader2,
  ArrowLeft,
  Check,
  X,
  Clock,
  User,
  ChevronDown,
  ChevronRight,
  Code2,
} from "lucide-react";
import DifficultyBadge from "../components/DifficultyBadge";
import ProblemText from "../components/ProblemText";
import Editor from "@monaco-editor/react";
import { UserButton } from "@clerk/clerk-react";
import SubmissionsPanel from "../components/SubmissionsPanel";
import RunButtons from "../components/RunButtons";
import Coach from "../components/Coach";
import { useSuiteTheme } from "../hooks/useSuiteTheme";
import { useCodeRunner } from "../hooks/useCodeRunner";

function ProblemPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const theme = useSuiteTheme();

  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [code, setCode] = useState("");
  const [activeTab, setActiveTab] = useState("description");
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [expandedExample, setExpandedExample] = useState(-1); // -1 means all collapsed

  // Language configuration
  const LANGUAGE_CONFIG = {
    cpp: { label: "C++", monacoLang: "cpp", extension: ".cpp" },
    c: { label: "C", monacoLang: "c", extension: ".c" },
    java: { label: "Java", monacoLang: "java", extension: ".java" },
    python: { label: "Python", monacoLang: "python", extension: ".py" },
    javascript: { label: "JavaScript", monacoLang: "javascript", extension: ".js" },
  };

  useEffect(() => {
    if (slug) {
      fetchProblem();
      fetchSubmissions();
    }
  }, [slug]);

  useEffect(() => {
    if (problem && problem.starterCode && problem.starterCode[selectedLanguage]) {
      setCode(problem.starterCode[selectedLanguage]);
    }
  }, [selectedLanguage, problem]);

  const fetchProblem = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get(`/problems/${slug}`);
      const fetchedProblem = response.data.problem;
      setProblem(fetchedProblem);
    } catch (error) {
      console.error("Error fetching problem:", error);
      toast.error("Failed to load problem");
      navigate("/problems");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async () => {
    try {
      setLoadingSubmissions(true);
      const response = await axiosInstance.get(`/problems/${slug}/submissions`);
      setSubmissions(response.data.submissions || []);
    } catch (error) {
      console.error("Error fetching submissions:", error.message);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const { output, setOutput, running, execute } = useCodeRunner(slug, { onSubmitted: fetchSubmissions });

  const getStatusColor = (status) => {
    switch (status) {
      case "Accepted":
        return "text-good bg-good-soft border-good";
      case "Wrong Answer":
        return "text-bad bg-bad-soft border-bad";
      case "Time Limit Exceeded":
        return "text-warn bg-warn-soft border-warn";
      case "Runtime Error":
      case "Compilation Error":
        return "text-accent-ink bg-accent-soft border-accent";
      default:
        return "text-dim bg-page border-line";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-accent-ink" />
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-fg mb-2">Problem not found</h2>
          <button
            onClick={() => navigate("/problems")}
            className="text-accent-ink hover:text-accent-ink font-medium"
          >
            ← Back to problems
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-surface">
      {/* Top Navbar - LeetCode-like */}
      <div className="h-14 border-b border-line bg-surface flex items-center px-4 justify-between shrink-0">
        <div className="flex items-center gap-4">
          {/* Logo/Brand - Clickable */}
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity group"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
              <Code2 className="size-5 text-ink" />
            </div>
            
          </button>

          {/* Back to Problems Button */}
          <button
            onClick={() => navigate("/sheet")}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-dim hover:text-fg hover:bg-raised rounded-lg transition-colors"
          >
            <ArrowLeft className="size-4" />
            Interview sheet
          </button>
        </div>

        {/* Right - Profile Icon */}
        <div className="flex items-center gap-3">
          <UserButton
            appearance={{
              elements: {
                avatarBox: "size-9 rounded-full",
              },
            }}
          />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal" className="h-full">
          {/* Left Panel - Problem Description */}
          <Panel defaultSize={40} minSize={30} maxSize={60}>
            <div className="h-full flex flex-col bg-surface border-r border-line">
              {/* Problem Title & Difficulty */}
              <div className="px-5 py-4 border-b border-line">
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-2xl font-bold text-fg">{problem.title}</h1>
                  <DifficultyBadge level={problem.difficulty} />
                </div>
              </div>

              {/* Tabs */}
              <div className="border-b border-line bg-page">
                <div className="flex px-5">
                  <button
                    onClick={() => setActiveTab("description")}
                    className={`px-4 py-3 text-sm font-medium transition-colors relative ${
                      activeTab === "description"
                        ? "text-fg bg-surface"
                        : "text-dim hover:text-fg"
                    }`}
                  >
                    Description
                    {activeTab === "description" && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab("submissions")}
                    className={`px-4 py-3 text-sm font-medium transition-colors relative ${
                      activeTab === "submissions"
                        ? "text-fg bg-surface"
                        : "text-dim hover:text-fg"
                    }`}
                  >
                    Submissions
                    {activeTab === "submissions" && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />
                    )}
                  </button>
                </div>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {activeTab === "description" && (
                  <div className="prose prose-slate max-w-none">
                    {/* Description */}
                    <div className="mb-6">
                      <div className="text-fg leading-relaxed whitespace-pre-wrap">
                        <ProblemText text={problem.description} />
                      </div>
                    </div>

                    {/* Examples */}
                    {problem.examples && problem.examples.length > 0 && (
                      <div className="mb-6">
                        <h3 className="text-lg font-bold text-fg mb-3">Examples</h3>
                        {problem.examples.map((example, idx) => (
                          <div
                            key={idx}
                            className="mb-4 p-4 bg-page border border-line rounded-lg"
                          >
                            <button
                              onClick={() =>
                                setExpandedExample(expandedExample === idx ? -1 : idx)
                              }
                              className="w-full flex items-center justify-between text-left"
                            >
                              <span className="font-semibold text-fg">
                                Example {idx + 1}
                              </span>
                              {expandedExample === idx ? (
                                <ChevronDown className="size-5 text-dim" />
                              ) : (
                                <ChevronRight className="size-5 text-dim" />
                              )}
                            </button>

                            {expandedExample === idx && (
                              <div className="mt-3 space-y-2 text-sm">
                                <div>
                                  <strong className="text-fg">Input:</strong>
                                  <pre className="mt-1 p-2 bg-surface border border-line rounded text-xs overflow-x-auto">
                                    {example.input}
                                  </pre>
                                </div>
                                <div>
                                  <strong className="text-fg">Output:</strong>
                                  <pre className="mt-1 p-2 bg-surface border border-line rounded text-xs overflow-x-auto">
                                    {example.output}
                                  </pre>
                                </div>
                                {example.explanation && (
                                  <div>
                                    <strong className="text-fg">Explanation:</strong>
                                    <p className="mt-1 text-dim">{example.explanation}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Constraints */}
                    {problem.constraints && problem.constraints.length > 0 && (
                      <div className="mb-6">
                        <h3 className="text-lg font-bold text-fg mb-3">Constraints</h3>
                        <ul className="list-disc list-inside space-y-1 text-sm text-fg">
                          {problem.constraints.map((constraint, idx) => (
                            <li key={idx}><ProblemText text={constraint} /></li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "submissions" && (
                  <div>
                    <h3 className="text-lg font-bold text-fg mb-4">Your Submissions</h3>
                    <SubmissionsPanel 
                      submissions={submissions} 
                      isLoading={loadingSubmissions} 
                    />
                  </div>
                )}
              </div>
            </div>
          </Panel>

          <PanelResizeHandle className="w-2 bg-raised hover:bg-raised transition-colors" />

          {/* Right Panel - Code Editor */}
          <Panel defaultSize={60} minSize={40}>
            <div className="h-full flex flex-col bg-surface">
              {/* Language Selector */}
              <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                <select
                  value={selectedLanguage}
                  onChange={(e) => {
                    setSelectedLanguage(e.target.value);
                    setOutput(null);
                  }}
                  className="px-3 py-2 border border-line rounded-lg text-sm font-medium text-fg bg-surface hover:border-line focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  {Object.entries(LANGUAGE_CONFIG).filter(([key]) => problem.starterCode?.[key]).map(([key, config]) => (
                    <option key={key} value={key}>
                      {config.label}
                    </option>
                  ))}
                </select>
                <RunButtons
                  running={running}
                  onRun={() => execute("run", selectedLanguage, code)}
                  onSubmit={() => execute("submit", selectedLanguage, code)}
                />
              </div>

              {/* Code Editor & Output - Vertically Resizable */}
              <PanelGroup direction="vertical">
                <Panel defaultSize={70} minSize={40} maxSize={85}>
                  <Editor
                    height="100%"
                    language={LANGUAGE_CONFIG[selectedLanguage]?.monacoLang}
                    value={code}
                    onChange={(value) => setCode(value || "")}
                    theme={theme === "dark" ? "vs-dark" : "light"}
                    options={{
                      minimap: { enabled: false },
                      fontSize: 14,
                      lineNumbers: "on",
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      tabSize: 2,
                      wordWrap: "on",
                    }}
                  />
                </Panel>
                
                <PanelResizeHandle className="h-2 bg-raised hover:bg-accent transition-colors cursor-row-resize" />

                {/* Test Cases & Output - Resizable */}
                <Panel defaultSize={30} minSize={15} maxSize={60}>
                  <div className="h-full border-t border-line bg-page overflow-y-auto p-4">
                    <div className="mb-4">
                      <Coach key={slug} slug={slug} language={selectedLanguage} code={code} accepted={output?.status === "Accepted" && output.totalCount === problem.testCount} />
                    </div>
                    {!output && (
                      <p className="text-sm text-dim">
                        {running ? "Running your code..." : "Press Run to try the example tests, or Submit to check every test."}
                      </p>
                    )}
                    {output && (
                      <div className="space-y-3">
                        {/* Status */}
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border font-semibold ${getStatusColor(
                            output.status
                          )}`}
                        >
                          {output.status === "Accepted" ? (
                            <Check className="size-5" />
                          ) : (
                            <X className="size-5" />
                          )}
                          {output.status}
                        </div>

                        {/* Test Cases Summary */}
                        {output.passedCount !== undefined && (
                          <div className="text-sm">
                            <span className="font-medium text-fg">Test Cases:</span>{" "}
                            <span className="text-fg">
                              {output.passedCount} / {output.totalCount} passed
                            </span>
                          </div>
                        )}

                        {/* Compilation Error or Runtime Error */}
                        {output.errorMessage && (
                          <div className="p-3 bg-bad-soft border border-bad rounded-lg">
                            <div className="text-xs font-semibold text-bad mb-1">Error:</div>
                            <pre className="text-xs text-bad whitespace-pre-wrap font-mono">
                              {output.errorMessage}
                            </pre>
                          </div>
                        )}

                        {/* Individual Test Case Results */}
                        {output.testCaseResults && output.testCaseResults.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-sm font-semibold text-fg mb-2">
                              Test Case Results:
                            </div>
                            {output.testCaseResults.map((testResult, index) => (
                              <div
                                key={index}
                                className={`p-3 rounded-lg border ${
                                  testResult.passed
                                    ? "bg-good-soft border-good"
                                    : "bg-bad-soft border-bad"
                                }`}
                              >
                                <div className="flex items-center gap-2 mb-2">
                                  {testResult.passed ? (
                                    <Check className="size-4 text-good" />
                                  ) : (
                                    <X className="size-4 text-bad" />
                                  )}
                                  <span className="text-xs font-semibold text-fg">
                                    Test Case #{index + 1}
                                  </span>
                                </div>
                                
                                {/* Input */}
                                <div className="mb-2">
                                  <div className="text-xs font-semibold text-fg mb-1">
                                    Input:
                                  </div>
                                  <pre className="text-xs p-2 bg-surface border border-line rounded font-mono">
                                    {typeof testResult.input === 'object' 
                                      ? JSON.stringify(testResult.input, null, 2) 
                                      : testResult.input}
                                  </pre>
                                </div>

                                {/* Expected Output */}
                                <div className="mb-2">
                                  <div className="text-xs font-semibold text-fg mb-1">
                                    Expected:
                                  </div>
                                  <pre className="text-xs p-2 bg-surface border border-line rounded font-mono">
                                    {typeof testResult.expected === 'object' 
                                      ? JSON.stringify(testResult.expected, null, 2) 
                                      : testResult.expected}
                                  </pre>
                                </div>

                                {/* Actual Output (if failed) */}
                                {!testResult.passed && testResult.actual != null && (
                                  <div>
                                    <div className="text-xs font-semibold text-fg mb-1">
                                      Your Output:
                                    </div>
                                    <pre className="text-xs p-2 bg-surface border border-line rounded font-mono">
                                      {typeof testResult.actual === 'object' 
                                        ? JSON.stringify(testResult.actual, null, 2) 
                                        : testResult.actual}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </Panel>
              </PanelGroup>
            </div>
          </Panel>
        </PanelGroup>
      </div>
    </div>
  );
}

export default ProblemPage;

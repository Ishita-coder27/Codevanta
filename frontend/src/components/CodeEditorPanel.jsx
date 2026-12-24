import Editor from "@monaco-editor/react";
import CollaborativeEditor from "./CollaborativeEditor";
import RunButtons from "./RunButtons";
import { EyeIcon, EyeOffIcon } from "lucide-react";

const LANGUAGE_CONFIG = {
  javascript: { name: "JavaScript", monacoLang: "javascript" },
  python: { name: "Python", monacoLang: "python" },
  c: { name: "C", monacoLang: "c" },
  cpp: { name: "C++", monacoLang: "cpp" },
  java: { name: "Java", monacoLang: "java" },
};

function CodeEditorPanel({
  selectedLanguage,
  code,
  onLanguageChange,
  onSharedLanguage,
  onCodeChange,
  sessionId,
  userId,
  userName,
  allowRemoteEditing,
  onToggleRemoteEditing,
  canSeed,
  resetKey,
  running,
  canRun,
  onRun,
  onSubmit,
}) {
  return (
    <div className="h-full flex flex-col bg-surface relative group">
      {/* Editor Header / Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-line bg-page">
        <div className="flex items-center gap-3">
          {/* Language Selector */}
          <div className="relative">
            <select
              className="bg-surface px-3 py-1.5 text-sm font-medium text-fg border border-line rounded-lg focus:outline-none cursor-pointer hover:text-fg transition-colors"
              value={selectedLanguage}
              onChange={onLanguageChange}
            >
              {Object.entries(LANGUAGE_CONFIG).map(([key, lang]) => (
                <option key={key} value={key} className="bg-surface text-fg">
                  {lang.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-2">
          <RunButtons running={running} disabled={!canRun} onRun={onRun} onSubmit={onSubmit} />
          {/* Toggle Remote Editing Button */}
          <button
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-2 ${
              allowRemoteEditing
                ? "bg-accent text-ink hover:bg-accent"
                : "bg-raised text-fg hover:bg-raised"
            }`}
            onClick={onToggleRemoteEditing}
            title={allowRemoteEditing ? "Live Editing Enabled" : "Live Editing Disabled"}
          >
            {allowRemoteEditing ? (
              <>
                <EyeIcon className="size-3" />
                Live
              </>
            ) : (
              <>
                <EyeOffIcon className="size-3" />
                Solo
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden relative border-b border-line">
        <CollaborativeEditor
          height={"100%"}
          language={LANGUAGE_CONFIG[selectedLanguage].monacoLang}
          value={code}
          onChange={onCodeChange}
          sessionId={sessionId}
          userId={userId}
          userName={userName}
          allowRemoteEditing={allowRemoteEditing}
          canSeed={canSeed}
          resetKey={resetKey}
          languageKey={selectedLanguage}
          onSharedLanguage={onSharedLanguage}
          options={{
            fontSize: 14,
            fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            minimap: { enabled: false },
            padding: { top: 16, bottom: 16 },
            cursorBlinking: "smooth",
            smoothScrolling: true,
            contextmenu: true,
            scrollbar: {
              vertical: "visible",
              horizontal: "visible",
              verticalScrollbarSize: 10,
              horizontalScrollbarSize: 10,
            },
          }}
        />
      </div>
    </div>
  );
}
export default CodeEditorPanel;

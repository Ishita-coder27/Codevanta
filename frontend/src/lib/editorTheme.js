/** Name of the editor colours for a theme. Pass `addEditorThemes` to the editor as `beforeMount`. */
export const editorTheme = (theme) => (theme === "dark" ? "codevanta-dark" : "light");

export const addEditorThemes = (monaco) =>
  monaco.editor.defineTheme("codevanta-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#0a1a17",
      "editor.lineHighlightBackground": "#112622",
      "editor.selectionBackground": "#1f5446",
      "editorLineNumber.foreground": "#5f8a7c",
      "editorLineNumber.activeForeground": "#9dbab0",
    },
  });

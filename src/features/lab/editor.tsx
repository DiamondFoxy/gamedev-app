import { usePreferences } from "../../lib/preferences";
import { hasFeature } from "../pro/plans";
import { useEntitlementRole } from "../pro/entitlement";
import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker.js?worker";
import JsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker.js?worker";
import "monaco-editor/esm/vs/language/typescript/monaco.contribution.js";
import "monaco-editor/esm/vs/basic-languages/csharp/csharp.contribution.js";
import "monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution.js";
import "monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js";
import type { Term } from "../learning/model";
import type { Language, Result, Track } from "./model";

self.MonacoEnvironment = {
  getWorker(_id, label) {
    return label === "javascript" || label === "typescript"
      ? new JsWorker()
      : new EditorWorker();
  },
};
monaco.languages.register({ id: "gdscript" });
monaco.languages.setMonarchTokensProvider("gdscript", {
  tokenizer: {
    root: [
      [/#.*$/, "comment"],
      [/".*?"/, "string"],
      [
        /\b(extends|var|func|if|else|return|await|for|in|true|false)\b/,
        "keyword",
      ],
      [/\d+(\.\d+)?/, "number"],
    ],
  },
});
monaco.languages.register({ id: "blueprint" });
monaco.languages.setMonarchTokensProvider("blueprint", {
  tokenizer: {
    root: [
      [/->/, "operator"],
      [/"[^"]*"/, "string"],
      [/[0-9]+/, "number"],
    ],
  },
});
const apis: Record<Track, Record<string, string>> = {
  unity: {
    Rigidbody2D: "Unity component that applies 2D physics to a GameObject.",
    FixedUpdate: "Runs on a fixed timer for physics updates.",
    GetComponent: "Gets a component on the same GameObject.",
    Vector2: "A vector with x and y coordinates.",
  },
  unreal: {
    BeginPlay: "Runs when an actor enters play.",
    AddMovementInput: "Adds movement input in a world-space direction.",
    FVector: "A three-dimensional vector.",
    UE_LOG: "Writes a message to Unreal’s output log.",
  },
  godot: {
    CharacterBody2D: "A 2D physics body controlled by script.",
    move_and_slide:
      "Moves the CharacterBody2D using its velocity and slides on collisions.",
    queue_free: "Deletes the node safely at the end of the frame.",
    get_vector: "Combines four input actions into a directional Vector2.",
  },
  web: {
    game: "Object with player and world settings for the preview.",
    speed: "Movement speed in pixels per second.",
    jump: "Upward velocity for a jump.",
    gravity: "Vertical acceleration pulling the character down.",
  },
};
monaco.editor.defineTheme("lab-dark", {
  base: "vs-dark",
  inherit: true,
  rules: [{ token: "comment", foreground: "83A773" }],
  colors: {},
});
monaco.editor.defineTheme("lab-monokai", {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "keyword", foreground: "f92672" },
    { token: "string", foreground: "e6db74" },
  ],
  colors: { "editor.background": "#272822", "editor.foreground": "#f8f8f2" },
});
monaco.editor.defineTheme("lab-dracula", {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "keyword", foreground: "ff79c6" },
    { token: "string", foreground: "f1fa8c" },
  ],
  colors: { "editor.background": "#282a36", "editor.foreground": "#f8f8f2" },
});
monaco.editor.defineTheme("lab-github-light", {
  base: "vs",
  inherit: true,
  rules: [
    { token: "keyword", foreground: "cf222e" },
    { token: "string", foreground: "0a3069" },
  ],
  colors: { "editor.background": "#ffffff", "editor.foreground": "#24292f" },
});
export default function LabEditor({
  code,
  change,
  language,
  track,
  terms,
  checks,
}: {
  code: string;
  change: (code: string) => void;
  language: Language;
  track: Track;
  terms: Term[];
  checks: Result[];
}) {
  const preferences = usePreferences((state) => state.preferences.appearance);
  const pro = hasFeature(useEntitlementRole(), "appearance");
  const element = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const handler = useRef(change);
  const codeRef = useRef(code);
  useEffect(() => {
    handler.current = change;
    codeRef.current = code;
  }, [change, code]);
  useEffect(() => {
    if (!element.current) return;
    const model = monaco.editor.createModel(codeRef.current, language);
    const instance = monaco.editor.create(element.current, {
      model,
      theme: "lab-dark",
      automaticLayout: true,
      minimap: { enabled: false },
      fontSize: 14,
      wordWrap: "on",
      scrollBeyondLastLine: false,
      ariaLabel: "Code editor",
    });
    const subscription = model.onDidChangeContent(() =>
      handler.current(model.getValue()),
    );
    editor.current = instance;
    return () => {
      subscription.dispose();
      instance.dispose();
      model.dispose();
      editor.current = null;
    };
  }, [language]);
  useEffect(() => {
    const names: Record<string, string> = {
      "Dark+": "lab-dark",
      Monokai: "lab-monokai",
      "GitHub Light": "lab-github-light",
      Dracula: "lab-dracula",
    };
    monaco.editor.setTheme(
      pro
        ? (names[preferences?.editorTheme ?? "Dark+"] ?? "lab-dark")
        : "lab-dark",
    );
    editor.current?.updateOptions({
      fontSize: pro ? (preferences?.editorSize ?? 14) : 14,
    });
  }, [language, preferences, pro]);
  useEffect(() => {
    const known = apis[track];
    const complete = monaco.languages.registerCompletionItemProvider(language, {
      provideCompletionItems(model, position) {
        if (model !== editor.current?.getModel()) return { suggestions: [] };
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        };
        return {
          suggestions: Object.entries(known).map(([key, documentation]) => ({
            label: key,
            kind: monaco.languages.CompletionItemKind.Function,
            insertText: key,
            range,
            documentation,
          })),
        };
      },
    });
    const hover = monaco.languages.registerHoverProvider(language, {
      provideHover(model, position) {
        if (model !== editor.current?.getModel()) return null;
        const word = model.getWordAtPosition(position)?.word;
        if (!word) return null;
        const definition =
          terms.find((term) => term.term.toLowerCase() === word.toLowerCase())
            ?.definition ?? known[word];
        return definition ? { contents: [{ value: definition }] } : null;
      },
    });
    return () => {
      complete.dispose();
      hover.dispose();
    };
  }, [language, track, terms]);
  useEffect(() => {
    const model = editor.current?.getModel();
    if (!model) return;
    if (model.getValue() !== code) model.setValue(code);
    monaco.editor.setModelMarkers(
      model,
      "exercise",
      checks
        .filter((check) => !check.passed)
        .map((check) => ({
          startLineNumber: 1,
          startColumn: 1,
          endLineNumber: 1,
          endColumn: Math.max(2, model.getLineMaxColumn(1)),
          message: check.label,
          severity: monaco.MarkerSeverity.Warning,
        })),
    );
  }, [code, checks]);
  return <div className="lab-editor" ref={element} />;
}

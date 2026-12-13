export type Track = "unity" | "unreal" | "godot" | "web";
export type Language =
  "csharp" | "cpp" | "blueprint" | "gdscript" | "javascript";
export type Rule = { label: string; token: string };
export type ExerciseSummary = {
  id: string;
  track: Track;
  language: Language;
  title: string;
  instructions: string;
  position: number;
  pro: boolean;
};
export type Exercise = ExerciseSummary & {
  starter: string;
  tests: Rule[];
  hint_count?: number;
  solution?: string;
  hints?: string[];
};
export type Result = { label: string; passed: boolean };
export const tracks: Record<Track, string> = {
  unity: "Unity",
  unreal: "Unreal",
  godot: "Godot",
  web: "Web Playground",
};
export const languages: Record<Language, string> = {
  csharp: "C#",
  cpp: "C++",
  blueprint: "Blueprint node plan",
  gdscript: "GDScript",
  javascript: "JavaScript",
};
export function checkCode(rules: Rule[], source: string): Result[] {
  if (source.length > 30000)
    throw new Error("Keep the script under 30,000 characters.");
  return rules.map(({ label, token }) => ({
    label,
    passed: Boolean(token) && source.includes(token),
  }));
}
export function fileName(language: Language) {
  return (
    "learning-lab." +
    {
      csharp: "cs",
      cpp: "cpp",
      blueprint: "txt",
      gdscript: "gd",
      javascript: "js",
    }[language]
  );
}

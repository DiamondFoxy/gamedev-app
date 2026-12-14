export interface LessonSummary {
  id: string;
  path_id: string;
  title: string;
  pro: boolean;
  position: number;
  duration: number;
}
export interface Step {
  title: string;
  text: string;
  image: string;
  code: string;
  language: string;
  engines?: EngineGuide[];
  brief?: InstructionBrief;
}
export interface InstructionBrief {
  description: string;
  setup: string[];
  steps: string[];
}
export interface EngineGuide {
  engine: string;
  version: string;
  where: string[];
  panel: string;
  steps: string[];
  check: string;
  mistakes: string[];
  code?: { lang: string; text: string };
  image?: string;
  docs?: string;
  verified: boolean;
}
export interface Quiz {
  question: string;
  choices: string[];
  answer?: number;
}
export interface Lesson extends LessonSummary {
  steps: Step[];
  quiz: Quiz;
  video: string;
}
export interface Path {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  pro: boolean;
  position: number;
  cover: string;
  lessons: LessonSummary[];
}
export interface Term {
  id: string;
  term: string;
  category: string;
  definition: string;
  image: string;
  engines?: EngineGuide[];
  brief?: InstructionBrief;
  questions?: GlossaryQuestion[];
}
export interface GlossaryQuestion {
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
}
export type Role = "guest" | "free" | "pro" | "admin";
export const canRead = (role: Role, pro: boolean) =>
  !pro || role === "pro" || role === "admin";
export const categories = [
  "All Paths",
  "Unity",
  "Unreal",
  "Godot",
  "Game Design",
  "Art",
  "Audio",
  "Programming",
  "Publishing",
];

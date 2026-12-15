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
  /** Unlocked only with reward gems. */
  reward?: boolean;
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
}
export type Role = "guest" | "free" | "plus" | "pro" | "admin";
/** Advanced content: open to Learner Plus, Creator Tier and admins. */
export const canRead = (role: Role, pro: boolean) =>
  !pro || role === "plus" || role === "pro" || role === "admin";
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

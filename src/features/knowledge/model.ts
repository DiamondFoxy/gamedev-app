export type QuestionType = "multiple" | "boolean" | "code" | "order" | "bug";
export type Answer = string | string[];
export type Question = {
  id: string;
  lesson_id: string | null;
  lab_id: string | null;
  scope: "step" | "final" | "lab";
  step_index: number | null;
  position: number;
  topic: string;
  question_type: QuestionType;
  prompt: string;
  options: string[];
  answer?: Answer;
  explanation?: string;
};
export type Feedback = {
  correct: boolean;
  explanation: string;
  xp: number;
  gems: number;
  queued?: boolean;
};
export type ProgressByQuestion = Record<
  string,
  { correct: boolean; attempts: number }
>;
export function evaluate(question: Question, response: Answer): boolean {
  if (
    question.question_type === "code" &&
    typeof question.answer === "string" &&
    typeof response === "string"
  ) {
    const normalize = (text: string) => text.trim().replace(/\s+/g, " ");
    return normalize(question.answer) === normalize(response);
  }
  return JSON.stringify(question.answer) === JSON.stringify(response);
}
export function passesFinal(questionCount: number, correct: number) {
  return (
    questionCount >= 3 &&
    questionCount <= 5 &&
    correct * 100 >= questionCount * 70
  );
}
export function scores(
  records: { path: string | null; topic: string; first_try_correct: boolean }[],
  by: "path" | "topic",
) {
  const groups = new Map<string, { correct: number; total: number }>();
  for (const record of records) {
    const label = record[by] ?? "Code Lab";
    const prior = groups.get(label) ?? { correct: 0, total: 0 };
    groups.set(label, {
      correct: prior.correct + Number(record.first_try_correct),
      total: prior.total + 1,
    });
  }
  return [...groups]
    .map(([label, data]) => ({
      label,
      ...data,
      percent: Math.round((data.correct * 100) / data.total),
    }))
    .sort((a, b) => a.percent - b.percent || a.label.localeCompare(b.label));
}

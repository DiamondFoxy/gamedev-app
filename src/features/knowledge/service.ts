import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { deviceStorage, registerProfileStore } from "../../lib/device-storage";
import { mergeRows, useContent } from "../admin/local-data";
import { giveGuestCheckReward } from "../rewards/service";
import questions from "./device-questions.json";
import {
  evaluate,
  type Answer,
  type Feedback,
  type ProgressByQuestion,
  type Question,
} from "./model";

export const localQuestions = questions as Question[];
export type ReviewEntry = {
  question_id: string;
  lesson_id: string | null;
  lab_id: string | null;
  topic: string;
  prompt: string;
  path: string | null;
  first_try_correct: boolean;
  correct: boolean;
  attempts: number;
  response?: Answer;
};
const useDeviceChecks = create<{
  local: Record<string, ReviewEntry>;
  setResult: (
    question: Question,
    correct: boolean,
    answer: Answer,
  ) => { xp: number; gems: number };
}>()(
  persist(
    (set, get) => ({
      local: {},

      setResult(question, correct, answer) {
        const previous = get().local[question.id];
        const rewards = {
          xp: correct && !previous?.correct ? 10 : 0,
          gems: correct && !previous ? 2 : 0,
        };
        set(({ local }) => ({
          local: {
            ...local,
            [question.id]: {
              question_id: question.id,
              lesson_id: question.lesson_id,
              lab_id: question.lab_id,
              topic: question.topic,
              prompt: question.prompt,
              path: null,
              correct: Boolean(previous?.correct || correct),
              first_try_correct: previous?.first_try_correct ?? correct,
              attempts: (previous?.attempts ?? 0) + 1,
              response: answer,
            },
          },
        }));
        return rewards;
      },
    }),
    {
      name: "knowledge-device",
      storage: createJSONStorage(() => deviceStorage),
      skipHydration: true,
      partialize: (state) => ({ local: state.local }),
    },
  ),
);
export function useKnowledge(lessonId?: string, labId?: string) {
  const query = useContent();
  const questions = mergeRows(localQuestions, query.data?.content.questions)
    .filter((question) =>
      lessonId
        ? question.lesson_id === lessonId
        : labId
          ? question.lab_id === labId
          : false,
    )
    .sort((a, b) => a.position - b.position);
  const rows = useDeviceChecks((state) => state.local);
  const stats: ProgressByQuestion = rows;
  async function submit(question: Question, answer: Answer): Promise<Feedback> {
    const correct = evaluate(question, answer);
    const earned = useDeviceChecks
      .getState()
      .setResult(question, correct, answer);
    giveGuestCheckReward(earned.xp, earned.gems);
    return { correct, explanation: question.explanation ?? "", ...earned };
  }
  return {
    questions,
    stats,
    submit,
    loading: query.isPending,
    error: query.error,
  };
}
export function useKnowledgeReview() {
  const local = useDeviceChecks((state) => state.local);
  return {
    rows: Object.values(local),
    loading: false,
    error: null as Error | null,
  };
}

registerProfileStore(
  () => useDeviceChecks.setState(useDeviceChecks.getInitialState(), true),
  () => useDeviceChecks.persist.rehydrate(),
);

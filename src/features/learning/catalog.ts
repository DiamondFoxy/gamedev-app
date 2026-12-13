import { useContent, mergeRows } from "../admin/local-data";
import { useEntitlementRole } from "../pro/entitlement";
import { canRead, type Path, type Lesson, type Term } from "./model";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

type Catalog = {
  paths: Path[];
  lessons: Lesson[];
  glossary: Term[];
};
const emptyCatalog: Catalog = { paths: [], lessons: [], glossary: [] };
const fetchCatalog = async (): Promise<Catalog> =>
  (await import("./device-data.json")).default;
function lessonOverrides(lesson: Lesson, patch: unknown): Lesson {
  if (!patch || typeof patch !== "object") return lesson;
  const values = patch as Record<string, unknown>;
  const steps = (Array.isArray(values.steps) ? values.steps : lesson.steps).map(
    (step, index) => {
      const changes = Object.fromEntries(
        ["title", "text", "image", "code", "language"].flatMap((field) => {
          const value = values["steps/" + index + "/" + field];
          return typeof value === "string" ? [[field, value]] : [];
        }),
      );
      return { ...step, ...changes };
    },
  );
  return { ...lesson, ...values, steps };
}
export function useCatalog(enabled = true) {
  const result = useContent();
  const content = result.data?.content;
  const seed = useQuery({
    queryKey: ["bundled-catalog"],
    queryFn: fetchCatalog,
    enabled,
    staleTime: Infinity,
    networkMode: "always",
  });
  const localCatalog = seed.data ?? emptyCatalog;
  const data = useMemo(() => {
    if (!enabled) return emptyCatalog;
    const lessons = mergeRows(localCatalog.lessons, content?.lessons);
    const paths = mergeRows(localCatalog.paths, content?.paths)
      .map((p) => ({
        ...p,
        lessons: lessons
          .filter((lesson) => lesson.path_id === p.id)
          .sort((a, b) => a.position - b.position),
      }))
      .sort((a, b) => a.position - b.position);
    return {
      paths,
      glossary: mergeRows(localCatalog.glossary, content?.glossary),
      lessons,
    };
  }, [content, enabled, localCatalog]);
  return {
    ...result,
    data,
    isPending: seed.isPending || result.isPending,
    isError: seed.isError || result.isError,
  };
}
export function useLesson(id: string) {
  const role = useEntitlementRole();
  const result = useCatalog();
  const lesson = result.data.lessons.find((lesson) => lesson.id === id);
  const path = result.data.paths.find((path) => path.id === lesson?.path_id);
  const published = useContent().data?.content.lessons?.[id];
  return {
    ...result,
    data:
      lesson && path && canRead(role, Boolean(path.pro || lesson.pro))
        ? lessonOverrides(lesson, published)
        : null,
  };
}

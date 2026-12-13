import { Fragment, type ReactNode } from "react";
export function LessonText({
  text,
  part = (value) => value,
}: {
  text: string;
  part?: (text: string) => ReactNode;
}) {
  return (
    <>
      {text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/).map((segment, i) => {
        if (segment.startsWith("**") && segment.endsWith("**"))
          return <strong key={i}>{part(segment.slice(2, -2))}</strong>;
        if (segment.startsWith("*") && segment.endsWith("*"))
          return <em key={i}>{part(segment.slice(1, -1))}</em>;
        return <Fragment key={i}>{part(segment)}</Fragment>;
      })}
    </>
  );
}

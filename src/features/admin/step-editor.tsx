import { useRef } from "react";
import { Bold, Italic } from "lucide-react";
import { Button } from "../../components/ui";
export function StepEditor({
  value,
  set,
}: {
  value: string;
  set: (value: string) => void;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  function style(delimiter: string) {
    const input = field.current;
    if (!input) return;
    const start = input.selectionStart,
      end = input.selectionEnd;
    const selected = value.slice(start, end) || "text";
    set(
      value.slice(0, start) +
        delimiter +
        selected +
        delimiter +
        value.slice(end),
    );
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(
        start + delimiter.length,
        start + delimiter.length + selected.length,
      );
    });
  }
  return (
    <div className="stack">
      <div className="bar" aria-label="Step formatting">
        <Button
          type="button"
          aria-label="Bold"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => style("**")}
        >
          <Bold size={16} />
        </Button>
        <Button
          type="button"
          aria-label="Italic"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => style("*")}
        >
          <Italic size={16} />
        </Button>
      </div>
      <label className="field">
        Step instructions
        <textarea
          required
          ref={field}
          rows={5}
          value={value}
          onChange={(event) => set(event.target.value)}
        />
      </label>
    </div>
  );
}

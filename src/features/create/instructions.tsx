import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export type Instruction = {
  what: string;
  where: string;
  route?: string;
  target: string;
};

export function InstructionLines({
  instruction,
  onHelp,
}: {
  instruction: Instruction;
  onHelp?: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <div className="stack">
      <p>
        <strong>What to do:</strong> {instruction.what}
      </p>
      <p>
        <strong>Where to go:</strong> {instruction.where}
      </p>
      <button
        className="button"
        type="button"
        onClick={() => {
          onHelp?.();
          const params = new URLSearchParams(
            instruction.route ? "" : location.search,
          );
          params.set("show", instruction.target);
          navigate({
            pathname: instruction.route ?? location.pathname,
            search: params.toString(),
          });
        }}
      >
        Show me
      </button>
    </div>
  );
}

export function InstructionHighlight() {
  const { search, key } = useLocation();
  useEffect(() => {
    const id = new URLSearchParams(search).get("show");
    if (!id || !/^[a-z0-9-]+$/.test(id)) return;
    let element: HTMLElement | null = null;
    let clear: number | undefined;
    const find = () => {
      element = document.querySelector<HTMLElement>(
        `[data-guide-target="${id}"]`,
      );
      if (!element) return;
      observer.disconnect();
      element.classList.add("instruction-highlight");
      element.scrollIntoView({ block: "center" });
      element.focus({ preventScroll: true });
      clear = window.setTimeout(
        () => element?.classList.remove("instruction-highlight"),
        4500,
      );
    };
    const observer = new MutationObserver(find);
    observer.observe(document.body, { childList: true, subtree: true });
    find();
    const deadline = window.setTimeout(() => observer.disconnect(), 5000);
    return () => {
      observer.disconnect();
      window.clearTimeout(deadline);
      window.clearTimeout(clear);
      element?.classList.remove("instruction-highlight");
    };
  }, [search, key]);
  return null;
}

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Pencil } from "lucide-react";
import { Button, Card, Status } from "../../components/ui";
import {
  contentAction,
  resizePhoto,
  useLocalPreview,
  type ContentVersion,
  type DraftVersion,
  type Pack,
} from "./local-data";

export type Target = { scope: string; item: string; field: string };
type Editor = {
  preview: boolean;
  content: Pack;
  drafts: { scope: string; item: string; patch: Record<string, unknown> }[];
  save: (target: Target, value: unknown) => Promise<void>;
  replace: (pack: Pack) => Promise<void>;
  report: (message: string) => void;
  publish: () => Promise<void>;
  togglePreview: () => void;
  dirty: boolean;
};
const Context = createContext<Editor | null>(null);
const settings = new Set(["branding", "app", "pricing", "rewards", "themes"]);
export const useInlineEditor = () => useContext(Context);
function patch(content: Pack, target: Target): Record<string, unknown> {
  const part = content[target.scope] ?? {};
  return settings.has(target.scope)
    ? part
    : ((part[target.item] ?? {}) as Record<string, unknown>);
}
export function useDraftValue<T>(target: Target, fallback: T): T {
  const editor = useInlineEditor();
  const value = editor?.preview
    ? patch(editor.content, target)[target.field]
    : undefined;
  return value === undefined ? fallback : (value as T);
}
export function InlineText({
  target,
  value,
  numeric = false,
  buttonOnly = false,
}: {
  target: Target;
  value: string;
  numeric?: boolean;
  buttonOnly?: boolean;
}) {
  const editor = useInlineEditor();
  const shown = useDraftValue(target, value);
  const [editing, setEditing] = useState<string>();
  return (
    <>
      {!buttonOnly && shown}
      {editor &&
        !editor.preview &&
        (editing !== undefined ? (
          <span className="bar inline-input">
            <input
              aria-label={"Draft " + target.field}
              value={editing}
              onClick={(event) => event.preventDefault()}
              onChange={(event) => setEditing(event.target.value)}
            />
            <Button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                const next = numeric ? Number(editing) : editing;
                if (
                  numeric &&
                  (!editing.trim() ||
                    !Number.isFinite(next) ||
                    Number(next) < 0)
                ) {
                  editor.report("Enter a valid amount.");
                  return;
                }
                void editor.save(target, next).then(
                  () => setEditing(undefined),
                  (error) => editor.report(error.message),
                );
              }}
            >
              Save draft
            </Button>
            <Button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                setEditing(undefined);
              }}
            >
              Cancel
            </Button>
          </span>
        ) : (
          <Button
            type="button"
            variant="quiet"
            aria-label={"Edit " + target.field}
            onClick={(event) => {
              event.preventDefault();
              setEditing(
                String(patch(editor.content, target)[target.field] ?? value),
              );
            }}
          >
            <Pencil size={14} aria-hidden />
          </Button>
        ))}
    </>
  );
}
export function InlinePhoto({
  target,
  size,
}: {
  target: Target;
  size: string;
}) {
  const editor = useInlineEditor();
  return editor && !editor.preview ? (
    <label className="button quiet">
      <ImagePlus size={14} aria-hidden /> Replace photo
      <input
        aria-label={"Replace " + target.field + " photo"}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file)
            void resizePhoto(file, size)
              .then((image) => contentAction<string>("photo", image))
              .then((image) => editor.save(target, image))
              .catch((error) => editor.report(error.message));
          event.target.value = "";
        }}
      />
    </label>
  ) : null;
}
export function InlineEditor({
  owner,
  children,
  showToolbar = true,
  active = true,
}: {
  owner?: string;
  children: ReactNode;
  showToolbar?: boolean;
  active?: boolean;
}) {
  const cache = useQueryClient();
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [restore, setRestore] = useState("");
  const key = ["local-editor", owner];
  const query = useQuery({
    queryKey: key,
    enabled: Boolean(owner && (active || preview)),
    queryFn: () => contentAction<DraftVersion>("editor"),
    networkMode: "always",
  });
  const content = query.data?.content ?? {};
  useEffect(() => {
    useLocalPreview.setState({
      content: owner && preview ? query.data?.content : undefined,
    });
    return () => {
      useLocalPreview.setState({ content: undefined });
    };
  }, [owner, preview, query.data?.content]);
  useEffect(() => {
    setPreview(false);
    setMessage("");
    setRestore("");
  }, [owner]);
  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(""), 4500);
    return () => window.clearTimeout(timeout);
  }, [message]);
  async function replace(next: Pack) {
    await contentAction("draft", next);
    cache.setQueryData<DraftVersion>(key, (previous) => ({
      revision: previous?.revision ?? 0,
      history: previous?.history ?? [],
      draft: true,
      content: next,
    }));
    setMessage("Draft saved.");
  }
  async function save(target: Target, value: unknown) {
    const latest = cache.getQueryData<DraftVersion>(key)?.content ?? content;
    const updated = { ...patch(latest, target), [target.field]: value };
    const section = settings.has(target.scope)
      ? updated
      : { ...latest[target.scope], [target.item]: updated };
    await replace({ ...latest, [target.scope]: section });
  }
  async function run(action: string, success: string, value?: unknown) {
    setBusy(true);
    try {
      const result = await contentAction<ContentVersion | null>(action, value);
      if (result) cache.setQueryData(["local-content"], result);
      await cache.invalidateQueries({ queryKey: key });
      setPreview(false);
      setMessage(success);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  const drafts = [...settings]
    .filter((scope) => content[scope])
    .map((scope) => ({ scope, item: scope, patch: content[scope] }));
  return (
    <Context.Provider
      value={
        owner && (active || preview)
          ? {
              preview,
              content,
              drafts,
              save,
              replace,
              report: setMessage,
              publish: () => run("publish", "Changes saved on this device."),
              togglePreview: () => setPreview(!preview),
              dirty: Boolean(query.data?.draft),
            }
          : null
      }
    >
      {owner && (showToolbar || (preview && !active)) && (
        <section className="editor-toolbar" aria-label="Edit mode">
          <Card className="stack">
            <div className="bar">
              <strong>{preview ? "Private draft preview" : "Edit mode"}</strong>
              <Button
                aria-pressed={preview}
                disabled={!query.data?.draft}
                onClick={() => setPreview(!preview)}
              >
                Preview
              </Button>
              <Button
                variant="primary"
                disabled={busy || !query.data?.draft}
                onClick={() => void run("publish", "Published on this device.")}
              >
                Publish
              </Button>
              <Button
                disabled={busy || !query.data?.draft}
                onClick={() => void run("discard", "Draft changes undone.")}
              >
                Undo draft
              </Button>
              <label>
                History{" "}
                <select
                  value={restore}
                  onChange={(event) => setRestore(event.target.value)}
                >
                  <option value="">Select a version</option>
                  {query.data?.history.map((row) => (
                    <option key={row.id} value={row.id}>
                      #{row.id} · {new Date(row.at * 1000).toLocaleString()}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                disabled={busy || !restore}
                onClick={() => {
                  if (
                    window.confirm(
                      "Restore this earlier version on this device?",
                    )
                  )
                    void run("restore", "Version restored.", Number(restore));
                }}
              >
                Restore version
              </Button>
            </div>
            {message && <Status>{message}</Status>}
            {query.error && <Status error>{query.error.message}</Status>}
          </Card>
        </section>
      )}
      {owner && !showToolbar && message && (
        <div className="auth-notice" role="status">
          {message}
        </div>
      )}
      {children}
    </Context.Provider>
  );
}

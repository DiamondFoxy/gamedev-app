import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Trash2, Upload } from "lucide-react";
import { Button, Card, Status } from "../../components/ui";
import { uploadMedia } from "./data";

export function Text({
  label,
  value,
  set,
  multiline = false,
  required = false,
}: {
  label: string;
  value: string;
  set: (value: string) => void;
  multiline?: boolean;
  required?: boolean;
}) {
  return (
    <label className="field">
      {label}
      {multiline ? (
        <textarea
          rows={3}
          required={required}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <input
          required={required}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      )}
    </label>
  );
}
export function NumberField({
  label,
  value,
  set,
  min = 0,
  max = 100000,
}: {
  label: string;
  value: number;
  set: (value: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label className="field">
      {label}
      <input
        type="number"
        required
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
}
export function Toggle({
  label,
  value,
  set,
}: {
  label: string;
  value: boolean;
  set: (value: boolean) => void;
}) {
  return (
    <label className="bar">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => set(e.target.checked)}
      />
      {label}
    </label>
  );
}
export function MediaField({
  label,
  value,
  set,
  privateAsset = false,
  accept = "image/*",
}: {
  label: string;
  value: string;
  set: (value: string) => void;
  privateAsset?: boolean;
  accept?: string;
}) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="stack">
      <Text label={label} value={value} set={set} />
      <label className="bar small">
        <Upload size={15} /> Upload {label.toLowerCase()}{" "}
        <input
          disabled={busy}
          type="file"
          accept={accept}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            setStatus("Uploading…");
            void uploadMedia(file, privateAsset)
              .then(
                (path) => {
                  set(path);
                  setStatus("Uploaded. Save the form to apply.");
                },
                (error) => setStatus(error.message),
              )
              .finally(() => setBusy(false));
          }}
        />
      </label>
      {status && <Status>{status}</Status>}
    </div>
  );
}
export function Editor({
  title,
  children,
  save,
  remove,
}: {
  title: string;
  children: ReactNode;
  save: () => Promise<void>;
  remove?: () => Promise<void>;
}) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function run(fn: () => Promise<void>, success: string) {
    setBusy(true);
    setStatus("");
    setError(false);
    try {
      await fn();
      setStatus(success);
    } catch (error) {
      setError(true);
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    void run(save, "Saved.");
  }
  return (
    <Card>
      <h2>{title}</h2>
      <form className="stack" onSubmit={submit}>
        {children}
        <div className="actions">
          <Button variant="primary" disabled={busy}>
            Save changes
          </Button>
          {remove && (
            <Button
              type="button"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm("Delete this record and its dependent data?")
                )
                  void run(remove, "Deleted.");
              }}
            >
              <Trash2 size={15} /> Delete
            </Button>
          )}
        </div>
      </form>
      {status && (
        <div className="toast">
          <Status error={error}>{status}</Status>
        </div>
      )}
    </Card>
  );
}
export function OrderList<T extends { id: string; title: string }>({
  rows,
  selected,
  select,
  reorder,
}: {
  rows: T[];
  selected: string;
  select: (id: string) => void;
  reorder: (ids: string[]) => Promise<void>;
}) {
  const [drag, setDrag] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function move(id: string, target: number) {
    const keys = rows.map((r) => r.id);
    const index = keys.indexOf(id);
    if (
      busy ||
      index < 0 ||
      target < 0 ||
      target >= keys.length ||
      target === index
    )
      return;
    keys.splice(index, 1);
    keys.splice(target, 0, id);
    setBusy(true);
    setMessage("");
    try {
      await reorder(keys);
      setMessage("Order saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      {rows.map((row, index) => (
        <div
          key={row.id}
          className="row list-item"
          draggable={!busy}
          onDragStart={(event) => {
            setDrag(row.id);
            event.dataTransfer.setData("text/plain", row.id);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void move(drag, index);
            setDrag("");
          }}
        >
          <Button
            aria-pressed={row.id === selected}
            variant={row.id === selected ? "primary" : "quiet"}
            onClick={() => select(row.id)}
          >
            {row.title}
          </Button>
          <div className="bar">
            <Button
              aria-label={"Move " + row.title + " up"}
              disabled={busy || index === 0}
              onClick={() => void move(row.id, index - 1)}
            >
              <ArrowUp size={14} />
            </Button>
            <Button
              aria-label={"Move " + row.title + " down"}
              disabled={busy || index === rows.length - 1}
              onClick={() => void move(row.id, index + 1)}
            >
              <ArrowDown size={14} />
            </Button>
          </div>
        </div>
      ))}
      {message && <Status>{message}</Status>}
    </div>
  );
}

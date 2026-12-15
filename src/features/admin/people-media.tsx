import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Status } from "../../components/ui";
import { backend, checked } from "../../services/supabase";
import { useSession } from "../account/session";
import {
  listMedia,
  useAdminActions,
  type ConfigData,
  type Dataset,
  type User,
} from "./data";
import { Editor, MediaField, Text } from "./forms";
export function Users() {
  const actions = useAdminActions();
  const account = useSession((s) => s.user?.id);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [working, setWorking] = useState("");
  const list = useQuery({
    queryKey: ["admin", "users", search],
    queryFn: async () => {
      const query = backend()
        .from("profiles")
        .select("id,email,display_name,role")
        .order("email")
        .limit(100);
      const filtered = search
        .trim()
        .replace(/[%_\\]/g, "")
        .slice(0, 100);
      return ((await checked(
        filtered ? query.ilike("email", "%" + filtered + "%") : query,
      )) ?? []) as User[];
    },
  });
  async function change(id: string, role: User["role"] | null, reset: boolean) {
    setWorking(id);
    setFailed(false);
    setMessage("");
    try {
      await checked(
        backend().rpc("admin_change_user", {
          learner: id,
          new_role: role,
          reset_progress: reset,
        }),
      );
      await actions.refresh();
      setMessage(reset ? "Progress reset." : "Role updated.");
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setWorking("");
    }
  }
  return (
    <Card>
      <h2>Users</h2>
      <Text label="Search users by email" value={search} set={setSearch} />
      {message && <Status error={failed}>{message}</Status>}
      {list.isError && <Status error>{list.error.message}</Status>}
      {list.data?.map((user) => (
        <div className="row list-item" key={user.id}>
          <div>
            <strong>{user.display_name || user.email}</strong>
            <p className="small">{user.email}</p>
          </div>
          <div className="bar">
            <label className="field small">
              Role
              <select
                disabled={working === user.id || user.id === account}
                value={user.role}
                onChange={(e) =>
                  void change(user.id, e.target.value as User["role"], false)
                }
              >
                <option value="free">Free</option>
                <option value="plus">Learner Plus</option>
                <option value="pro">Creator Tier</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <Button
              disabled={working === user.id}
              onClick={() => {
                if (
                  window.confirm("Reset all lessons and XP for this account?")
                )
                  void change(user.id, null, true);
              }}
            >
              Reset progress
            </Button>
          </div>
        </div>
      ))}
      {list.isPending && (
        <div className="skeleton" aria-label="Loading users" />
      )}
      {list.data?.length === 0 && <Status>No matching users.</Status>}
    </Card>
  );
}
export function Media({ data }: { data: Dataset }) {
  const actions = useAdminActions();
  const [assets, setAssets] = useState(data.settings.assets);
  const [message, setMessage] = useState("");
  const [upload, setUpload] = useState("");
  const query = useQuery({ queryKey: ["admin", "media"], queryFn: listMedia });
  const references = [
    ...data.paths.map((path) => [path.title, path.cover]),
    ...data.lessons.flatMap((l) => [
      [l.title, l.video],
      ...l.steps.map((s) => [l.title + " · " + s.title, s.image]),
    ]),
    ...data.glossary.map((t) => [t.term, t.image]),
    ...Object.entries(data.settings.branding),
    ...Object.entries(data.settings.assets),
  ];
  return (
    <div className="stack">
      <Editor
        title="Engine starter and helper files"
        save={() => actions.settings("assets", assets)}
      >
        {(Object.keys(assets) as (keyof ConfigData["assets"])[]).map((key) => (
          <MediaField
            key={key}
            label={key.replaceAll("_", " ")}
            accept=".zip,.unitypackage,.gz"
            privateAsset
            value={assets[key]}
            set={(value) => setAssets({ ...assets, [key]: value })}
          />
        ))}
      </Editor>
      <Card>
        <div className="row">
          <h2>Media Library</h2>
          <Button onClick={() => void query.refetch()}>Refresh</Button>
        </div>
        <MediaField
          label="Upload public media"
          value={upload}
          set={(value) => {
            setUpload(value);
            void query.refetch();
          }}
        />
        {query.isError && <Status error>{query.error.message}</Status>}
        {message && <Status>{message}</Status>}
        {query.data?.map((file) => {
          const used = references
            .filter(([, reference]) => reference === file.reference)
            .map(([title]) => title);
          return (
            <div className="row list-item" key={file.reference}>
              <div>
                <h3>{file.name}</h3>
                <p>
                  {used.length ? used.join(", ") : "Unused"} ·{" "}
                  {file.bucket === "pro-media"
                    ? "Creator Tier media"
                    : "Public media"}
                </p>
              </div>
              <Button
                disabled={Boolean(used.length)}
                onClick={() => {
                  if (!window.confirm("Delete this unused file?")) return;
                  void checked(
                    backend().storage.from(file.bucket).remove([file.key]),
                  ).then(
                    () => {
                      setMessage("File deleted.");
                      void query.refetch();
                    },
                    (error) => setMessage(error.message),
                  );
                }}
              >
                Delete file
              </Button>
            </div>
          );
        })}
        {query.data?.length === 0 && <Status>No media uploaded.</Status>}
      </Card>
    </div>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Button, Card, Heading, Locked, Status } from "../../components/ui";
import { canRead, type Role } from "../learning/model";
import { downloadBlob } from "../pro/downloads";
import { openExternal, platform } from "../pro/platform";

export type Engine = "unity" | "unreal" | "godot";
export type Editor = { engine: Engine; path: string; version: string };
type Project = { engine: Engine; path: string; opened: string };
const engines = {
  unity: "Unity Editor",
  unreal: "Unreal Engine 5",
  godot: "Godot 4",
} as const;
export const useEngines = create<{
  saved: Partial<Record<Engine, Editor>>;
  recent: Project[];
  save: (editor: Editor) => void;
  opened: (engine: Engine, path: string) => void;
}>()(
  persist(
    (set) => ({
      saved: {},
      recent: [],
      save: (editor) =>
        set(({ saved }) => ({ saved: { ...saved, [editor.engine]: editor } })),
      opened: (engine, path) =>
        set(({ recent }) => ({
          recent: [
            { engine, path, opened: new Date().toISOString() },
            ...recent.filter((project) => project.path !== path),
          ].slice(0, 8),
        })),
    }),
    { name: "engine-connect" },
  ),
);
export function EngineConnect({ role }: { role: Role }) {
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [projectChoice, setProjectChoice] = useState<Project | null>(null);
  const { saved, recent, save, opened } = useEngines();
  const desktop = platform === "desktop";
  const pro = canRead(role, true);
  const detected = useQuery({
    queryKey: ["engine-detection", saved],
    enabled: desktop,
    queryFn: async () => {
      const installed = await invoke<Editor[]>("detect_engines");
      const manual = await Promise.all(
        Object.values(saved).map((editor) =>
          invoke<Editor>("validate_engine", {
            engine: editor.engine,
            path: editor.path,
          }).catch(() => null),
        ),
      );
      return [
        ...manual.filter((editor): editor is Editor => Boolean(editor)),
        ...installed,
      ];
    },
  });
  async function run(task: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      await task();
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  function browse(engine: Engine) {
    return run(async () => {
      const path = await open({
        multiple: false,
        title: "Choose " + engines[engine] + " executable",
      });
      if (path) save(await invoke<Editor>("validate_engine", { engine, path }));
    });
  }
  function pickProject(engine: Engine) {
    return run(async () => {
      const path = await open(
        engine !== "unreal"
          ? {
              directory: true,
              title: "Choose the " + engines[engine] + " project folder",
            }
          : {
              title: "Choose the Unreal project file",
              filters: [{ name: "Unreal Project", extensions: ["uproject"] }],
            },
      );
      if (path) setProjectChoice({ path, engine, opened: "" });
    });
  }
  function start() {
    if (!projectChoice) return;
    const editor = detected.data?.find(
      (e) => e.engine === projectChoice.engine,
    );
    if (!editor) {
      setMessage("Connect the editor first.");
      setFailed(true);
      return;
    }
    void run(async () => {
      await invoke("launch_project", {
        engine: editor.engine,
        path: editor.path,
        project: projectChoice.path,
      });
      opened(editor.engine, projectChoice.path);
      setProjectChoice(null);
      setMessage(engines[editor.engine] + " started.");
    });
  }
  function download(engine: Engine, kind: "starter" | "helper") {
    return run(async () => {
      const project =
        kind === "helper" && desktop
          ? await open({
              directory: true,
              title: "Choose the project to install the helper in",
            })
          : null;
      if (kind === "helper" && desktop && !project) return;
      const response = await fetch(
        import.meta.env.BASE_URL + "engine/" + engine + "-" + kind + ".zip",
      );
      if (!response.ok) throw new Error("Could not download the file.");
      if (project) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.length > 5 * 1024 * 1024)
          throw new Error("The helper exceeds 5 MB.");
        await invoke("install_helper", {
          engine,
          project,
          archive: Array.from(bytes),
        });
        setMessage(
          engine === "godot"
            ? "Helper installed. Enable it in Project Settings → Plugins."
            : "Helper installed. Reopen the project to use it.",
        );
        return;
      }
      downloadBlob(await response.blob(), engine + "-" + kind + ".zip");
      setMessage(
        kind === "helper"
          ? engine === "unity"
            ? "Extract the helper archive into the Assets folder in Unity."
            : engine === "godot"
              ? "Extract the helper into the Godot addons folder, then enable it in Project Settings."
              : "Extract the helper into the Plugins directory of your Unreal project, then reopen the project."
          : "Starter project downloaded.",
      );
    });
  }
  function renderEditor(engine: Engine) {
    const editor = detected.data?.find((e) => e.engine === engine);
    return (
      <Card key={engine}>
        <div className="row">
          <div>
            <h2>{engines[engine]}</h2>
            <p className="small">
              {editor?.version ??
                (detected.isFetching
                  ? "Checking installations…"
                  : "No editor detected")}
            </p>
          </div>
          <span className={"badge " + (editor ? "free" : "danger")}>
            {editor ? "Connected" : "Not Found"}
          </span>
        </div>
        <div className="row engine-path">
          <code>
            {editor?.path ?? "Choose your editor executable to connect."}
          </code>
          <Button
            disabled={!desktop || busy}
            onClick={() => void browse(engine)}
          >
            Browse
          </Button>
        </div>
        <div className="actions">
          <Button
            variant="primary"
            disabled={!desktop || !editor || busy}
            onClick={() => void pickProject(engine)}
          >
            Open in Engine
          </Button>
          {pro ? (
            <>
              <Button
                disabled={busy}
                onClick={() => void download(engine, "starter")}
              >
                Download Starter
              </Button>
              <Button
                disabled={busy}
                onClick={() => void download(engine, "helper")}
              >
                Install Helper Plugin (Creator Tier)
              </Button>
            </>
          ) : (
            <>
              <Link className="button" to="/pro">
                <Locked>Download Starter</Locked>
              </Link>
              <Link className="button" to="/pro">
                <Locked>Install Helper Plugin (Creator Tier)</Locked>
              </Link>
            </>
          )}
        </div>
      </Card>
    );
  }
  return (
    <>
      <Heading
        title="Engine Connect"
        subtitle="Connect Unity, Unreal Engine, and Godot to open local projects and use editor helpers."
      />
      {!desktop && (
        <div className="row engine-platform">
          <span className="bar">
            Connect editors in the Windows or Linux app.
          </span>
          <Button
            onClick={() =>
              void run(async () => {
                const base =
                  import.meta.env.VITE_AUTH_REDIRECT || window.location.origin;
                const web = base.startsWith("http") ? base : "";
                await openExternal(
                  "mailto:?subject=" +
                    encodeURIComponent("Open Engine Connect on my computer") +
                    "&body=" +
                    encodeURIComponent(
                      "Open Engine Connect in the desktop app. " +
                        (web ? web + "/#/engine" : ""),
                    ),
                );
              })
            }
          >
            Send to my computer
          </Button>
        </div>
      )}
      {desktop && (
        <div className="actions filters">
          <Button
            onClick={() => void detected.refetch()}
            disabled={detected.isFetching}
          >
            Scan for editors
          </Button>
          {detected.isError && (
            <Status error>
              Editor detection failed. Try browsing to the executable.
            </Status>
          )}
        </div>
      )}
      {message && <Status error={failed}>{message}</Status>}
      <div className="split">
        {renderEditor("unity")}
        {renderEditor("unreal")}
      </div>
      {projectChoice && (
        <Card className="dashboard-stats">
          <h2>Open local project</h2>
          <p>{projectChoice.path}</p>
          <div className="actions">
            <Button variant="primary" disabled={busy} onClick={start}>
              Open project
            </Button>
            <Button onClick={() => setProjectChoice(null)}>Cancel</Button>
          </div>
        </Card>
      )}
      <Card className="dashboard-stats">
        <h2>Recent Starter Projects</h2>
        {recent.length ? (
          recent.map((project) => (
            <div className="row list-item" key={project.path}>
              <div>
                <h3>{project.path.split(/[\\/]/).at(-1)}</h3>
                <p className="small">
                  {project.path} ·{" "}
                  {new Date(project.opened).toLocaleDateString()}
                </p>
              </div>
              <Button
                disabled={!desktop || busy}
                onClick={() => setProjectChoice(project)}
              >
                <span
                  className={
                    "badge " + (project.engine === "unreal" ? "pro" : "free")
                  }
                >
                  {engines[project.engine]}
                </span>
              </Button>
            </div>
          ))
        ) : (
          <p>Projects you open from here will appear in this list.</p>
        )}
      </Card>
      <details className="dashboard-stats extra-editor">
        <summary>Godot 4</summary>
        {renderEditor("godot")}
      </details>
    </>
  );
}

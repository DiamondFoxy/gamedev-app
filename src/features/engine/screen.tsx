import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Button, Card, Heading, Locked, Status } from "../../components/ui";
import type { Role } from "../learning/model";
import { hasFeature } from "../pro/plans";
import {
  connectedClient,
  pluginEngines,
  useBridgeClients,
  type PluginEngine,
} from "./bridge";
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
const pluginInfo: Record<
  PluginEngine,
  { folder: string; pick: string; open: string; note?: string }
> = {
  unity: {
    folder: "Assets/GameDevLearningHelper",
    pick: "Choose your Unity project folder (the one with Assets and ProjectSettings)",
    open: "Open the project in Unity. The Game Dev Learning window opens by itself; you can also use Window → Game Dev Learning.",
  },
  unreal: {
    folder: "Plugins/GameDevLearningHelper",
    pick: "Choose your Unreal project folder (the one with the .uproject file)",
    open: "Open the project in Unreal and choose Yes when it asks to build the plugin. Then use Window → Game Dev Learning.",
    note: "Unreal builds the plugin the first time you open the project. This needs Visual Studio 2022 with the “Game development with C++” workload.",
  },
};
export const useEngines = create<{
  saved: Partial<Record<Engine, Editor>>;
  recent: Project[];
  plugins: Partial<Record<PluginEngine, string>>;
  save: (editor: Editor) => void;
  opened: (engine: Engine, path: string) => void;
  installed: (engine: PluginEngine, project: string) => void;
}>()(
  persist(
    (set) => ({
      saved: {},
      recent: [],
      plugins: {},
      installed: (engine, project) =>
        set(({ plugins }) => ({ plugins: { ...plugins, [engine]: project } })),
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
  const { saved, recent, plugins, save, opened, installed } = useEngines();
  const [confirm, setConfirm] = useState<PluginEngine | null>(null);
  const clients = useBridgeClients((state) => state.clients);
  const desktop = platform === "desktop";
  const pro = hasFeature(role, "starterProjects");
  const pluginAllowed = hasFeature(role, "enginePlugin");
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
              title:
                engine === "godot"
                  ? "Choose the project to install the helper in"
                  : pluginInfo[engine].pick,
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
        if (engine === "godot") {
          setMessage(
            "Helper installed. Enable it in Project Settings → Plugins.",
          );
          return;
        }
        installed(engine, project);
        setConfirm(null);
        setMessage("Plugin installed. " + pluginInfo[engine].open);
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
            <Button
              disabled={busy}
              onClick={() => void download(engine, "starter")}
            >
              Download Starter
            </Button>
          ) : (
            <Link className="button" to="/pro">
              <Locked>Download Starter (Creator Tier)</Locked>
            </Link>
          )}
          {engine === "godot" &&
            (pluginAllowed ? (
              <Button
                disabled={busy}
                onClick={() => void download(engine, "helper")}
              >
                Install Helper Plugin
              </Button>
            ) : (
              <Link className="button" to="/pro">
                <Locked>Install Helper Plugin</Locked>
              </Link>
            ))}
        </div>
      </Card>
    );
  }
  function renderPlugin(engine: PluginEngine) {
    const client = connectedClient(clients, engine);
    const project = plugins[engine];
    const info = pluginInfo[engine];
    return (
      <Card key={engine} className="stack plugin-card">
        <div className="row">
          <h3>{engines[engine]} plugin</h3>
          <span
            className={"badge " + (client ? "free" : project ? "" : "danger")}
          >
            {client
              ? "Connected"
              : project
                ? "Installed · waiting"
                : "Not installed"}
          </span>
        </div>
        <p className="small">
          Shows your level, gems, progress and the current task’s steps inside{" "}
          {engine === "unity" ? "Unity" : "Unreal Engine 5"}. Tick a step there
          and it ticks here too.
        </p>
        {client && (
          <p className="small">
            Connected to <strong>{client.project || "a project"}</strong>
          </p>
        )}
        {!client && project && (
          <p className="small muted">
            Installed in {project}. {info.open}
          </p>
        )}
        {confirm === engine ? (
          <div
            className="stack plugin-confirm"
            role="group"
            aria-label={"Install the " + engines[engine] + " plugin"}
          >
            <strong>Install the {engines[engine]} plugin?</strong>
            <ul className="small">
              <li>
                Adds the folder <code>{info.folder}</code> to the project you
                choose. Nothing else in the project changes.
              </li>
              <li>
                Connects only to this app on this computer. Nothing is sent to
                the internet.
              </li>
              <li>You can remove it at any time by deleting that folder.</li>
              {info.note && <li>{info.note}</li>}
            </ul>
            <div className="actions">
              <Button
                variant="primary"
                disabled={busy || !desktop}
                onClick={() => void download(engine, "helper")}
              >
                Choose project and install
              </Button>
              <Button
                disabled={busy}
                onClick={() => {
                  if (desktop) {
                    void run(async () => {
                      const response = await fetch(
                        import.meta.env.BASE_URL +
                          "engine/" +
                          engine +
                          "-helper.zip",
                      );
                      if (!response.ok)
                        throw new Error("Could not download the file.");
                      downloadBlob(
                        await response.blob(),
                        engine + "-plugin.zip",
                      );
                      setConfirm(null);
                      setMessage(
                        "Plugin downloaded. Unzip it into " +
                          info.folder.split("/")[0] +
                          " in your project.",
                      );
                    });
                  } else void download(engine, "helper");
                }}
              >
                Download ZIP instead
              </Button>
              <Button onClick={() => setConfirm(null)}>Cancel</Button>
            </div>
          </div>
        ) : pluginAllowed ? (
          <Button disabled={busy} onClick={() => setConfirm(engine)}>
            {project ? "Install in another project…" : "Install plugin…"}
          </Button>
        ) : (
          <Link className="button" to="/pro">
            <Locked>Learner Plus or Creator Tier</Locked>
          </Link>
        )}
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
      <h2>Editor plugins</h2>
      <div className="split">{pluginEngines.map(renderPlugin)}</div>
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

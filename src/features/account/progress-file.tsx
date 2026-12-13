import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button, Status } from "../../components/ui";
import { flushDeviceStorage } from "../../lib/device-storage";
import { refreshProfile } from "./provider";
import { saveExport } from "../admin/local-data";

export function ProgressFile({ owner }: { owner?: string }) {
  const [password, setPassword] = useState("");
  const [file, setFile] = useState<File>();
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!owner) return null;
  async function run(action: "export" | "restore") {
    setBusy(true);
    setFailed(false);
    setNotice("");
    try {
      await flushDeviceStorage();
      if (action === "export") {
        const backup = await invoke<string>("local_backup", {
          action,
          data: { password },
        });
        if (await saveExport("backup", backup))
          setNotice("Encrypted backup saved.");
        setPassword("");
      } else {
        if (!file || file.size > 55_000_000)
          throw Error("Choose a valid .gdqbackup file.");
        await invoke("local_backup", {
          action,
          data: { password, backup: await file.text() },
        });
        await refreshProfile();
        setNotice("Progress restored.");
      }
    } catch (error) {
      setFailed(true);
      setNotice(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <h3>Progress backup</h3>
      <label className="field">
        Account or backup password
        <input
          type="password"
          autoComplete="off"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      <label className="field">
        Backup file
        <input
          type="file"
          accept=".gdqbackup"
          onChange={(event) => setFile(event.target.files?.[0])}
        />
      </label>
      <div className="actions">
        <Button disabled={busy || !password} onClick={() => void run("export")}>
          Back up my progress
        </Button>
        <Button
          disabled={busy || !password || !file}
          onClick={() => {
            if (
              window.confirm(
                "Restore progress from this backup and replace the matching data on this device?",
              )
            )
              void run("restore");
          }}
        >
          Restore from backup
        </Button>
      </div>
      {notice && <Status error={failed}>{notice}</Status>}
    </div>
  );
}

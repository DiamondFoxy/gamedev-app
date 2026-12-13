import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";

const evidence = "MVP_Evidence/";
const readReport = (name) =>
  existsSync(evidence + name)
    ? JSON.parse(readFileSync(evidence + name, "utf8"))
    : [];
const rows = [
  ...readReport("role-audit-guest.json"),
  ...readReport("role-audit-native.json"),
];
const video = evidence + "MVP-demo-captioned.webm";
const time = existsSync(video)
  ? Math.round(
      Number(
        execFileSync(
          process.env.FFPROBE ?? "ffprobe",
          [
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=nw=1:nk=1",
            video,
          ],
          { encoding: "utf8" },
        ).trim(),
      ),
    )
  : 0;
const duration = time
  ? `${Math.floor(time / 60)}:${String(time % 60).padStart(2, "0")}`
  : "Not recorded";
const update = existsSync(evidence + "stage6-updates.md")
  ? readFileSync(evidence + "stage6-updates.md", "utf8")
  : "A version-to-version update exercise has yet to be recorded.";
const cell = (value) =>
  String(value).replaceAll("|", "&#124;").replaceAll("\n", " ");
const report = [
  "# Stage 6 MVP audit",
  "",
  "| Requirement | Status | Evidence or limits |",
  "| --- | --- | --- |",
  "| Visual scripting and scenes | Pass with limits | Three templates. Create, rename, switch and delete scenes. Objects and graphs are stored per scene. Change Scene targets a named scene. |",
  "| Asset and sound library | Pass with limits | 33 procedural visual assets and 15 synthesized sounds. Free has 10 visual assets and 5 sounds. Creator Tier offers the full library. Commercial licensing remains planned. |",
  "| Web export and pricing | Pass with limits | The exported HTML is playable. Creator Tier is 7.500 BHD monthly and 55.800 BHD yearly at default pricing. PC and mobile export are guided previews. |",
  "| Coach | Pass with limits | The offline assistant checks graph wiring. Server AI remains planned. |",
  "| Packaged platforms | Pass with limits | Native workflow 49145888937 built Windows EXE/MSI, both Debian architectures, AppImages and Android. Debian ran lesson and search checks. Android ran on the API 34 emulator. The Windows installers have no installer launch proof. |",
  "| Real consented results | Pending | Collect real sessions. Ask each tester to download their consented JSON and share it privately. In Admin → User Testing, import the files. The report requires at least five distinct tester codes. |",
  `| Demo media | ${time ? "Recorded" : "Not run"} | WebM duration from ffprobe: ${duration}. |`,
  "",
  "## Updates from GitHub",
  "",
  update.trim(),
  "",
  "## Screen checks",
  "",
  "The tables report scanned contrast and console counts and sampled controls. A dash indicates unavailable scan results.",
  "",
];
const knownScreens = [...new Set(rows.map(({ screen }) => screen))];
for (const role of ["Guest", "Free", "Creator Tier", "Admin"]) {
  report.push(
    `### ${role}`,
    "",
    "| Screen | Theme | Buttons tested | Contrast | Console | Other serious axe findings | Status |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  );
  for (const theme of ["dark", "light"]) {
    for (const screen of knownScreens) {
      const entry = rows.find(
        (row) =>
          (row.role === "Pro" ? "Creator Tier" : row.role) === role &&
          row.theme === theme &&
          row.screen === screen,
      );
      const status = !entry
        ? "Not run"
        : entry.failures?.length ||
            entry.contrast?.length ||
            entry.console?.length ||
            entry.accessibility?.length
          ? "FAIL"
          : entry.tested?.length
            ? "PASS (sampled)"
            : "PASS (scan only)";
      const buttons = entry?.tested?.join(", ") || "—";
      report.push(
        "| " +
          [
            screen,
            theme,
            buttons,
            entry?.contrast?.length ?? "—",
            entry?.console?.length ?? "—",
            entry?.accessibility?.length ?? "—",
            status,
          ]
            .map(cell)
            .join(" | ") +
          " |",
      );
    }
  }
  report.push("");
}
report.push(
  "The raw JSON lists controls skipped by the safety allowlist. Destructive actions, changes to study records, and native dialogs were excluded.",
);
const markdown = await format(report.join("\n") + "\n", { parser: "markdown" });
writeFileSync("MVP_AUDIT.md", markdown);
writeFileSync(evidence + "MVP_AUDIT.md", markdown);

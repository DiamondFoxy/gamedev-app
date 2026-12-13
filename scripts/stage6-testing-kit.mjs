import { readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { tasks, taskDirections } from "../src/features/create/study-model.ts";

const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(
      specifier === "./study-model" ? specifier + ".ts" : specifier,
      context,
    );
  },
});
const { reportDocx } = await import("../src/features/create/study-report.ts");
hooks.deregister();
const directions = tasks.map(
  (task, index) =>
    `${index + 1}. What to do: ${task}\n   Where to go: ${taskDirections[index][0]}`,
);
for (const filename of ["TESTER_SCRIPT.md", "QUESTIONNAIRE.md"]) {
  const path = "testing/" + filename;
  const current = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
  const start = current.indexOf("\n1. ");
  const end = current.indexOf("\n\n", start + 1);
  if (start < 0 || end < 0) throw Error("Missing task list in " + path);
  const text =
    current.slice(0, start + 1) +
    directions
      .map(
        (direction) =>
          direction +
          (filename === "QUESTIONNAIRE.md"
            ? "\n   Difficulty (1–5): _____"
            : ""),
      )
      .join("\n") +
    current.slice(end);
  writeFileSync(path, text);
  if (filename !== "QUESTIONNAIRE.md") continue;
  const lines = text.split(/\r?\n/);
  writeFileSync("testing/Questionnaire.docx", reportDocx(lines));
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]);
  let y = 792;
  for (const raw of lines) {
    const heading = raw.startsWith("#");
    const words = raw
      .replace(/^#+\s*/, "")
      .replaceAll("→", ">")
      .trim()
      .split(/\s+/);
    const size = heading ? 18 : 11;
    const face = heading ? bold : font;
    let line = "";
    const draw = (value) => {
      if (y < 55) {
        page = pdf.addPage([595, 842]);
        y = 792;
      }
      page.drawText(value, { x: 48, y, size, font: face });
      y -= heading ? 26 : 16;
    };
    for (const word of words) {
      const combined = [line, word].filter(Boolean).join(" ");
      if (line && face.widthOfTextAtSize(combined, size) > 499) {
        draw(line);
        line = word;
      } else line = combined;
    }
    draw(line);
  }
  writeFileSync("testing/Questionnaire.pdf", await pdf.save());
}

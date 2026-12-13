import { strToU8, zipSync } from "fflate";
import {
  feedbackFields,
  scoreSus,
  tasks,
  validStudyRecord,
  type StudyRecord,
} from "./study-model";

export function countTesters(records: StudyRecord[]) {
  return new Set(
    records
      .filter(validStudyRecord)
      .map((record) => record.tester.toLowerCase()),
  ).size;
}

export function reportLines(records: StudyRecord[]) {
  const users = [
    ...new Map(
      records
        .filter(validStudyRecord)
        .map((record) => [record.tester.toLowerCase(), record]),
    ).values(),
  ];
  if (users.length < 5)
    throw Error("Collect at least five distinct consented tester sessions.");
  const mean = (values: number[]) =>
    (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1);
  const nps = Math.round(
    (100 *
      users.reduce(
        (sum, user) => sum + (user.nps >= 9 ? 1 : user.nps <= 6 ? -1 : 0),
        0,
      )) /
      users.length,
  );
  return [
    "# MVP User Testing Report",
    "## Method",
    `${users.length} distinct consented testers attempted six guided tasks. Demo sessions were excluded. The latest recorded submission per tester code was used.`,
    "TEAM TO WRITE: Recruitment, device and session conditions, and study limitations.",
    "## Results",
    `Mean SUS: ${mean(users.map((user) => scoreSus(user.sus)))} / 100. NPS: ${nps}.`,
    ...tasks.map((task, index) => {
      const observations = users.map((user) => user.tasks[index]);
      const successes = observations.filter((item) => item.success).length;
      const bars = Math.round((10 * successes) / users.length);
      return `${index + 1}. ${task} ${"█".repeat(bars)}${"░".repeat(10 - bars)} ${successes}/${users.length} completed. Mean time ${mean(observations.map((item) => item.seconds))}s, clicks ${mean(observations.map((item) => item.clicks))}, difficulty ${mean(observations.map((item) => item.difficulty))}/5.`;
    }),
    "## Exact participant quotes",
    ...users.flatMap((user) =>
      [
        ...user.tasks.map((task, index) => [`Task ${index + 1}`, task.comment]),
        ...user.feedback.map((answer, index) => [
          feedbackFields[index],
          answer,
        ]),
      ]
        .filter(([, quote]) => quote.trim())
        .map(
          ([label, quote]) =>
            `> ${user.tester} (${label}): “${quote.replace(/[<>&]/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[character]!)}”`,
        ),
    ),
    "TEAM TO WRITE: Explain which observations recur and how the quotes support each finding.",
    "## Improvements",
    "| Priority | Finding | Change | Status |",
    "| --- | --- | --- | --- |",
    "| TEAM TO WRITE | TEAM TO WRITE | TEAM TO WRITE | Pending |",
    "Before screenshot: TEAM TO ADD",
    "After screenshot: TEAM TO ADD",
    "## Reflection",
    "TEAM TO WRITE: What changed, what remains uncertain, and what to test next.",
  ];
}

export function reportDocx(lines: string[]) {
  const escape = (text: string) =>
    text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const renderCell = (cell: string) =>
    `<w:tc><w:p><w:r><w:t>${escape(cell)}</w:t></w:r></w:p></w:tc>`;
  const rows = lines.filter(
    (line) => line.startsWith("|") && !line.includes("| ---"),
  );
  const table =
    "<w:tbl>" +
    rows
      .map(
        (row) =>
          "<w:tr>" +
          row
            .split("|")
            .slice(1, -1)
            .map((cell) => renderCell(cell.trim()))
            .join("") +
          "</w:tr>",
      )
      .join("") +
    "</w:tbl>";
  const body = lines
    .map((line) => {
      if (line === rows[0]) return table;
      if (line.startsWith("|")) return "";
      const heading = line.startsWith("#");
      const text = line
        .replace(/^#+ |^> /, "")
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&amp;", "&");
      return `<w:p><w:r>${heading ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${escape(text)}</w:t></w:r></w:p>`;
    })
    .join("");
  return zipSync({
    "[Content_Types].xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="doc" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
        body +
        "</w:body></w:document>",
    ),
  });
}

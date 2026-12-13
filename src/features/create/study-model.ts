export const tasks = [
  "Create a project from the Platformer template and press Play.",
  "Increase the player’s jump height.",
  "Add a coin and connect On Collision to Add Score.",
  "Ask the companion why your game doesn't work.",
  "Export the game to Web.",
  "Find the Creator Tier and its monthly price.",
] as const;

export const taskDirections = [
  ["Sidebar → Create → Platformer, then press Play.", "platformer"],
  [
    "Sidebar → Create → your Platformer → Node graph → Jump. Increase Jump height in Inspector.",
    "jump",
  ],
  [
    "Sidebar → Create → your Platformer → Assets → Add coin. Use From node and To node, then press Connect nodes.",
    "wire",
  ],
  [
    "Sidebar → Create → your Platformer → Offline assistant → Why doesn't my game work?",
    "diagnose",
  ],
  ["Sidebar → Create → your project → Export to Web.", "export"],
  [
    "Sidebar → Creator Tier → Monthly. Read the price on the Creator Tier card.",
    "monthly",
  ],
] as const;

export const susItems = [
  "I think that I would like to use this system frequently.",
  "I found the system unnecessarily complex.",
  "I thought the system was easy to use.",
  "I think that I would need the support of a technical person to be able to use this system.",
  "I found the various functions in this system were well integrated.",
  "I thought there was too much inconsistency in this system.",
  "I would imagine that most people would learn to use this system very quickly.",
  "I found the system very cumbersome to use.",
  "I felt very confident using the system.",
  "I needed to learn a lot of things before I could get going with this system.",
] as const;

export const feedbackFields = [
  "Liked",
  "Confusing",
  "Missing",
  "Would use",
  "Would pay 7.500 BHD/month",
] as const;
export type StudyTask = {
  seconds: number;
  clicks: number;
  success: boolean;
  difficulty: number;
  comment: string;
  usedShowMe?: boolean;
};
export type StudyRecord = {
  id: string;
  tester: string;
  experience: string;
  consent: true;
  demo: false;
  tasks: StudyTask[];
  sus: number[];
  nps: number;
  feedback: string[];
};

const storageKey = "gamedev:stage6:records";
export const studyEvent = "gamedev:stage6:action";
export function recordStudyAction(
  action:
    | "create"
    | "play"
    | "jump"
    | "coin"
    | "wire"
    | "diagnosis"
    | "export"
    | "pricing",
  project?: string,
) {
  window.dispatchEvent(
    new CustomEvent(studyEvent, { detail: { action, project } }),
  );
}
export function scoreSus(answers: number[]) {
  return (
    answers.reduce(
      (sum, answer, index) => sum + (index % 2 === 0 ? answer - 1 : 5 - answer),
      0,
    ) * 2.5
  );
}
const within = (number: number, min: number, max: number) =>
  Number.isInteger(number) && number >= min && number <= max;
export function validStudyRecord(input: unknown): input is StudyRecord {
  if (!input || typeof input !== "object") return false;
  const record = input as StudyRecord;
  return (
    record.consent === true &&
    record.demo === false &&
    typeof record.id === "string" &&
    /^[\da-f-]{36}$/i.test(record.id) &&
    typeof record.tester === "string" &&
    /^[\w-]{1,24}$/.test(record.tester) &&
    ["New to game development", "Some experience", "Experienced"].includes(
      record.experience,
    ) &&
    Array.isArray(record.tasks) &&
    record.tasks.length === tasks.length &&
    record.tasks.every(
      (task) =>
        task &&
        within(task.seconds, 0, 86400) &&
        within(task.clicks, 0, 100000) &&
        typeof task.success === "boolean" &&
        within(task.difficulty, 1, 5) &&
        (task.usedShowMe === undefined ||
          typeof task.usedShowMe === "boolean") &&
        typeof task.comment === "string" &&
        task.comment.length <= 2000,
    ) &&
    Array.isArray(record.sus) &&
    record.sus.length === susItems.length &&
    record.sus.every((answer) => within(answer, 1, 5)) &&
    within(record.nps, 0, 10) &&
    Array.isArray(record.feedback) &&
    record.feedback.length === feedbackFields.length &&
    record.feedback.every(
      (answer) => typeof answer === "string" && answer.length <= 2000,
    )
  );
}
export function loadStudyRecords(): StudyRecord[] {
  try {
    const result: unknown = JSON.parse(
      localStorage.getItem(storageKey) ?? "[]",
    );
    return Array.isArray(result) ? result.filter(validStudyRecord) : [];
  } catch {
    return [];
  }
}
export function saveStudyRecords(records: StudyRecord[]) {
  const merged = new Map(
    loadStudyRecords().map((record) => [record.id, record]),
  );
  for (const record of records)
    if (validStudyRecord(record)) merged.set(record.id, record);
  localStorage.setItem(storageKey, JSON.stringify([...merged.values()]));
  return [...merged.values()];
}
export function downloadStudyFile(
  filename: string,
  contents: BlobPart,
  mime: string,
) {
  const url = URL.createObjectURL(new Blob([contents], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

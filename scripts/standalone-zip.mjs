import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { zipSync, unzipSync } from "fflate";
import { chromium, expect } from "@playwright/test";

const { version: current } = JSON.parse(readFileSync("package.json"));
const version = process.argv[2] ?? current;
if (!/^\d+\.\d+\.\d+$/.test(version))
  throw Error("Supply a numeric release version.");
const directory = resolve("release", version);
const proof = join(directory, "proof");
const name = "Game-Dev-Learning";
const platforms = {
  ["Windows/" + name + "-Setup-x64.exe"]: `app_${version}_x64-setup.exe`,
  ["Windows/" + name + "-Portable-x64.exe"]:
    `app_${version}_x64-standalone.exe`,
  [`Linux-Debian/app_${version}_amd64.deb`]: `app_${version}_amd64.deb`,
  [`Linux-Debian/app_${version}_arm64.deb`]: `app_${version}_arm64.deb`,
  [`Linux-Other/${name}-${version}-x86_64.AppImage`]: `app_${version}.AppImage`,
  [`Android/${name}-${version}.apk`]: `app_${version}.apk`,
};
const hash = (value) => createHash("sha256").update(value).digest("hex");
const sums = new Map(
  readFileSync(join(directory, "SHA256SUMS.txt"), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [digest, filename] = line.split("  ");
      return [filename, digest];
    }),
);
const files = Object.create(null);
for (const [destination, original] of Object.entries(platforms)) {
  const bytes = readFileSync(join(directory, original));
  if (sums.get(original) !== hash(bytes))
    throw Error("Release checksum failed for " + original);
  files[destination] = bytes;
}
files["Web-Offline/index.html"] = readFileSync(
  join(directory, "web-standalone", "index.html"),
);

const guide = [
  [
    "Windows",
    [
      "Choose the Setup EXE to install the app, or the Portable EXE to run it directly. Portable runs without an installer and uses the ordinary local app data folder.",
      "Verify the ZIP checksums before opening an installer. If Windows SmartScreen shows a warning for the verified file, select More info, then Run anyway if your device policy allows it.",
      "If the app opens to a blank window, install the Microsoft Edge WebView2 Runtime, then launch again.",
    ],
    "windows.png",
  ],
  [
    "Debian and Ubuntu",
    [
      "Run uname -m to check your CPU. Use amd64 for x86_64 or arm64 for aarch64.",
      `Open a terminal in Linux-Debian and run sudo apt install ./app_${version}_amd64.deb (replace amd64 with arm64 on ARM).`,
      "Open Game Dev Learning from the applications menu. If installation reports missing dependencies, connect to the distribution package repository and rerun apt.",
    ],
    "lesson.png",
  ],
  [
    "Other Linux distributions",
    [
      `Open a terminal in Linux-Other. Run chmod +x ${name}-${version}-x86_64.AppImage and then run ./${name}-${version}-x86_64.AppImage.`,
      "This ZIP includes the x86_64 AppImage. The release page also lists an arm64 AppImage. If FUSE is unavailable, try launching with --appimage-extract-and-run.",
    ],
    "appimage.png",
  ],
  [
    "Android",
    [
      "Copy the universal APK to the device. Open it using a file manager. If prompted, use Settings, Install unknown apps, and temporarily allow installation for that file manager.",
      "Complete installation and open Game Dev Learning. Disable the file manager's installation permission afterward.",
      "Android requires matching release signatures for an in-place update. A prior debug build may need separate backup and removal before a signed build can be installed.",
    ],
    "android-api34.png",
  ],
  [
    "Offline Web",
    [
      "Double-click Web-Offline/index.html in desktop Chrome or Chromium. The guest home, lessons and starter game editor are bundled in the file.",
      "Local data belongs to the browser profile and file location. Features that require provider accounts or external services need the installed app or the online site.",
    ],
    "web-offline.png",
  ],
];
const root = "Standalone Setup";
const tmp = mkdtempSync(join(tmpdir(), "gamedev-standalone-"));
try {
  const index = join(tmp, "index.html");
  writeFileSync(index, files["Web-Offline/index.html"]);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      offline: true,
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(pathToFileURL(index).href);
    const skip = page.getByRole("button", { name: "Skip guide" });
    if (await skip.isVisible()) await skip.click();
    await expect(
      page.getByRole("heading", { name: "Welcome to Game Dev Learning" }),
    ).toBeVisible();
    const screenshot = await page.screenshot();
    files["Screenshots/web-offline.png"] = screenshot;
    await page
      .getByRole("link", { name: "Create a game", exact: true })
      .click();
    await page.getByRole("button", { name: "Platformer", exact: true }).click();
    await page.getByRole("button", { name: "Play", exact: true }).click();
    const scene = page.getByLabel("Game scene");
    await scene.focus();
    await page.keyboard.down("ArrowRight");
    await expect(scene).toHaveAttribute("data-score", /^[1-9]\d*$/);
    await page.keyboard.up("ArrowRight");
    await page.goto(pathToFileURL(index).href + "#/code-lab?track=web");
    const editor = page.getByRole("textbox", { name: "Code editor" });
    await expect(editor).toBeVisible();
    await editor.press("Control+a");
    await page.keyboard.insertText("game.player.speed = 160;");
    await page.getByRole("button", { name: "Run checks", exact: true }).click();
    await expect(
      page.frameLocator('iframe[title="Live game canvas"]').locator("canvas"),
    ).toBeVisible();
    if (errors.length)
      throw Error("Offline app logged errors: " + errors.join(" | "));
  } finally {
    await browser.close();
  }
  for (const [, , picture] of guide) {
    if (existsSync(join(proof, picture)))
      files["Screenshots/" + picture] = readFileSync(join(proof, picture));
  }
  const manual = [
    "# Game Dev Learning installation guide",
    "",
    `Release ${version}`,
    "",
  ];
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  for (const [title, instructions, picture] of guide) {
    const imageFile = "Screenshots/" + picture;
    manual.push(
      "## " + title,
      "",
      ...instructions.map((line, index) => `${index + 1}. ${line}`),
      "",
    );
    const page = pdf.addPage([595, 842]);
    page.drawText("Game Dev Learning " + version, {
      x: 48,
      y: 790,
      size: 12,
      font,
    });
    page.drawText(title, { x: 48, y: 750, size: 24, font: bold });
    let y = 710;
    for (const [index, text] of instructions.entries()) {
      page.drawText(`${index + 1}. ${text}`, {
        x: 48,
        y,
        size: 12,
        font,
        maxWidth: 499,
        lineHeight: 17,
      });
      y -= 85;
    }
    if (files[imageFile]) {
      const image = await pdf.embedPng(files[imageFile]);
      const size = image.scale(Math.min(499 / image.width, 350 / image.height));
      page.drawImage(image, { x: 48, y: 85, ...size });
      manual.push(`![${title} verification screenshot](${imageFile})`, "");
    }
  }
  files["INSTALL_GUIDE.pdf"] = await pdf.save();
  files["INSTALL_GUIDE.md"] = Buffer.from(manual.join("\n"));
  files["README.txt"] = Buffer.from(
    `Game Dev Learning ${version}\n\nWindows: x64 installer or portable EXE.\nLinux-Debian: choose the package for your device architecture.\nLinux-Other: x86_64 AppImage.\nAndroid: signed universal APK.\nWeb-Offline: open index.html directly in a browser.\n\nSee INSTALL_GUIDE.pdf or INSTALL_GUIDE.md. Public builds open in guest mode or allow you to create an account. Seeded test accounts are disabled. Use the demo mode for testing.\n\nDownloads and updates: https://github.com/DiamondFoxy/gamedev-releases/releases\n`,
  );
  files["SHA256SUMS.txt"] = Buffer.from(
    Object.keys(files)
      .sort()
      .map((path) => `${hash(files[path])}  ${path}`)
      .join("\n") + "\n",
  );
  const entries = Object.fromEntries(
    Object.entries(files).map(([path, contents]) => [
      root + "/" + path,
      contents,
    ]),
  );
  const archive = zipSync(entries, { level: 6 });
  const restored = unzipSync(archive);
  if (Object.keys(restored).length !== Object.keys(entries).length)
    throw Error("Standalone ZIP entry count changed.");
  for (const [path, contents] of Object.entries(entries)) {
    if (!restored[path] || hash(restored[path]) !== hash(contents))
      throw Error("Standalone ZIP verification failed for " + path);
  }
  const destination = join(directory, "Standalone Setup.zip");
  writeFileSync(destination, archive);
  mkdirSync("MVP_Evidence/builds", { recursive: true });
  copyFileSync(
    destination,
    join("MVP_Evidence", "builds", "Standalone Setup.zip"),
  );
  console.log(
    `${destination} (${archive.length} bytes, ${Object.keys(entries).length} verified entries, SHA-256 ${hash(archive)})`,
  );
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

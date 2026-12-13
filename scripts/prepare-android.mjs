import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const file = "src-tauri/gen/android/app/build.gradle.kts";
if (!existsSync(file))
  throw new Error(
    "Initialize the Android project with pnpm tauri android init first.",
  );
const original = readFileSync(file, "utf8");
const version = (process.env.LEARNING_ANDROID_SDK ?? "36").trim();
if (!/^\d{2}$/.test(version))
  throw new Error("LEARNING_ANDROID_SDK must be an Android API number.");
const updated = original
  .replace(/\bcompileSdk\s*=\s*\d+/, "compileSdk = " + version)
  .replace(/\btargetSdk\s*=\s*\d+/, "targetSdk = " + version)
  .replace(/^\s*jniLibs\.keepDebugSymbols\.add\([^\r\n]+\)[ \t]*$/gm, "");
if (
  !updated.includes("compileSdk = " + version) ||
  !updated.includes("targetSdk = " + version)
)
  throw new Error("Could not set the generated project's Android SDK.");
if (updated !== original) writeFileSync(file, updated);

const res = "src-tauri/gen/android/app/src/main/res";
const theme = "Theme.game_dev_learning";
const parent = "Theme.Material3.DayNight.NoActionBar";
const background = '<item name="android:windowBackground">#181825</item>';
const resources = (extra) =>
  '<resources><style name="' +
  theme +
  '" parent="' +
  parent +
  '">' +
  background +
  extra +
  "</style></resources>\n";
mkdirSync(res + "/values-v31", { recursive: true });
writeFileSync(res + "/values/themes.xml", resources(""));
writeFileSync(
  res + "/values-v31/themes.xml",
  resources(
    '<item name="android:windowSplashScreenBackground">#181825</item>' +
      '<item name="android:windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>',
  ),
);
const manifest = "src-tauri/gen/android/app/src/main/AndroidManifest.xml";
const manifestText = readFileSync(manifest, "utf8");
if (!manifestText.includes("android.permission.INTERNET"))
  writeFileSync(
    manifest,
    manifestText.replace(
      /(<manifest\b[^>]*>)/,
      '$1\n    <uses-permission android:name="android.permission.INTERNET" />',
    ),
  );

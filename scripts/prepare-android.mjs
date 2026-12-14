import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";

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
cpSync("src-tauri/icons/android", res, { recursive: true });
mkdirSync(res + "/drawable", { recursive: true });
writeFileSync(
  res + "/drawable/gdl_notification.xml",
  '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="#FFFFFF" android:pathData="M7,6h10c2,0 3,1 3.5,3l1.5,6c0.7,3 -2,4 -3.5,2.5L16,15H8l-2.5,2.5C4,19 1.3,18 2,15l1.5,-6C4,7 5,6 7,6z" /></vector>\n',
);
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
const permissions = [
  "android.permission.INTERNET",
  "android.permission.POST_NOTIFICATIONS",
]
  .filter((permission) => !manifestText.includes(permission))
  .map((permission) => `    <uses-permission android:name="${permission}" />`);
if (permissions.length)
  writeFileSync(
    manifest,
    manifestText.replace(
      /(<manifest\b[^>]*>)/,
      (opening) => opening + "\n" + permissions.join("\n"),
    ),
  );

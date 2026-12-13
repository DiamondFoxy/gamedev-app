import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const gradle = path.resolve("src-tauri/gen/android/app/build.gradle.kts");
const required = [
  "ANDROID_KEYSTORE_PATH",
  "ANDROID_KEYSTORE_PASSWORD",
  "ANDROID_KEY_ALIAS",
  "ANDROID_KEY_PASSWORD",
];
for (const key of required)
  if (!process.env[key])
    throw new Error("Set " + key + " before building a signed release.");
if (!existsSync(process.env.ANDROID_KEYSTORE_PATH))
  throw new Error("The specified Android keystore does not exist.");
const original = readFileSync(gradle, "utf8");
if (!original.includes("// Game Dev Learning release signing")) {
  const marker = /^([ \t]*)buildTypes\s*\{/m;
  const release = /^([ \t]*)(?:(?:getByName|named)\("release"\)|release)\s*\{/m;
  if (!marker.test(original) || !release.test(original))
    throw new Error(
      "Tauri's generated Gradle project has an unfamiliar build structure.",
    );
  const updated = original
    .replace(marker, (_match, indent) =>
      [
        indent + "// Game Dev Learning release signing",
        indent +
          'val gameDevReleaseKey = System.getenv("ANDROID_KEYSTORE_PATH")',
        indent + "signingConfigs {",
        indent +
          '    if (gameDevReleaseKey != null) create("gameDevRelease") {',
        indent + "        storeFile = file(gameDevReleaseKey)",
        indent +
          '        storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")',
        indent + '        keyAlias = System.getenv("ANDROID_KEY_ALIAS")',
        indent + '        keyPassword = System.getenv("ANDROID_KEY_PASSWORD")',
        indent + "    }",
        indent + "}",
        "",
        indent + "buildTypes {",
      ].join("\n"),
    )
    .replace(
      release,
      (match, indent) =>
        match +
        "\n" +
        indent +
        '    signingConfig = signingConfigs.findByName("gameDevRelease")',
    );
  writeFileSync(gradle, updated);
}

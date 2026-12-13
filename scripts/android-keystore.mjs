import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
if (existsSync(".env")) process.loadEnvFile(".env");
const path = resolve(
  process.argv[2] ??
    process.env.ANDROID_KEYSTORE_PATH ??
    "keystores/game-learning-release.jks",
);
const alias =
  process.argv[3] ?? process.env.ANDROID_KEY_ALIAS ?? "game-learning";
const keytool = process.env.JAVA_HOME
  ? resolve(
      process.env.JAVA_HOME,
      "bin",
      process.platform === "win32" ? "keytool.exe" : "keytool",
    )
  : "keytool";
if (!/^[a-zA-Z0-9._-]{1,100}$/.test(alias) || existsSync(path)) {
  console.error(
    "Choose a valid alias and a new keystore path. Existing keystores are protected.",
  );
  process.exitCode = 1;
} else {
  mkdirSync(dirname(path), { recursive: true });
  console.log(
    "Keytool will prompt for your passwords and certificate details.",
  );
  const result = spawnSync(
    keytool,
    [
      "-genkeypair",
      "-storetype",
      "JKS",
      "-keystore",
      path,
      "-alias",
      alias,
      "-keyalg",
      "RSA",
      "-keysize",
      "2048",
      "-validity",
      "10000",
    ],
    { stdio: "inherit" },
  );
  process.exitCode = result.status ?? 1;
  if (result.error) console.error(result.error.message);
  if (result.status === 0)
    console.log(
      "Keystore saved to " +
        path +
        ". Set its path, alias and passwords in your private .env.",
    );
}

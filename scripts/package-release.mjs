import {
  copyFileSync,
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  statSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { basename, join, resolve } from "node:path";

if (existsSync(".env")) process.loadEnvFile(".env");
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const output = resolve("release", version);
const node = process.execPath;
const tauri = "node_modules/@tauri-apps/cli/tauri.js";
const bundleRoot = resolve("src-tauri/target/release/bundle");
const releases = [
  "deb",
  "appimage",
  "windows",
  "apk-debug",
  "apk",
  "docker",
  "all",
];
const command = process.argv[2];
function run(executable, args) {
  const result = spawnSync(executable, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(
      basename(executable) +
        " exited with code " +
        (result.status ?? "unknown"),
    );
}
function copy(file, name) {
  mkdirSync(output, { recursive: true });
  const target = join(output, name ?? basename(file));
  copyFileSync(file, target);
  console.log(target);
}
function copyWithSignature(source, name) {
  copy(source, name);
  if (existsSync(source + ".sig")) copy(source + ".sig", name + ".sig");
}
function outputFile(pattern, root = bundleRoot) {
  const entries = globSync(pattern, { cwd: root })
    .map((file) => join(root, file))
    .filter((file) => statSync(file).isFile());
  const match = entries.sort(
    (a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs,
  )[0];
  if (!match)
    throw new Error(
      "Build finished but no file matched " + pattern + " in " + root,
    );
  return match;
}
function android(debug) {
  if (!debug) {
    for (const key of [
      "ANDROID_KEYSTORE_PATH",
      "ANDROID_KEY_ALIAS",
      "ANDROID_KEYSTORE_PASSWORD",
      "ANDROID_KEY_PASSWORD",
    ])
      if (!process.env[key])
        throw new Error(
          "Set " +
            key +
            " in .env to sign the APK. For a debug-signed APK use pnpm build:apk:debug.",
        );
    process.env.ANDROID_KEYSTORE_PATH = resolve(
      process.env.ANDROID_KEYSTORE_PATH,
    );
  }
  if (!existsSync("src-tauri/gen/android/app/build.gradle.kts"))
    run(node, [tauri, "android", "init", "--skip-targets-install", "--ci"]);
  run(node, ["scripts/prepare-android.mjs"]);
  if (!debug) run(node, ["scripts/configure-android-signing.mjs"]);
  if (debug) process.env.CARGO_PROFILE_DEV_STRIP ??= "debuginfo";
  const targets = (
    process.env.LEARNING_ANDROID_TARGET ??
    (debug ? "aarch64" : "aarch64 armv7 i686 x86_64")
  )
    .split(/\s+/)
    .filter(Boolean);
  const buildApk = (split = false) =>
    run(node, [
      tauri,
      "android",
      "build",
      "--apk",
      "--target",
      ...targets,
      ...(debug ? ["--debug"] : []),
      ...(split ? ["--split-per-abi"] : []),
    ]);
  const root = process.env.LEARNING_LOCAL_GRADLE_BUILD
    ? resolve(process.env.LEARNING_LOCAL_GRADLE_BUILD, "app", "outputs", "apk")
    : resolve("src-tauri/gen/android/app/build/outputs/apk");
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
  const verify = (built) => {
    if (sdk) {
      const verifier = resolve(
        sdk,
        "build-tools",
        "36.0.0",
        "lib",
        "apksigner.jar",
      );
      const java = process.env.JAVA_HOME
        ? resolve(
            process.env.JAVA_HOME,
            "bin",
            process.platform === "win32" ? "java.exe" : "java",
          )
        : "java";
      if (existsSync(verifier)) run(java, ["-jar", verifier, "verify", built]);
    }
  };
  const flavor = debug ? "debug" : "release";
  const abis = {
    aarch64: "arm64-v8a",
    armv7: "armeabi-v7a",
    i686: "x86",
    x86_64: "x86_64",
  };
  const flavors = {
    aarch64: "arm64",
    armv7: "arm",
    i686: "x86",
    x86_64: "x86_64",
  };
  if (!debug && targets.length > 1) {
    buildApk(true);
    for (const target of targets) {
      const abi = abis[target];
      const built = outputFile(
        "**/app-" + flavors[target] + "-" + flavor + ".apk",
        root,
      );
      verify(built);
      copy(built, "app_" + version + "_" + abi + ".apk");
    }
  }
  buildApk();
  const built = outputFile("**/app-universal-" + flavor + ".apk", root);
  verify(built);
  copy(built, "app_" + version + (debug ? "-debug" : "") + ".apk");
}
function build(goal) {
  if (goal === "apk" || goal === "apk-debug") {
    android(goal === "apk-debug");
    return;
  }
  if (goal === "docker") {
    const docker = spawnSync("docker", ["info", "--format", "{{.OSType}}"], {
      encoding: "utf8",
      timeout: 12000,
    });
    if (docker.status !== 0 || docker.stdout?.trim() !== "linux")
      throw new Error(
        "Docker's Linux engine is unavailable. Start Docker Desktop or use a Linux build host.",
      );
    mkdirSync(output, { recursive: true });
    run("docker", [
      "build",
      "--file",
      "Dockerfile.debian",
      "--build-arg",
      "LINUX_BUNDLES=" +
        (process.argv[3] ?? (command === "all" ? "deb,appimage" : "deb")),
      "--output",
      "type=local,dest=" + output,
      ".",
    ]);
    for (const file of globSync("*.{deb,AppImage}", { cwd: output }))
      console.log(join(output, file));
    return;
  }
  if (goal === "all") {
    const choices =
      process.platform === "win32"
        ? ["windows", "docker", "apk"]
        : ["deb", "appimage", "apk"];
    const failed = [];
    for (const item of choices)
      try {
        build(item);
      } catch (error) {
        failed.push(item);
        console.error(error.message);
      }
    if (failed.length)
      throw new Error("Builds that still need attention: " + failed.join(", "));
    return;
  }
  if ((goal === "deb" || goal === "appimage") && process.platform !== "linux")
    throw new Error(
      "Run this package build on Linux, or use pnpm build:deb:docker with Docker running.",
    );
  if (goal === "windows" && process.platform !== "win32")
    throw new Error("Build Windows installers on Windows.");
  const bundles = goal === "windows" ? "nsis,msi" : goal;
  run(node, ["scripts/build-desktop.mjs", "--bundles", bundles]);
  if (goal === "windows") {
    copyWithSignature(
      outputFile("nsis/*" + version + "*.exe"),
      "app_" + version + "_x64-setup.exe",
    );
    copyWithSignature(
      outputFile("msi/*" + version + "*.msi"),
      "app_" + version + "_x64.msi",
    );
    copy(
      resolve("src-tauri/target/release/game-dev-learning.exe"),
      "app_" + version + "_x64-standalone.exe",
    );
  } else if (goal === "deb") {
    const arch = process.arch === "arm64" ? "arm64" : "amd64";
    copyWithSignature(
      outputFile("deb/*" + version + "*_" + arch + ".deb"),
      "app_" + version + "_" + arch + ".deb",
    );
  } else
    copyWithSignature(
      outputFile("appimage/*" + version + "*.AppImage"),
      "app_" + version + ".AppImage",
    );
}
try {
  if (!releases.includes(command))
    throw new Error("Choose a valid release build.");
  build(command);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

import { execFile, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { promisify } from "node:util";

const gh =
  process.platform === "win32" && process.env.LOCALAPPDATA
    ? join(process.env.LOCALAPPDATA, "Microsoft", "WinGet", "Links", "gh.exe")
    : "gh";
const run = promisify(execFile);
const { stdout } = await run(gh, ["api", "user", "--jq", ".login"]);
const owner = stdout.trim();
if (!/^[a-z\d-]+$/i.test(owner)) throw Error("Invalid GitHub account.");

const pages = process.argv.includes("--pages");
const port = pages ? 8800 : 8799;
const origin = "http://127.0.0.1:" + port;
const state = randomBytes(32).toString("hex");
const credentialsFile = pages ? ".env.github-pages-app" : ".env.github-app";
const appName = pages ? "GameDev Pages Publisher" : "GameDev Relay";
const repositories = pages
  ? "gamedev-content"
  : "gamedev-data and gamedev-support";
const manifest = {
  name: owner + " " + appName,
  url: "https://github.com/" + owner + "/gamedev-app",
  redirect_url: origin + "/callback",
  public: false,
  hook_attributes: { active: false },
  default_permissions: pages
    ? { contents: "write" }
    : { contents: "write", issues: "write" },
  default_events: [],
};
const manifestField = JSON.stringify(manifest)
  .replaceAll("&", "&amp;")
  .replaceAll('"', "&quot;")
  .replaceAll("<", "&lt;");

const server = createServer(async (request, response) => {
  const send = (status, body, type = "text/plain") => {
    response.writeHead(status, {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "no-store",
    });
    response.end(body);
  };
  const url = new URL(request.url, origin);
  if (request.method !== "GET") return send(405, "GET required.");
  if (url.pathname === "/") {
    return send(
      200,
      `<!doctype html><title>${appName} setup</title>
      <h1>Create the ${appName} GitHub App</h1>
      <p>Signed-in GitHub CLI account: ${owner}. Use the same account in the browser.</p>
      <form method="post" action="https://github.com/settings/apps/new?state=${state}">
      <input type="hidden" name="manifest" value="${manifestField}">
      <button>Create GitHub App</button></form>`,
      "text/html",
    );
  }
  const code = url.searchParams.get("code");
  if (
    url.pathname !== "/callback" ||
    url.searchParams.get("state") !== state ||
    !/^[\w-]+$/.test(code ?? "")
  ) {
    return send(
      400,
      "Invalid registration callback. Restart the setup command.",
    );
  }
  try {
    const result = await run(gh, [
      "api",
      "--method",
      "POST",
      "app-manifests/" + code + "/conversions",
    ]);
    const app = JSON.parse(result.stdout);
    if (
      !Number.isSafeInteger(app.id) ||
      !app.pem ||
      !/^[a-z\d-]+$/i.test(app.slug) ||
      app.owner?.login?.toLowerCase() !== owner.toLowerCase()
    ) {
      return send(
        400,
        "GitHub returned an unexpected registration. Check the account used in the browser.",
      );
    }
    await writeFile(
      credentialsFile,
      "GITHUB_APP_ID=" +
        app.id +
        "\nGITHUB_APP_PRIVATE_KEY_BASE64=" +
        Buffer.from(app.pem).toString("base64") +
        "\n",
      { flag: "wx", mode: 0o600 },
    );
    if (pages) {
      const repository = owner + "/gamedev-app";
      await run(gh, [
        "variable",
        "set",
        "MVP_PUBLISH_APP_ID",
        "--repo",
        repository,
        "--body",
        String(app.id),
      ]);
      await new Promise((resolve, reject) => {
        const child = spawn(
          gh,
          [
            "secret",
            "set",
            "MVP_PUBLISH_APP_PRIVATE_KEY",
            "--repo",
            repository,
          ],
          {
            stdio: ["pipe", "ignore", "ignore"],
          },
        );
        child.once("error", reject);
        child.stdin.once("error", reject);
        child.once("exit", (code) =>
          code === 0
            ? resolve()
            : reject(Error("Could not store the publisher key.")),
        );
        child.stdin.end(app.pem);
      });
    }
    send(
      200,
      `<!doctype html><title>Install ${appName}</title><h1>GitHub App credentials saved</h1>
      <p>Install on only ${repositories}.</p>
      <a href="https://github.com/apps/${app.slug}/installations/new">Select repositories and install</a>`,
      "text/html",
    );
    server.close();
  } catch {
    send(
      500,
      "Could not complete registration. Check the GitHub App settings and the local credentials file.",
    );
  }
});

server.listen(port, "127.0.0.1", () => console.log(origin));

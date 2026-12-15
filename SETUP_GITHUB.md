# GitHub content export

The installed app still uses local accounts and SQLite. This checkout can export bundled public content for review. A GitHub relay, private account migration, device authorization and remote editing are pending.

## Sign in to GitHub CLI on Windows

This Windows session has GitHub CLI installed but has no signed-in account. Complete the browser authorization started by this PowerShell command:

```powershell
& "$env:LOCALAPPDATA\Microsoft\WinGet\Links\gh.exe" auth login --hostname github.com --web --git-protocol https
```

## Prepare the public content repository

1. In GitHub, open **New repository**. Select the project owner, enter a name such as `game-dev-content`, select **Public**, then create it.
2. In the app checkout, run `pnpm export:github-content`. The output goes to `github-content-export/`. Pass an explicit destination after the script name if needed.
3. Check the exported content before uploading it. Copy its `content/` folder to the public repository. Keep learner records and private configuration out of this repository.
4. Commit the content. The exported manifest records SHA-256 hashes of the exported JSON files.

## Prepare the private repositories and app

1. Create the data repository under the project owner and select **Private**. Use a separate private issue repository if intended for tester reports.
2. In the owner's settings, open **Developer settings → GitHub Apps → New GitHub App**. Label the app for the project. Leave webhooks inactive until a receiver is ready.
3. Grant repository Contents read/write and Issues read/write, then install the app on the selected repositories only. Leave the public content repository out of the installation if editors will use separate delegated credentials.
4. Provision a Worker and set its credentials through Worker secrets after the relay is implemented. Keep the app ID, installation ID and private key in server-side configuration. The current client has no relay URL setting.

The web build runs a credential-pattern check via `pnpm check:bundle-secrets`. This check detects common GitHub token and private key formats in the output. Keep keys outside the repository. The export reads bundled content only. It excludes SQLite accounts, password hashes, progress, and configuration secrets.

## Local relay test

Run `pnpm relay:test` for the in-memory Worker handler tests. Run `pnpm relay:dev` to serve the same handler over HTTP on 127.0.0.1:8787. The service restarts with empty data and is for fixture accounts only. `pnpm relay:wrangler` starts the Cloudflare local runtime. It stages the Worker outside OneDrive and loads Argon2 and Blake2b as compiled WASM imports. Use `pnpm relay:wrangler --port 8795` if 8787 is busy. The app still uses its existing local authentication and progress store.

Do not deploy the mock as the production relay. The production implementation still needs GitHub App installation authentication, durable storage and rate limiting, issue integration and the app's relay client. There is no private SQLite-to-GitHub migration command. Continue using the public-only export for bundled content.

## Linux and tagged releases

### Desktop updates from GitHub Releases

The public update feed is `https://github.com/DiamondFoxy/gamesprout-releases/releases/latest/download/latest.json`. GitHub Actions builds signed Windows and AppImage updates and a signed Android release when Android keys are configured. The release job uploads the installers, signatures, update manifest, and SHA-256 checksums as an Actions artifact. Set `RELEASE_REPO_TOKEN` with Contents write permission on the public release repository for automatic publication.

Install the first updater-enabled installer from GitHub Releases once, then use **Settings → General → Check for updates** after a higher version is published. A build made without the updater configuration cannot bootstrap itself. Debian and Android users can download a platform package from the release page. Keep the same desktop signing key for subsequent releases.

Run `pnpm build:linux:auto` to try Docker in Linux-container mode, then Debian or Ubuntu under WSL on Windows. To choose the WSL path directly, install a Debian or Ubuntu distro and Node.js 24 inside it and run `pnpm build:deb:wsl`. The WSL script installs the apt build dependencies, installs Rust and pnpm when missing, and copies any successfully built packages to the Windows release folder.

To use CI, push the project to your GitHub repository and push a tag matching the version in package.json. For Android signing, set the repository secrets ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, and ANDROID_KEY_PASSWORD. For signed Windows and AppImage updater artifacts, set the repo variables TAURI_UPDATER_PUBLIC_KEY and TAURI_UPDATER_ENDPOINT and the repo secret TAURI_SIGNING_PRIVATE_KEY. Set TAURI_SIGNING_PRIVATE_KEY_PASSWORD if the signing key is password protected. The updater endpoint must be HTTPS. Signed artifacts are required for the release script to produce latest.json. Inspect the workflow run before distributing packages.

## Register the relay GitHub App

Run `node scripts/setup-github-app.mjs`, then open http://127.0.0.1:8799 and select **Create GitHub App**. Use the GitHub CLI account shown on the page. After GitHub returns to the local callback, open the installation link and select only **gamedev-data** and **gamedev-support**. GitHub App permissions apply to the installation. The relay still needs to use separate repository-scoped installation tokens for data and support.

The callback creates the gitignored `.env.github-app` file with the app ID and the Base64-encoded private key. Treat the Base64 value as a private key. The mock relay does not read this file.

## Public MVP hosting

Run `node scripts/setup-github-app.mjs --pages` and open http://127.0.0.1:8800. Create the private publisher GitHub App and install it on **gamedev-content** only. It requests **Contents: Read and write** with webhooks disabled. The callback sets the source repository’s `MVP_PUBLISH_APP_ID` variable and `MVP_PUBLISH_APP_PRIVATE_KEY` secret and saves a local backup in the ignored `.env.github-pages-app` file.

Run **Publish public MVP through GitHub App** from the Actions tab in `gamesprout`. It pushes the built site to the public content repository’s `gh-pages` branch. After the first push, open **gamedev-content → Settings → Pages**, choose **Deploy from a branch**, select `gh-pages` and `/` (root), and save. Verify the deployed site before sharing it with testers.

For the separate admin device authorization app, open **Settings → Developer settings → OAuth Apps → New OAuth App**. Set the application name to **GameSprout Admin**, homepage to `https://github.com/DiamondFoxy/gamesprout`, callback to `http://127.0.0.1:8799/oauth`, and enable **Device Flow**. The app client for this flow is still pending.

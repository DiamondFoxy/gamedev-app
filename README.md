# Game Dev Learning · Offline edition

The installed app stores accounts, progress, preferences, Code Lab snippets, and published admin edits on the device. You can open it without a Supabase project or internet connection. The web build supports the guest learning experience using IndexedDB.

## Windows downloads

Download the [Windows x64 setup EXE](https://github.com/DiamondFoxy/gamedev-app/releases/download/v0.8.0/app_0.8.0_x64-setup.exe) or the [Windows x64 MSI installer](https://github.com/DiamondFoxy/gamedev-app/releases/download/v0.8.0/app_0.8.0_x64.msi) from the [v0.8.0 release](https://github.com/DiamondFoxy/gamedev-app/releases/tag/v0.8.0). Install only one of the two packages. For later versions, open the [latest release](https://github.com/DiamondFoxy/gamedev-app/releases/latest) or use **Settings → General → Check for updates** from an updater-enabled installation.

## Linux and Android installation

The current Linux packages are on the [latest GitHub release](https://github.com/DiamondFoxy/gamedev-app/releases/latest). Replace the example filenames below with the package you downloaded. Signed Android packages appear there when Android release signing is configured.

### Debian and Linux

1. Open a terminal in the folder containing the download.
2. Run `sudo apt install ./app_0.5.0_amd64.deb`. On an ARM64 installation use `app_0.5.0_arm64.deb`.
3. Open **Game Dev Learning** from the applications menu or run `game-dev-learning` in a terminal.
4. To uninstall the app, run `sudo apt remove game-dev-learning`. Keep the data folder if you want to use your accounts and progress again.

For an AppImage, run `chmod +x ./app_0.5.0.AppImage` and open it. If the Debian installation reports a missing WebKitGTK package, run `sudo apt update` and install `libwebkit2gtk-4.1-0 libgtk-3-0 librsvg2-2` from the distribution repositories before retrying.

### Android

1. Transfer `app_0.5.0.apk` or `app_0.5.0-debug.apk` to an arm64 Android device.
2. Open it in your file manager. If Android asks for permission, enable **Install unknown apps** for that file manager, then open the APK again and tap **Install**.
3. With Android platform tools and USB debugging, you can instead run `adb install -r ./app_0.5.0-debug.apk`.

If Android shows **App not installed**, check that the device supports arm64 and Android 7 or newer. If it reports **Package appears to be invalid**, download the APK again. A debug build and a release build normally use different signing keys. When changing keys or editions, export a progress backup before removing the installed copy.

### Help and diagnostics

Open **Help & Support → FAQ** and choose **Installing on Debian/Android** for the same instructions inside the app. Open **Settings → About** to see whether login is using your keyring or an encrypted device file. If the desktop keyring is locked, unlock it or sign in again to let the app choose its available storage method. A support ticket is saved on the current device. Opening email or a support website hands it off to the configured channel so you can send it yourself.

[Desktop installation help screenshot](design/install-help-desktop.png) · [Phone installation help screenshot](design/install-help-phone.png)

## First launch

1. Open the app, select **Sign in**, and choose **Create a local account**.
2. Write down the recovery code when it appears. It is shown once. Using it resets the password and issues a replacement code.
3. With test accounts disabled, the first account becomes the administrator. Later registrations are Free. An administrator can assign Creator Tier or Admin to another user.
4. From **Settings → Account**, use **Switch account** to sign out and choose another profile. Five failed password attempts lock that account for five minutes.

Passwords use Argon2id with a unique salt. On Windows, Linux, and macOS, **Keep me signed in** uses the system credential store. On Android, it uses an Android Keystore key to encrypt the session token. On Linux, an unavailable Secret Service falls back to a device-encrypted session file using a private key with 0600 permissions. Saved sessions expire after 30 days. On Windows or Android the app reports an error if the secure store cannot save the session. The iOS build uses session-only sign-in.

### Optional local test accounts

Public builds default to **SEED_TEST_ACCOUNTS=false**. To seed accounts on a fresh install, copy `.env.example` to `.env`, set `SEED_TEST_ACCOUNTS=true`, and enter three different passwords of at least eight characters.

| Account        | Device role  | Password variable   |
| -------------- | ------------ | ------------------- |
| admin@test.app | Admin        | SEED_ADMIN_PASSWORD |
| pro@test.app   | Creator Tier | SEED_PRO_PASSWORD   |
| free@test.app  | Free         | SEED_FREE_PASSWORD  |

The build hashes these passwords before putting the test credentials into the binary. The app seeds an empty database once and requires a password change at first sign-in. Keep seeded builds private. If the admin forgets their password, use their recovery code or ask another administrator to issue a temporary password from **Admin → Local users**. Without either recovery method, restore a device backup with usable admin credentials or start over with a new database after backing up the old data.

## Progress and backups

Desktop and Android use `learning.sqlite3`. Guest progress transfers when you register and merges when you sign into an existing account. The app restores the active profile and returns to the page that requested sign-in within the running window. An account from an earlier hosted release needs a new local login. The app has no connection to an old cloud account.

| Platform               | App data                                                                    |
| ---------------------- | --------------------------------------------------------------------------- |
| Debian and other Linux | `~/.local/share/com.gamedev.learning/` or the equivalent XDG data directory |
| Windows                | `%APPDATA%\com.gamedev.learning\`                                           |
| Android                | The app's private data directory                                            |
| Browser                | IndexedDB on the current site origin                                        |

- **Settings → Account → Back up my progress** exports an encrypted `.gdqbackup` file. Enter your current account password. For restore, sign into the destination account and enter the password that protected the backup. Restore replaces matching saved state in that destination account.
- The app takes one SQLite snapshot per day while running and keeps the latest seven in `daily-backups/`. Full database snapshots include local password hashes and account records. Keep them in private storage. The encrypted progress export is intended for sharing between your own devices.
- An administrator can import or export content packs from **Admin**. Import loads a draft. Review it in Preview and then Publish to apply it. Photos travel with the content pack.
- Admin edits and decisions apply on the current device. A local administrator assigns Creator Tier entitlement. The pricing screen still displays the configured prices. Online checkout and billing are disabled in this edition.
- Windows, Android and Linux use direct Rust SQLite commands. Admin-only changes and account scoping are checked in Rust. The frontend receives no raw SQL interface.

## Themes and admin editing

Settings → Appearance offers four Free presets, system color mode, and 90–130% text sizing. Gem shop rewards unlock matching presets. Creator Tier adds the custom palette editor, local theme files, sidebar controls, backgrounds, fonts, editor themes, and accessibility settings. The custom palette editor warns when the text contrast falls below 4.5:1 on the main surfaces.

Admins can edit inline fields, resize and replace supported photos, change navigation visibility and order, or edit a full content record in Admin. Use the Admin content sections to edit learning material, Code Lab, reward amounts, displayed prices, branding, app settings, and presets. Themes are stored under the `themes` section. Each preset uses an ID mapped to `{ "name": "...", "colors": { ... }, "free": false }` with the eleven colors from an exported theme. Set `defaultTheme` in the `app` section to the desired preset ID.

## Build

Install Node 24, pnpm 11.25.0, and current stable Rust. Then run:

```text
pnpm install --frozen-lockfile
pnpm build:web
```

On Windows with Visual Studio C++ Build Tools and WebView2, run `pnpm build:win`. Look in `src-tauri/target/release/bundle/nsis/` and `src-tauri/target/release/bundle/msi/`.

### Debian 12 amd64 and arm64

Build natively on the matching Debian 12 architecture:

```sh
sudo apt update
sudo apt install build-essential curl file pkg-config patchelf libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev libssl-dev libdbus-1-dev libxdo-dev
pnpm install --frozen-lockfile
pnpm build:deb
pnpm build:appimage
sudo apt install ./src-tauri/target/release/bundle/deb/YOUR_BUNDLE.deb
game-dev-learning
```

Open **Game Dev Learning** from the application menu. To use the AppImage, make it executable with `chmod +x` and open it. Use the arm64 artifacts on an ARM64 Linux device. Removing the package leaves your data folder in place. The tag workflow uses Debian 12 containers and has an X11 smoke test. Run the desktop checks on your target operating system, including file pickers, display controls, and keyring access under GNOME or KDE.

### Android arm64

Install JDK 17, SDK Platform 36, Build Tools 36.0.0, Platform Tools and NDK 28.1.13356709. Set `JAVA_HOME`, `ANDROID_HOME` and `NDK_HOME` and accept the SDK licenses.

```text
rustup target add aarch64-linux-android
pnpm tauri android init --skip-targets-install
pnpm build:apk:debug
adb install -r release/0.7.3/app_0.7.3-debug.apk
```

The checked APK is copied to `release/<version>/app_<version>-debug.apk`. To distribute a release-signed APK, export the four `ANDROID_KEYSTORE_*` and key variables shown in `.env.example` to the build shell and run `pnpm build:apk`. Install the four Rust Android targets with `rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android` first. The release build runs R8 and creates a universal APK and four ABI-specific APKs. The build reads signing values from the ignored `.env`. Run `pnpm android:keystore` to create a new keystore when needed. Keep the keystore private. If Android reports a signature mismatch with an installed copy, back up progress before uninstalling that copy.

### Docker or tagged builds

On Windows, start Docker Desktop in Linux-container mode and run `pnpm build:deb:docker`. The Debian 12 image exports the package into `release/<version>/`. Run `pnpm build:deb:docker -- deb,appimage` to also build the AppImage. `pnpm build:all` builds platform packages available from the current host and reports any failed builds.

Push a version tag such as `v0.7.3` to run the Debian, AppImage, Windows and signed Android jobs. Set the GitHub repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` for the signed APK. The keystore and passwords stay out of the repository.

## Admin sign-in and reference checks

On a new device, use the first-admin setup. Existing admin accounts use the Admin tab to open the dashboard, or sign in on the User tab and enter Admin mode from the account menu. Admin mode requires the account password and expires after eight inactive hours. A signed-in admin can manage users, preview content drafts, and publish changes from Admin. The **Admin** tab lets a learner upgrade an existing account with its password or create a separate administrator account if self-registration is enabled. In **Admin → App Settings**, turn off **Allow anyone to become admin** to block both routes. Set `ADMIN_SELF_REGISTRATION=false` in `.env` before building a public release to default the switch to off. A setting already saved on the device takes precedence. First-admin setup is always available when the device has no admins. **Admin → Users → Add user** creates a Free, Creator Tier, or Admin account with the password you supply. User sign-in and the complete local session use the same device storage.

Run the optional raw reference comparison with `pnpm exec playwright test --config playwright.reference.config.ts` after building the web application. See [reference and Admin verification](design/REFERENCE-ADMIN-VERIFICATION.md) for the comparison results and package limits.

## Checks

Run `pnpm lint`, `pnpm test`, `pnpm build:web`, and `pnpm e2e`. Run Rust tests with `cargo test --release --manifest-path src-tauri/Cargo.toml --lib`. The project retains the prior Supabase migrations and SQL tests for reference. Release builds and the installed account flow work independently of them.

## Search and GitHub content export

Open Search with Ctrl+K or Cmd+K, or use the search control on mobile. Step results open the selected lesson step. See [GitHub content export](SETUP_GITHUB.md) for preparing public content files.

## Testing access

New builds open Creator Tier content for everyone by default, while keeping prices and badges visible. Admin → App Settings → **Unlock Creator Tier for everyone (testing)** changes the local published app setting. Turn it off and publish the setting to restore the usual plan gates. Set `VITE_UNLOCK_PRO_TESTING=false` before building to make that the default for fresh installations. **Upgrade to Creator Tier · Demo** only grants a local demo entitlement and charges nothing.

The local Admin self-registration switch remains under Admin → App Settings. Set `ADMIN_SELF_REGISTRATION=false` before building to disable self-registration on fresh installations after initial administrator setup.

## Installer-only public repository

Download installers and checksums from [Game Dev Learning Releases](https://github.com/DiamondFoxy/gamedev-releases/releases). Builds older than 0.9.1 use the former feed and require a one-time reinstall from the new repository. Windows and AppImage updates use the Tauri signature and the configured public key. Debian and Android downloads verify the published SHA-256 checksum before offering the saved installer.

The release workflow builds signed artifacts on version tags. For automatic cross-repository publishing, set the source repository Actions secret `RELEASE_REPO_TOKEN` to a fine-grained token with Contents write permission on `gamedev-releases`. Otherwise download the `signed-public-release` workflow artifact and publish its files to that repository with the authenticated GitHub CLI. The public repository only contains releases. Keep content updates on `gamedev-content`.

Run `pnpm standalone:web` to build the double-click offline guest file. With the published assets and SHA256SUMS.txt under `release/<version>/`, run `pnpm standalone:zip`. Use `pnpm standalone:zip <version>` when assembling an older release with its corresponding web build.

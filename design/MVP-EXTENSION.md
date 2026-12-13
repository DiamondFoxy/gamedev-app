# MVP extension

This extension builds on the working Windows app. The brief was supplied as text. The referenced `mvp/index.html` was absent from the project and attachments when work began. The navy-and-purple appearance follows the supplied visual requirements and existing screen references. Studio remains selectable in Appearance. The existing catalog contains 19 paths, so the extension retains all of them.

## Build commands

Run these commands in the project root after installing Node 24, pnpm, and current stable Rust:

```text
pnpm install --frozen-lockfile
pnpm build:web
pnpm build:win
```

### Android arm64

Install Android Studio or Google’s SDK command-line tools. Install JDK 17, Android SDK Platform 36, Build Tools 36.0.0, Platform Tools, and NDK 28.1.13356709. Set `JAVA_HOME` to JDK 17, `ANDROID_HOME` to the SDK directory, and `NDK_HOME` to the `ndk/28.1.13356709` directory inside it. Use Google’s SDK Manager to review and accept the SDK package licenses.

```text
rustup target add aarch64-linux-android
pnpm tauri android init --skip-targets-install
pnpm build:apk
```

Look under `src-tauri/gen/android/app/build/outputs/apk/` for the debug-signed APK. On a connected Android phone with USB debugging enabled, use:

```text
adb install -r "path/to/app.apk"
```

For a signed release, export `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` in the build shell, then run `pnpm build:apk:release`. Keep the keystore local or in a private secret store. GitHub Actions uses `ANDROID_KEYSTORE_BASE64` for its protected keystore copy along with the three signing secrets. A debug-signed APK and a release-signed APK use different signatures. Use a device with the matching signature or uninstall the debug build before moving to the release build. Uninstalling can remove local app data.

### Debian x64

On a native Linux build host with WebKitGTK 4.1 available:

```text
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf libxdo-dev
pnpm build:deb
sudo apt install ./src-tauri/target/release/bundle/deb/FILE.deb
```

The package declares the WebKitGTK 4.1 runtime and uses the Education desktop category. Run it on the specific Ubuntu, Debian, Mint, or Pop!_OS release you plan to distribute to. The GitHub Android and Debian release workflow uploads both artifacts on a successful tag build and attaches them to the GitHub release.

## Accounts, billing, and content

- Apply the Supabase migrations and generated seed. Set the Supabase URL and publishable key before building any client. Deploy `delete-account`, `billing`, `stripe-webhook`, and `revenuecat-webhook` from the project. Put private keys only in the server environment.
- Allow the web URL and its `?mode=recovery` variant, `http://127.0.0.1:14201/auth/callback` and its recovery variant, and `gamedevlearn://auth/callback` and its recovery variant. Leave the desktop app open when following a password-reset or email verification link. Enable Google and GitHub OAuth in the Supabase dashboard with their respective client credentials, and configure email delivery for verification and recovery.
- For Android purchases, connect a Play Console app and subscription products to RevenueCat, provide the Android public SDK key, and configure server-side RevenueCat webhook secrets. Use Stripe test credentials and configured recurrent prices when verifying desktop and web checkout.
- Code Lab checks inspect source for the specified tokens. Unity, Unreal, and Godot do their actual compiling in the editor. The Web Playground evaluates the example script in a sandboxed worker and applies its game settings in a Phaser canvas.
- Native guest state uses SQLite. Account data and snippets are stored in Supabase. Signed-in offline answers use a local queue and are graded by the backend when replayed. Private media and the provider service features require network access.
- Admin can configure per-step and final knowledge questions and Code Lab exercises. The initial data contains two step checks and three final questions per lesson. The beginner Code Lab opens three exercises per Unity, Unreal, and Godot track and all Web exercises. Pro access unlocks the remaining exercises, including Unreal C++.

See the [original verification report](VERIFICATION.md) for the previous Windows release and visual references.

## 0.2.0 verification

| Phase                                    | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. React and Tauri appearance            | Captured the eight reference routes at 1440 CSS pixels and at 360 CSS pixels. Reviewed the desktop captures against the PNG references and checked the mobile home layout. All eight also passed the 3840 × 2160 overflow check. The reference pixels, demo balance, and preview role switch differ from the live layout. Existing theme preferences are retained when updating.                                                                                                                                                                                                                                          |
| 2. Login, roles, and sync                | Embedded PostgreSQL passed RLS, account-data, and existing merge tests. The Windows app rendered Home and answered a native SQLite guest-state request. Live sign-in, reset email, Google/GitHub redirects, end-to-end account sync, and account deletion still need a configured Supabase project.                                                                                                                                                                                                                                                                                                                       |
| 3. Knowledge checks                      | Tested retry scoring, final-quiz gating, duplicate award prevention, and free/pro data access. Browser tests completed a guest lesson with checks. Seed covers 68 lessons with 340 questions.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 4. Code Lab                              | 32 exercises and exercise checks seeded. Desktop and phone browser tests edited Monaco code, ran checks, rendered the Phaser canvas, and saved a guest snippet. Real editor compilation and account-backed snippets still need live verification.                                                                                                                                                                                                                                                                                                                                                                         |
| 5. Navigation                            | Browser tests passed pointer and keyboard flyouts on desktop and long-press on a 360-pixel phone viewport.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 6. Engine Connect, payments, and display | Windows and Android native code compiled. Deno checked all four edge functions. Launching installed Unity, Unreal, or Godot editors, and real Stripe and RevenueCat transactions still need matching editors and provider accounts.                                                                                                                                                                                                                                                                                                                                                                                       |
| 7. Installers and CI                     | Produced the Windows x64 EXE and MSI installers, the web build, and an arm64 Android APK with a verified debug signature. The standalone Windows executable opened and rendered on this PC. The 0.2.0 installers themselves were not run. The APK package ID is com.gamedev.learning, version is 0.2.0, and minimum Android API is 24. No Android device was connected. No release keystore was provided. Debian packaging and GitHub tag workflow are configured. WSL2 could not start with virtualization disabled and WSL1 registration also failed, so no .deb was produced or installed. GitHub Actions was not run. |
| 8. Tests and documentation               | ESLint passed, Vitest passed all 19 tests, and Playwright passed 19 tests. Seven Playwright cases were skipped, including four requiring live Supabase and three limited to their matching device or input type.                                                                                                                                                                                                                                                                                                                                                                                                          |

Use the APK for testing on an arm64 phone. The Android build requests Internet access and includes the Google Play Billing permission through the billing SDK. If Windows reports a Gradle ZIP file access error in a OneDrive project folder, build from a local folder outside managed sync with an SDK outside OneDrive.

### Release setup still needed

1. Set up Supabase using the README and .env.example. Configure email delivery and Google and GitHub OAuth, and test the recovery and device redirect URLs. Apply migration files in order and load the seed through your deployment process.
2. Set Stripe prices and webhook secrets, and configure RevenueCat with Google Play products and credentials. Set the projects and Helper Plugin assets before publishing Pro.
3. Build the signed Android release with your keystore on your own machine or in a private CI secret store. Test the APK on a phone. Run the Debian build on native Linux or push a version tag from a GitHub checkout to run the configured workflow.

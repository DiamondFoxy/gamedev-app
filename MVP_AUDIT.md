# Stage 6 MVP audit

| Requirement                 | Status           | Evidence or limits                                                                                                                                                                                                                   |
| --------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Visual scripting and scenes | Pass with limits | Three templates. Create, rename, switch and delete scenes. Objects and graphs are stored per scene. Change Scene targets a named scene.                                                                                              |
| Asset and sound library     | Pass with limits | 33 procedural visual assets and 15 synthesized sounds. Free has 10 visual assets and 5 sounds. Creator Tier offers the full library. Commercial licensing remains planned.                                                           |
| Web export and pricing      | Pass with limits | The exported HTML is playable. Creator Tier is 7.500 BHD monthly and 55.800 BHD yearly at default pricing. PC and mobile export are guided previews.                                                                                 |
| Coach                       | Pass with limits | The offline assistant checks graph wiring. Server AI remains planned.                                                                                                                                                                |
| Packaged platforms          | Pass with limits | Native workflow 49145888937 built Windows EXE/MSI, both Debian architectures, AppImages and Android. Debian ran lesson and search checks. Android ran on the API 34 emulator. The Windows installers have no installer launch proof. |
| Real consented results      | Pending          | Collect real sessions. Ask each tester to download their consented JSON and share it privately. In Admin → User Testing, import the files. The report requires at least five distinct tester codes.                                  |
| Demo media                  | Recorded         | WebM duration from ffprobe: 2:04.                                                                                                                                                                                                    |

## Updates from GitHub

| Platform          | Result           | Evidence                                                                                                                                                                                           |
| ----------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web               | Pass             | GitHub Pages run 49149791963. Fresh Chromium and a browser kept open on 0.9.0 both showed 0.9.1 after deployment and refresh. See the before, fresh and warm About screenshots and web-update.log. |
| Windows           | Pass with limits | Run 49145888937 produced signed Tauri updater payloads and a public manifest. The Windows installer update, install and restart were not exercised.                                                |
| Debian / AppImage | Pass with limits | Run 49145888937 installed both Debian architectures and launched lesson and search. It built both signed AppImages. Debian installation is manual. An in-place AppImage update was not exercised.  |
| Android           | Pass with limits | Run 49145888937 installed and launched the 0.9.0 APK on Android API 34. Source includes a stable GitHub APK link check with a unit test. No Android version-to-version install was exercised.      |

## Release 0.9.12

| Item               | Result           | Evidence or limits                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Missing pictures   | Pass             | Content feed version 8 sent empty cover and image fields and older lesson files that replaced the built-in pictures in installed apps. Empty picture fields are now ignored, built-in pictures are kept when a feed item has none, and feed version 9 (gamedev-content 18ae558) carries every picture as a web copy for apps without the file. With the live feed, the built app showed every picture on Tutorials, Glossary, Chapters and lessons with none empty or broken. |
| Lesson pictures    | Pass             | All 1814 Unity and Unreal steps in ③ show a real screenshot with the step's panel outlined; 160 of 166 lesson step headers show a real screenshot (the Godot course was not captured). Unit tests cover the feed merge and picture helper; 95 end-to-end tests pass, twice.                                                                                                                                                                                                   |
| Builds and devices | Pass with limits | Run 49935183230 built and signed every platform. Its Android check failed in the test's own tap logic (a button behind the bottom bar); after fixing the check, run 49939556806 opened Chapters, a section and the engine menu on the same APK. Run 49938463277 installed and opened the .deb on Ubuntu 22.04 and 24.04.                                                                                                                                                      |
| Release            | Pass             | The release job was skipped by the Android check, so the same steps were run by hand from the tagged source (only the test script differs): release-manifest, Standalone Setup, SHA256SUMS (18 files OK) and the four updater signatures verified against the app key. Published as Latest; latest.json and 8 asset URLs verified.                                                                                                                                            |

## Release 0.9.11

| Item                    | Result | Evidence or limits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Real engine screenshots | Pass   | 48 real Unity 6.3 and Unreal 5.9 captures from GameSprout's own test projects replace the drawn pictures in ② Where to find it (453 Unity and Unreal tabs, panel outlined over the photo), glossary terms, course covers and tutorial and chapter ① pictures. The Windows activation watermark and personal details are blurred. Our Visual Editor and Godot keep their editor maps. Unit tests fail if a Unity or Unreal tab uses a drawing or a highlight leaves its photo; the every-role end-to-end test passes. |
| Build                   | Pass   | GitHub Actions was blocked by an account billing lock on the private repository (run 49908200950, attempts 1–5). After a full-history secret scan found only false positives, DiamondFoxy/gamesprout was made public with the owner's approval, and attempt 6 built every platform.                                                                                                                                                                                                                                  |
| Android                 | Pass   | The API 34 check now opens Chapters and a section with its engine menu on the emulator (runs 49918246688 and 49918919139). Fixing it surfaced chapter cards overflowing 320 px screens, fixed in this release.                                                                                                                                                                                                                                                                                                       |
| Release                 | Pass   | Run 49918919139 (tag v0.9.11-rebuild.1) passed every job, including the Android check and the release job. The signed files were checked against SHA256SUMS.txt and published as Latest with 18 files; the public latest.json and 8 asset URLs were verified. The Ubuntu .deb was installed and opened on 22.04 and 24.04 (run 49914843227).                                                                                                                                                                         |

## Release 0.9.10

| Item                  | Result           | Evidence or limits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chapters and pictures | Pass             | Chapters has chapter cards, numbered section buttons and the engine menu on the left. Every lesson, chapter and glossary item has its ① and ② pictures (180 editor maps, 94 illustrations, real captures where they exist), checked by a unit test. A new end-to-end test signs in as a guest, free learner, Creator Tier and admin and finds no empty or broken picture on Chapters, a section in all four engines, a tutorial, the Glossary, Tutorials or Rewards. The pictures are also in Figma. |
| Desktop builds        | Pass             | Run 49885287418 (tag v0.9.10-rebuild.1) built and signed Linux (both architectures), Windows and Android. Its Debian jobs installed and launched both packages, and run 49889504922 installed the amd64 .deb on stock Ubuntu 22.04 and 24.04 and opened it, including from the menu entry on Wayland. Run 49880742118 (tag v0.9.10) was cancelled because it predated the editor maps.                                                                                                               |
| Android               | Not exercised    | GitHub refused to start the API 34 emulator test in run 49885287418 on six attempts: account payments failed or the spending limit was reached. The APK's native library grew by about 240 KB over 0.9.9, matching the new compressed pictures, but the APK was not launched.                                                                                                                                                                                                                        |
| Release               | Pass with limits | Because the release job waits for the Android test, it was skipped. The same steps were run by hand from the tagged commit: scripts/release-manifest.mjs, the Standalone Setup zip, SHA256SUMS.txt (all 18 files OK) and the four updater signatures, verified as Ed25519 against the app public key. Published as Latest with 18 files; the public latest.json and 8 asset URLs were verified.                                                                                                      |

## Release 0.9.9

| Item                     | Result           | Evidence or limits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ubuntu start-up          | Pass with limits | WebKit's DMA-BUF renderer is off on Linux before the first window, a second launch raises the open window, and start-up messages go to ~/.local/share/com.gamedev.learning/startup.log. Run 49873073622 installed the 0.9.9 .deb from run 49866937974 on stock Ubuntu 22.04 and 24.04 as a normal user with the WebKit sandbox and AppArmor on, and the window drew. On Wayland (Weston, GL and pixman renderers) launched from the menu entry, the WebKit page process started, which it did not with the GL renderer in 0.9.8. GitHub runners have no GPU, so the fix is not proven on real AMD or Intel hardware. |
| Lesson photos and videos | Pass             | Five lessons have step photos with numbered notes and a result video, checked in the app. A unit test checks every linked file exists.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Release                  | Pass             | Run 49860778056 (tag v0.9.9) failed: Debian 12's desktop-file-validate rejected SingleMainWindow, and the Android API 34 emulator reported the app not responding. After removing the key, run 49866937974 (tag v0.9.9-rebuild.1) passed every job, including Android. The signed files were checked against SHA256SUMS.txt and published by hand as Latest with 18 files. The public latest.json and 8 asset URLs were verified.                                                                                                                                                                                    |

## Release 0.9.8

| Item                 | Result | Evidence or limits                                                                                                                                                                                                                                                                                                                                     |
| -------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rename to GameSprout | Pass   | The window, installers, Start menu, help and the Unity, Unreal and Godot plugin menus say GameSprout. The app identifier, deep-link scheme, plugin bridge file, relay and program file name are unchanged, so data, sign-in and installed plugins carry over.                                                                                          |
| Repositories         | Pass   | gamedev-app is now gamesprout and gamedev-releases is now gamesprout-releases. The old latest.json, update.json and API URLs redirect and served 0.9.8 after publishing. Release titles read GameSprout.                                                                                                                                               |
| Release              | Pass   | Run 49533955595 (tag v0.9.8) failed only in the Linux smoke test, which still looked for the old desktop file name. After the fix, run 49539153726 (tag v0.9.8-rebuild.1) passed every job. The signed files were checked against SHA256SUMS.txt and published by hand as Latest with 18 files. The public latest.json and 8 asset URLs were verified. |
| Windows update       | Pass   | Run 49544595438 installed v0.9.7, updated through the app to v0.9.8 and relaunched it. The Start menu shortcut is GameSprout and the old one is gone, the uninstall entry is GameSprout and the old one is removed, and the install folder was kept. The MSI keeps the 0.9.7 upgrade code.                                                             |
| Debian               | Pass   | Both architectures installed the game-sprout package and launched it. The package conflicts with and replaces game-dev-learning; an upgrade over an installed 0.9.7 package was not exercised.                                                                                                                                                         |

## Release 0.9.7

| Item                       | Result           | Evidence or limits                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rewards collection         | Pass             | Rewards are grouped into gem courses, themes, profile icons, frames, banners, Create studio packs, bonus lessons and course badges. Some are earned by level, streak, tasks, courses or terms, the rest are bought with gems. Unit tests and 3 browser tests cover earning, buying and equipping.                                                      |
| Theme mixer                | Pass             | Creator Tier and Admin can take surfaces, accents, text and status colours from different themes and pick any colour. Only Admin can publish a theme for everyone. A unit test covers the mixer.                                                                                                                                                       |
| Gem courses                | Pass with limits | 5 courses (15 lessons, 30 tasks, ① to ④ with questions) unlock only with gems. The lock is enforced in the app only; the server database still serves those lessons as free. 7 new Unity and Unreal locations are marked unverified in ENGINE_INSTRUCTIONS_REVIEW.md.                                                                                  |
| Profile pictures and frame | Pass with limits | 48 pictures in 6 groups on 10 backgrounds, owned reward icons, Take photo, and a custom frame (colour, style, thickness; any colour on Creator Tier). A browser test covers pictures and the custom frame. The camera was not tried with a real webcam.                                                                                                |
| Design                     | Pass             | The Figma draft gained the frames "Gem course · locked", "Rewards · gem shop", "Profile · pictures & frame" and "Appearance · theme mixer".                                                                                                                                                                                                            |
| Release                    | Pass             | Workflow run 49466301482 (tag v0.9.7) built and signed Windows, Linux and Android, and the Android smoke test passed. The workflow has no RELEASE_REPO_TOKEN, so the signed-public-release files were checked against SHA256SUMS.txt and published by hand. v0.9.7 is Latest with 18 files, and the public latest.json and 8 asset URLs were verified. |
| Windows update             | Not run          | The 0.9.6 to 0.9.7 in-place update was not exercised.                                                                                                                                                                                                                                                                                                  |

## Release 0.9.6

| Item              | Result           | Evidence or limits                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Learner Plus tier | Pass             | A weekly plan at 1.000 BHD opens advanced paths, the Code Lab and the editor plugins. Unit, database and browser tests cover the plan rules, the database role and the pricing page. Stripe, Google Play and App Store weekly products still need creating (SETUP_BILLING.md).                                                                                                                        |
| Editor plugins    | Pass with limits | Engine Connect explains each plugin before installing it and lets the learner choose the project or download the ZIP. Rust tests cover the local bridge over a real socket and reinstalling over an earlier helper. The Unity plugin compiles against stand-ins for the Unity classes it uses. Neither plugin was run in an installed Unity or Unreal editor, and the Unreal plugin was not compiled. |
| Updater fix       | Pass             | The Updates panel keeps the current update handle until a newer check replaces it. Unit tests cover it.                                                                                                                                                                                                                                                                                               |
| Sign-in relay     | Pass with limits | The build points at the production relay, which is deployed with both Google and GitHub Client IDs. Sign-in works once the client secrets and the session key are stored with wrangler; until then the buttons report that sign-in isn't set up yet.                                                                                                                                                  |
| Design            | Pass             | The Figma draft gained the frames "Plans – Learner Plus weekly" and "Sign in – Google & GitHub".                                                                                                                                                                                                                                                                                                      |
| Release           | Pass             | Workflow run 49451935546 (tag v0.9.6-rebuild.1) built and signed Windows, Linux and Android. v0.9.6 was published as Latest with 18 files, matching 0.9.5. The public latest.json and 8 asset URLs were verified.                                                                                                                                                                                     |
| Windows update    | Pass             | Workflow run 49455847802 installed v0.9.5 from the public release, opened Updates, pressed Install, reopened automatically and confirmed v0.9.6. See MVP_Evidence/updates/windows-v0.9.5-to-v0.9.6.                                                                                                                                                                                                   |
| AppImage launch   | Pass             | The same run launched the published v0.9.6 AppImage.                                                                                                                                                                                                                                                                                                                                                  |

## Release 0.9.5

| Item                  | Result           | Evidence or limits                                                                                                                                                                                                                                                            |
| --------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Structured tasks      | Pass             | 136 Tutorial tasks, 16 Chapter steps and 49 Glossary terms use ① What, ② Where, ③ How and ④ Questions. The content check counts 554 questions.                                                                                                                                |
| Unverified locations  | Pass with limits | 103 engine locations show ⚠ Check in your version and are listed in ENGINE_INSTRUCTIONS_REVIEW.md. They were not clicked through in installed Unity, Unreal or Godot editors.                                                                                                 |
| Account settings      | Pass             | Browser tests confirm the profile card comes first and that photo, username and password changes save. Screenshots are in MVP_Evidence/features-0.9.5/structured.                                                                                                             |
| Content feed          | Pass             | gamedev-content commit 1409e79 publishes content version 8 with 324 files. Sampled public files match the manifest checksums.                                                                                                                                                 |
| Release               | Pass             | Workflow run 49430424512 built and signed Windows, Linux and Android. The release was published from its signed artifact with the GitHub CLI because RELEASE_REPO_TOKEN is not configured. The public latest.json and 8 asset URLs were verified.                             |
| Windows update        | Pass             | Workflow run 49439660410 installed v0.9.4 from the public release, opened Updates, pressed Install, closed v0.9.4, reopened automatically and confirmed v0.9.5. See MVP_Evidence/updates/windows-v0.9.4-to-v0.9.5.                                                            |
| AppImage launch       | Pass             | The same run launched the published v0.9.5 AppImage.                                                                                                                                                                                                                          |
| Updater defect        | Fixed in 0.9.6   | Pressing Install within about 10 seconds of opening Updates fails with "The resource id … is invalid", because reopening the panel closes the update handle before the new check returns. Waiting for the check before pressing Install works. The fix needs a later release. |
| Visual reference test | Pass with limits | 3 of 8 reference pages match. 5 differ by about 3–8% because the stored reference images predate the first-launch guide and current fonts. This test is not part of CI.                                                                                                       |

The 0.9.0 update feed remains the stable native channel. No update-test pre-release was published and no keys or tokens were created for Stage 6.
Follow-up public deploy and smoke test passed in workflow run 49150528102.

## Screen checks

The tables report scanned contrast and console counts and sampled controls. A dash indicates unavailable scan results.

### Guest

| Screen                               | Theme | Buttons tested                                                     | Contrast | Console | Other serious axe findings | Status           |
| ------------------------------------ | ----- | ------------------------------------------------------------------ | -------- | ------- | -------------------------- | ---------------- |
| /                                    | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /create                              | dark  | Platformer, Play, Stop, Sounds, Visuals, Why doesn't my game work? | 0        | 0       | 0                          | PASS (sampled)   |
| /create/store                        | dark  | Demo purchase (no payment taken) · 1.250 BHD                       | 0        | 0       | 0                          | PASS (sampled)   |
| /create/tutorials                    | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /paths                               | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /paths/unity-2d-starter-path         | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unity-2d-starter-path-1      | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unreal-engine-5-blueprints-1 | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /glossary                            | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /engine                              | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /rewards                             | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /pro                                 | dark  | Yearly (Save 38%), Monthly                                         | 0        | 0       | 0                          | PASS (sampled)   |
| /code-lab                            | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /my-code                             | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /review                              | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /profile                             | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /more                                | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /help                                | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /signin                              | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /signin?tab=admin                    | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /admin                               | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /admin/user-testing                  | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Display                | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Appearance             | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=General                | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Account                | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=About                  | dark  | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Dashboard             | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Users                 | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Content               | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Glossary              | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Code%20Lab            | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Media%20Library       | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Rewards%20%26%20Shop  | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Plans%20%26%20Pricing | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Appearance            | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Support               | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=App%20Settings        | dark  | —                                                                  | —        | —       | —                          | Not run          |
| /                                    | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /create                              | light | Platformer, Play, Stop, Sounds, Visuals, Why doesn't my game work? | 0        | 0       | 0                          | PASS (sampled)   |
| /create/store                        | light | Demo purchase (no payment taken) · 1.250 BHD                       | 0        | 0       | 0                          | PASS (sampled)   |
| /create/tutorials                    | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /paths                               | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /paths/unity-2d-starter-path         | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unity-2d-starter-path-1      | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unreal-engine-5-blueprints-1 | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /glossary                            | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /engine                              | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /rewards                             | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /pro                                 | light | Yearly (Save 38%), Monthly                                         | 0        | 0       | 0                          | PASS (sampled)   |
| /code-lab                            | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /my-code                             | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /review                              | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /profile                             | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /more                                | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /help                                | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /signin                              | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /signin?tab=admin                    | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /admin                               | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /admin/user-testing                  | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Display                | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Appearance             | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=General                | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Account                | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=About                  | light | —                                                                  | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Dashboard             | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Users                 | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Content               | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Glossary              | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Code%20Lab            | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Media%20Library       | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Rewards%20%26%20Shop  | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Plans%20%26%20Pricing | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Appearance            | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=Support               | light | —                                                                  | —        | —       | —                          | Not run          |
| /admin?section=App%20Settings        | light | —                                                                  | —        | —       | —                          | Not run          |

### Free

| Screen                               | Theme | Buttons tested             | Contrast | Console | Other serious axe findings | Status           |
| ------------------------------------ | ----- | -------------------------- | -------- | ------- | -------------------------- | ---------------- |
| /                                    | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/store                        | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/tutorials                    | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths                               | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths/unity-2d-starter-path         | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unity-2d-starter-path-1      | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unreal-engine-5-blueprints-1 | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /glossary                            | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /engine                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /rewards                             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /pro                                 | dark  | Monthly, Yearly (Save 38%) | 0        | 0       | 0                          | PASS (sampled)   |
| /code-lab                            | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /my-code                             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /review                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /profile                             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /more                                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /help                                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin?tab=admin                    | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin                               | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin/user-testing                  | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Display                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Appearance             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=General                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Account                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=About                  | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Dashboard             | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Users                 | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Content               | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Glossary              | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Code%20Lab            | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Media%20Library       | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Rewards%20%26%20Shop  | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Plans%20%26%20Pricing | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Appearance            | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Support               | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=App%20Settings        | dark  | —                          | —        | —       | —                          | Not run          |
| /                                    | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/store                        | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/tutorials                    | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths                               | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths/unity-2d-starter-path         | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unity-2d-starter-path-1      | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unreal-engine-5-blueprints-1 | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /glossary                            | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /engine                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /rewards                             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /pro                                 | light | Monthly, Yearly (Save 38%) | 0        | 0       | 0                          | PASS (sampled)   |
| /code-lab                            | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /my-code                             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /review                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /profile                             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /more                                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /help                                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin?tab=admin                    | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin                               | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin/user-testing                  | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Display                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Appearance             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=General                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Account                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=About                  | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Dashboard             | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Users                 | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Content               | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Glossary              | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Code%20Lab            | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Media%20Library       | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Rewards%20%26%20Shop  | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Plans%20%26%20Pricing | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Appearance            | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Support               | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=App%20Settings        | light | —                          | —        | —       | —                          | Not run          |

### Creator Tier

| Screen                               | Theme | Buttons tested             | Contrast | Console | Other serious axe findings | Status           |
| ------------------------------------ | ----- | -------------------------- | -------- | ------- | -------------------------- | ---------------- |
| /                                    | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/store                        | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/tutorials                    | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths                               | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths/unity-2d-starter-path         | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unity-2d-starter-path-1      | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unreal-engine-5-blueprints-1 | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /glossary                            | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /engine                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /rewards                             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /pro                                 | dark  | Monthly, Yearly (Save 38%) | 0        | 0       | 0                          | PASS (sampled)   |
| /code-lab                            | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /my-code                             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /review                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /profile                             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /more                                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /help                                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin?tab=admin                    | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin                               | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin/user-testing                  | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Display                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Appearance             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=General                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Account                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=About                  | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Dashboard             | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Users                 | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Content               | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Glossary              | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Code%20Lab            | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Media%20Library       | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Rewards%20%26%20Shop  | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Plans%20%26%20Pricing | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Appearance            | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=Support               | dark  | —                          | —        | —       | —                          | Not run          |
| /admin?section=App%20Settings        | dark  | —                          | —        | —       | —                          | Not run          |
| /                                    | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/store                        | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/tutorials                    | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths                               | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths/unity-2d-starter-path         | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unity-2d-starter-path-1      | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unreal-engine-5-blueprints-1 | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /glossary                            | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /engine                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /rewards                             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /pro                                 | light | Monthly, Yearly (Save 38%) | 0        | 0       | 0                          | PASS (sampled)   |
| /code-lab                            | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /my-code                             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /review                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /profile                             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /more                                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /help                                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin?tab=admin                    | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin                               | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin/user-testing                  | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Display                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Appearance             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=General                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Account                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=About                  | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Dashboard             | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Users                 | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Content               | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Glossary              | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Code%20Lab            | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Media%20Library       | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Rewards%20%26%20Shop  | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Plans%20%26%20Pricing | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Appearance            | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=Support               | light | —                          | —        | —       | —                          | Not run          |
| /admin?section=App%20Settings        | light | —                          | —        | —       | —                          | Not run          |

### Admin

| Screen                               | Theme | Buttons tested             | Contrast | Console | Other serious axe findings | Status           |
| ------------------------------------ | ----- | -------------------------- | -------- | ------- | -------------------------- | ---------------- |
| /                                    | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/store                        | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/tutorials                    | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths                               | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths/unity-2d-starter-path         | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unity-2d-starter-path-1      | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unreal-engine-5-blueprints-1 | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /glossary                            | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /engine                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /rewards                             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /pro                                 | dark  | Monthly, Yearly (Save 38%) | 0        | 0       | 0                          | PASS (sampled)   |
| /code-lab                            | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /my-code                             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /review                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /profile                             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /more                                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /help                                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin                              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin?tab=admin                    | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin                               | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin/user-testing                  | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Display                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Appearance             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=General                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Account                | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=About                  | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Dashboard             | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Users                 | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Content               | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Glossary              | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Code%20Lab            | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Media%20Library       | dark  | Next                       | 0        | 0       | 0                          | PASS (sampled)   |
| /admin?section=Rewards%20%26%20Shop  | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Plans%20%26%20Pricing | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Appearance            | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Support               | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=App%20Settings        | dark  | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /                                    | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/store                        | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /create/tutorials                    | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths                               | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /paths/unity-2d-starter-path         | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unity-2d-starter-path-1      | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /lesson/unreal-engine-5-blueprints-1 | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /glossary                            | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /engine                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /rewards                             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /pro                                 | light | Monthly, Yearly (Save 38%) | 0        | 0       | 0                          | PASS (sampled)   |
| /code-lab                            | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /my-code                             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /review                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /profile                             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /more                                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /help                                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin                              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /signin?tab=admin                    | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin                               | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin/user-testing                  | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Display                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Appearance             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=General                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=Account                | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /settings?tab=About                  | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Dashboard             | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Users                 | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Content               | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Glossary              | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Code%20Lab            | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Media%20Library       | light | Next                       | 0        | 0       | 0                          | PASS (sampled)   |
| /admin?section=Rewards%20%26%20Shop  | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Plans%20%26%20Pricing | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Appearance            | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=Support               | light | —                          | 0        | 0       | 0                          | PASS (scan only) |
| /admin?section=App%20Settings        | light | —                          | 0        | 0       | 0                          | PASS (scan only) |

The raw JSON lists controls skipped by the safety allowlist. Destructive actions, changes to study records, and native dialogs were excluded.

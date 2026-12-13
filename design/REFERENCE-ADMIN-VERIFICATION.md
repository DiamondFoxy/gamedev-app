# Version 0.7.0 reference and Admin verification

## Account access

The installed app opens a User or Admin sign-in modal. An existing admin who signs in on the User tab has Free user privileges and can enter Admin mode only by re-entering their password. The Admin tab rejects Free and Pro accounts before changing the session. On a device without an administrator, first launch offers explicit first-admin setup. Seeded test accounts are still supported by the existing build configuration.

Rust enforces Admin mode for user management, content and support operations. Argon2id, five-minute lockout after five failed attempts, and 30-day remembered sessions remain in place. Admin mode expires after eight hours of inactivity and can be reopened with the account password. The last available admin is protected against deletion, demotion and manual lock. Admin account, content and support changes are recorded in the audit log. The login flow continues to update the open WebView without reloading it.

## Admin workspace

The left navigation opens Dashboard, Users, Content, Glossary, Code Lab, Media Library, Rewards & Shop, Plans & Pricing, Appearance, Support, and App Settings. User changes apply immediately. Content changes are staged as a draft, can be previewed across pages, and become public on the device when saved with **Save Changes**. The workspace supports record editing, ordering paths and lessons, resizing and replacing catalog, branding and shop images, content pack import and export, audit history, and access to account backup tools. Complex fields such as lesson steps, quizzes, exercise checks, and reward definitions use editable structured JSON. Gem history before this build has only the stored balance available, so historic spending cannot be reconstructed.

## Visual comparison against the supplied PNGs

The Playwright comparison uses the dimensions of each original PNG, a per-pixel threshold of 0.2 and a maximum different-pixel ratio of 2%. It runs separately from the functional suite and preserves all original references. The percentages use Playwright's different-pixel counts and each reference image's full dimensions.

| Reference      | Comparison                          | Visible differences                                                                                                                                                                         |
| -------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home           | 2.98%, outside tolerance            | The reference contains sample progress, gems and streak, a preview control and Windows desktop artifacts. The app shows the live learner state and keeps its onboarding and quest sections. |
| Learning Paths | 2.77%, outside tolerance            | Additional learning categories, the local lesson catalog and current navigation remain visible.                                                                                             |
| Glossary       | Within 2% tolerance                 | The live glossary includes additional terms and working filters.                                                                                                                            |
| Engine Connect | 2.15%, outside tolerance            | The demo banner and sample projects were removed. Connection state and recent project rows depend on the device. Godot remains accessible below the main pair.                              |
| Rewards        | 7.00%, outside tolerance            | Live balances, claim availability, shop inventory and extra reward sections differ from the sample state.                                                                                   |
| Pricing        | 3.08%, outside tolerance            | The comparison table and both plans use supported offline features. Pro entitlement is assigned by a local admin.                                                                           |
| Settings       | 2.14%, outside tolerance            | The display selects show Fit to window and Windowed, the scale label has a separate range hint, and the demo warning was removed.                                                           |
| Admin          | 89.65%, against the blank reference | The reference has an empty white content pane. The guest route is access-controlled and the signed-in workspace is a new screen.                                                            |

To regenerate actual and diff images, build the web app and run `pnpm exec playwright test --config playwright.reference.config.ts`. Playwright writes the comparison artifacts under `test-results-reference/`. The raw comparison includes OS chrome and sample state in the references.

## Functional checks

TypeScript, ESLint, the web production build, 23 Vitest checks and 29 Playwright browser checks passed. Three platform-specific browser cases were skipped. The isolated Windows native smoke test passed first-admin setup, dashboard loading, user creation, audit logging, last-admin protection, wrong-role rejection, User-mode sign-in for an admin account, Rust access denial outside Admin mode, password re-entry for elevation and the Settings defaults. A document marker verified the flow without a WebView reload. A second native run verified direct Admin-tab sign-in, cross-page glossary preview, publishing to SQLite, and applying and reverting an actual Windows window size.

## Packages and limits

The release folder contains the Windows EXE installer, MSI, standalone executable and Android ARM64 debug APK, with SHA-256 checksums. The Windows smoke tests used an isolated data directory. The Android package passed v2 signature verification and identifies itself as version 0.7.0.

The Windows Linux-container backend was unavailable in this run. Use the Debian 12 dependencies in the README and run `pnpm build:deb` and `pnpm build:appimage` on Linux. With Docker Desktop working in Linux-container mode, run `pnpm build:deb:docker deb,appimage`. The wrapper places packages under `release/0.7.0/`. No 0.7.0 .deb or AppImage was produced here.

For the Android ARM64 debug APK, the Android SDK verifies the signature and package metadata. A device launch requires an Android device or emulator. Release signing and the other Android ABIs require the SDK, Rust targets and signing setup in the README.

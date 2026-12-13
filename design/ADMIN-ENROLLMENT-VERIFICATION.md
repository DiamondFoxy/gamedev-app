# Admin account creation in 0.7.1

On a fresh device, create the first admin using the first-launch form. No code is required for this initial setup. For a device that already has an admin, sign in to Admin mode and set a code in **Admin → App Settings → Admin setup code**. The new admin can then choose **Admin → Create admin account** on the local sign-in screen and enter their details and that code.

The device stores an Argon2id hash of the setup code. Changing the code immediately replaces the previous one. Five failed attempts lock further setup-code attempts for five minutes. The code itself is never displayed or written to the audit log.

In **Admin → Users**, **Add user** accepts a name, email, password, and Free, Pro or Admin role. Password resets still issue temporary passwords. Rust refuses attempts to delete the signed-in account or delete or demote the last available admin. Audit entries identify the admin who created or promoted an account. A setup-code registration records the new account and the admin who set the code.

## Checks

- The production web build and ESLint passed.
- All 23 Vitest checks and five Rust tests passed, including code hashing, rotation and lockout.
- The browser Playwright suite passed 29 checks. Three existing platform-specific cases were skipped.
- Native Windows Playwright verified first-admin setup, setup-code configuration and rejection, Admin-tab registration, adding a user with a supplied password, role promotion, audit attribution, last-admin protection and self-deletion protection. The run resumed after correcting the test’s role-selector locator.
- Windows EXE, MSI, standalone, and ARM64 debug APK builds are packaged together. APK metadata reports version 0.7.1 and the signature was verified with Android SDK tools. No Android device launch was tested.
- The Docker Linux backend was unavailable. The Debian and AppImage build commands are included in the project README.


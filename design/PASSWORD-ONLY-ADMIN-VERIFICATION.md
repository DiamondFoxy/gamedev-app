# Password-only admin enrollment in 0.7.3

With self-registration enabled, the Admin sign-in tab can upgrade an existing account after its password is re-entered or create a separate admin account with a name, email and password. The upgrade preserves the account and its progress, and opens the Admin Panel in the running app.

The switch at **Admin → App Settings → Allow anyone to create or upgrade to admin** defaults to on for testing. Set `ADMIN_SELF_REGISTRATION=false` in `.env` before a public build to make the default off. A setting saved on the device takes precedence over the build default. With the switch off, both self-service paths show **Ask an existing admin to give you access**. An existing admin can still create an admin under **Admin → Users**. The first administrator can always be created when no admins exist.

The app no longer collects or verifies a separate setup credential. On upgrade, SQLite removes the legacy table with secure deletion enabled. Existing accounts, saved sessions, progress, audit history and the saved switch are preserved. Older database backups left by prior versions were not rewritten.

## Verification

- Production web build, lint, 23 Vitest checks, six Rust tests, and 29 Playwright browser tests passed. Three existing browser cases were skipped.
- Rust tested removing the legacy table, retaining the existing switch value, and protecting both self-registration routes while preserving first-admin and admin-managed creation.
- Native Windows Playwright passed first-admin setup, password-only upgrade and creation, the disabled message on both routes, rejection of direct disabled requests, and continued admin-managed creation. A document marker confirmed the app did not restart.
- Four account-related Rust tests also passed with the build environment set to `ADMIN_SELF_REGISTRATION=false`.
- The Windows EXE installer, MSI, and standalone executable are packaged with SHA-256 checksums.
- The Android ARM64 debug APK passed signature verification. It was not launched on an Android device.
- Debian and AppImage builds could not run because Docker's Linux engine was unavailable on this PC.


# Admin sign-in and enrollment in 0.7.2

On the **Admin** sign-in tab, a learner who enters the correct password is offered **Make this account an admin**. The email is read-only and the password field receives focus. Upgrading requires the password again and the setup code. The account keeps its identity and local progress, and successful elevation opens Admin immediately. Existing administrators still sign in directly.

**Create admin account** registers a separate user. **Admin → Users → Add user** remains available to an existing admin, who can also promote a user or delete an eligible account. Rust keeps its protections against removing the last admin and deleting the signed-in account. The audit log records self-service promotion and registration, and identifies the account and the setup-code issuer.

For a device without a saved code, the default is **GAMEDEV-ADMIN**, unless the build was configured with `ADMIN_SETUP_CODE`. The build passes only the Argon2id digest to the native application for initialization. Existing device codes are preserved. The hint displays only for the built-in default and disappears after rotation. In **Admin → App Settings**, changing the code replaces it immediately. Turning off self-registration blocks both self-service routes in Rust. First-admin setup on a device with no admin skips the code.

The referenced `mvp/index.html` was unavailable in the workspace and earlier release archives. The changes follow the behavior specified in the task and use the current app's styling.

## Verification

- Strict TypeScript, ESLint, and the web production build passed.
- 23 Vitest, six Rust, and 29 Playwright browser checks passed. Three existing browser cases were skipped.
- Native Windows Playwright passed first-admin setup, read-only email and password focus, password-and-code verification, promotion without a WebView reload, code rotation, hidden default hint after rotation, separate registration, disabling both self-service routes, and creation by an existing admin while self-registration is off.
- The archive includes the Windows EXE installer, MSI, and standalone executable with SHA-256 checksums.
- The Android ARM64 debug package passed SDK signature verification. It was not installed on a phone in this environment.
- The Windows Docker Linux backend was unavailable. No Debian package or AppImage was produced here.


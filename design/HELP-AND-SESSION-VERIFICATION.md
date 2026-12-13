# Version 0.5.0 verification

## Login persistence

In 0.4.0, sign-up set the active account in process memory and cleared the old saved token. It never created a remembered session. On ordinary sign-in, Remember me was unchecked by default. Closing the process discarded either memory-only session.

The new defaults save a 30-day session. SQLite holds the account ID, token hash, and expiration. The token is kept in Windows Credential Manager, Android Keystore-backed storage, the macOS keychain, or Linux Secret Service. Linux can use an authenticated encrypted session file when Secret Service is unavailable, with a private 0600 key. Startup resolves the session and saved route behind the splash before mounting navigation. Sign-out revokes the SQLite session even if the operating system credential store cannot delete a token.

The Windows restart test used a separate app identifier and profile folder. It created a local account, closed the process, restored the account and last Help page, and found its saved ticket. An admin answered and resolved the ticket. After sign-out and signing in with the checkbox unchecked, the next process restart had no active session and still showed the recent email.

## Help and support

Browser coverage includes FAQ filters, the tour, bug-report review, screenshot preview, saving a ticket, copying the message, and reopening it after a reload. Diagnostic reports contain the app version, operating-system version where available, generic device information and the last 50 allowlisted app events. They omit the local path, account details, and raw logs. Tickets remain on the device. Opening a configured email or website channel delegates sending to that app. Screenshots can be saved from the ticket and manually attached.

## Build results

| Target              | Result                                                                                                                                                                                                                                                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Windows x64         | Setup EXE, MSI, and standalone EXE produced in the versioned release directory. The Windows restart scenario passed in the isolated native test app.                                                                                                                                                                                     |
| Android arm64       | Built the debug APK, verified its signature and version, and inspected minimum SDK 24 and Internet permission. No Android device was connected to test force-close, reboot, or installation. Release signing needs the distribution keystore.                                                                                            |
| Debian and AppImage | The Windows script correctly directed Debian builds to Linux or Docker. Docker's Linux engine did not respond here, and WSL2 reported disabled virtualization. The verify-and-release workflow and Debian 12 Dockerfile are present. Debian builds, launches, and Secret Service behavior on a running Debian desktop remain unverified. |
| Web                 | 29 Playwright tests passed. Three device-specific cases were skipped on the nonmatching device.                                                                                                                                                                                                                                          |

Vitest passed 23 tests. The Rust suite covered four cases, including encrypted fallback round-trip, restart validation and expiry, Argon2id and lockout, and encrypted progress backups. The installation illustrations in the README show the actual in-app instructions at desktop and phone sizes. They do not depict system installer screens.

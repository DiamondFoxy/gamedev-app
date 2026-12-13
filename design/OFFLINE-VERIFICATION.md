# Offline edition 0.4.0 verification

| Target                 | Observed result                                                                                                                                                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Windows x64            | Built the setup EXE, MSI, and standalone executable. Reopened the final standalone build and checked the local sign-in form, a SQLite guest-state read, and rejection of an admin request from a guest session. The installer itself was not run.                                                                  |
| Android arm64          | Built and verified the debug APK signature. Package version 0.4.0, minimum API 24. No Android device was connected for an installation or Keystore test. A release-signed APK requires your keystore.                                                                                                              |
| Debian amd64 and arm64 | Configured Debian 12 tag builds for the .deb and AppImage with a package install and X11 smoke test. WSL2 could not start on this PC because virtualization is disabled, and the project has no configured GitHub remote to run the workflow. No Linux package or Linux desktop test was produced in this session. |
| Web                    | The guest build passed. Playwright passed 25 tests and skipped three tests on their nonmatching viewport or input type. It covered offline lessons, IndexedDB reloads, theme selection, quizzes, Code Lab, and desktop and phone navigation.                                                                       |

Three Rust tests covered Argon2id hashes and five-attempt lockout, moving guest progress to the first profile and reopening that data from SQLite, and encrypted backup round-trip with wrong-password rejection. Vitest passed 23 cases, including the retained legacy SQL baseline. ESLint passed.

The Windows upgrade smoke test initially displayed the old cloud sign-in screen from a registered service worker. Native startup now removes old service worker registrations while preserving SQLite and saved data. The native builds keep assets bundled. The web build registers a service worker for guest offline use.

The app uses direct Rust SQLite commands instead of a general SQL plugin interface. Existing inline controls cover common settings and catalog fields. Admin also has a content record editor for the remaining fields. Live use of the desktop secure stores, Android installation and document picker, full native account and publish workflows, and Debian GNOME/KDE behavior still need device checks.

See [the setup guide](../README.md).

# Account setup and verification for 0.3.0

The released 0.2.0 packages were built without a configured Supabase project. On startup the client created no Supabase instance, so the sign-in screen showed the fallback message before making any request. The initial project checkout contained only `.env.example`. After preparing the ignored `.env` template, the release preflight specifically still reports missing `VITE_SUPABASE_ANON_KEY`. The template URL also needs to be replaced with a hosted project URL for installable releases.

- The earlier Tauri policy already allowed HTTPS and secure WebSocket requests. The configuration now names Supabase's secure hosts explicitly and retains custom HTTPS hosts.
- The generated Android manifest has the Internet permission and registers `gamedevlearn://auth/callback`. The Android device redirect still needs end-to-end testing with a provider and a physical device.
- The local PostgreSQL suite applies migrations and seeds in order. It covers learner and admin access, transactional scoring and duplicate awards, per-item resume and snippet sync, and private drafts, publish and restore. Quiz attempts are stored in `knowledge_attempts`. No hosted project was inspected or modified.
- The guest build passed TypeScript and the web build. A separate controlled build embedded both public configuration values. It used invalid-domain fixture credentials and is excluded from distribution.
- Windows Rust checking passed. The official account-enabled installers and web release have not been produced. The release gates require the real public project configuration. Debian additionally needs a Linux build runner. A physical phone and the appropriate signing keys are needed to verify Android installation and signed upgrades.
- The hosted browser suite covers seeded user roles, sync across independent browser contexts, admin editing and publication. It requires a dedicated Supabase test project.
- Inline editing covers the fields listed in the README. Other fields are still maintained through the Admin forms. The progress backup includes activity, resume position and snippets. The account wallet and protected quiz results are derived from server-validated events. Guest XP and gem balances are not imported as raw account values.

See [the setup guide](../README.md#turn-on-accounts-and-build-030) for project keys, migrations, seeded accounts, native build commands, and signing.

## Local test results

- ESLint and the TypeScript production build passed.
- Vitest passed 21 tests, including 11 embedded PostgreSQL tests.
- Playwright passed 23 tests at desktop and phone sizes. Ten live account cases and three device-specific cases were skipped.
- Playwright verified the server-not-configured message and guest fallback, IndexedDB persistence across reload, and Code Lab checks, canvas, snippet save, and rename.

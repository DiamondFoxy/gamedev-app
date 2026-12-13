# Google and GitHub sign-in setup

The provider buttons are present. They currently show a setup message. The app does not yet exchange OAuth codes, create or link social accounts, or persist social sessions. Keep client secrets out of the desktop, Android and web builds.

## Google

1. In Google Cloud Console, open **Google Auth Platform** and create or select the project for this app.
2. Set up **Branding** and **Audience**. Use **External** for accounts outside your organization and add the approved test users before testing.
3. Open **Clients → Create client**. Create a **Desktop app** client for the system-browser loopback flow on Windows and Linux.
4. Create a **Web application** client for the site. When the relay callback is implemented and deployed, add its exact HTTPS address under **Authorized redirect URIs**, for example `https://YOUR-RELAY/auth/callback/google`. Replace the host with the deployed relay host.
5. For Android, configure the release package name `com.gamedev.learning` and its signing certificate with the supported Android OAuth SDK or use a relay HTTPS callback with a verified Android App Link. Google does not accept the requested custom URI scheme directly for this client type.

## GitHub

1. Open **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Set **Application name** to **Game Dev Learning** and **Homepage URL** to the published app origin.
3. Enter the exact future relay callback as **Authorization callback URL**, for example `https://YOUR-RELAY/auth/callback/github`. A GitHub App installation for publishing is separate from an OAuth App for sign-in.
4. Register the OAuth App and keep its client secret in a password manager until the exchange endpoint is deployed.

## Relay configuration contract

Once implemented, store provider client IDs in the relay configuration and provider client secrets in Worker secrets. Use `wrangler secret put GOOGLE_CLIENT_SECRET` and `wrangler secret put GITHUB_CLIENT_SECRET` from the relay project. A frontend **VITE_** variable is public and must never contain a client secret. The callback routes above are proposed addresses and are not live.

Before enabling provider sign-in, verify PKCE and state on callback, link by stable provider identifier, require account confirmation for ambiguous matches, and use the existing backend admin self-registration rules. The local mock relay also exercises the Google and GitHub code contracts. Run pnpm relay:test to verify state, PKCE, replay rejection and signed sessions without provider credentials. The in-app buttons still show setup status.

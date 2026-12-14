# Google and GitHub sign-in

The app uses the OAuth authorization-code flow through one Cloudflare Worker. The Worker keeps the provider client secrets. The public app is built with the relay URL only. Android uses `gamedevlearning://auth/callback` and desktop uses a temporary loopback listener on 127.0.0.1. A separate proof binds the short-lived code to the app that started it.

## Create and deploy the relay

1. Run `pnpm exec wrangler login` and finish authorization in your browser.
2. From the project root, run `pnpm exec wrangler d1 create gamedev-oauth`. Set the resulting database ID in a Wrangler environment as the D1 binding `OAUTH_DB`. Use `relay/wrangler.toml` as the base.
3. Set the Worker variables `RELAY_PUBLIC_URL` and `OAUTH_WEB_RETURN` to the exact HTTPS Worker origin and tester site URL respectively. Include the trailing slash in the tester URL. Add `GOOGLE_CLIENT_ID` and `GITHUB_CLIENT_ID` as Worker variables.
4. Run `pnpm exec wrangler d1 execute gamedev-oauth --remote --file relay/oauth-schema.sql --config relay/wrangler.toml`.
5. From the root, run `pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET --config relay/wrangler.toml`, then repeat for `GITHUB_CLIENT_SECRET` and `SESSION_SECRET`. The session signing secret must be independently generated and at least 32 characters.
6. Deploy with `pnpm exec wrangler deploy --config relay/wrangler.toml`. Set `VITE_RELAY_URL` as a repository Actions variable and rebuild each platform. Local builds accept `VITE_RELAY_URL` or `RELAY_URL` in the ignored environment file.

## Configure the providers

- Google Auth Platform → Clients → Create client → Web application. Enter the Worker URL followed by `/auth/google/callback` as an Authorized redirect URI. Under Audience, add authorized Gmail accounts to Test users while the app is in testing.
- GitHub → Settings → Developer settings → OAuth Apps → choose the app. Enter the Worker URL followed by `/auth/github/callback` as the Authorization callback URL. Enable Device Flow for the Show code fallback.

Copy the exact URLs, including scheme, hostname and path. The desktop loopback and mobile custom scheme are app return addresses handled by the relay after provider authorization.

## Local and live verification

Run `pnpm relay:test`. The mock covers Google and GitHub callbacks, verified identity linking, state, PKCE, an invalid return address, one-time exchange replay rejection and signed-session lookup. For a live check, use test accounts on Windows and verify the provider consent screen and resulting account. The web edition signs into the learner workspace. The Admin panel is part of the native app and honors its local admin policy. Preexisting password accounts keep their local sign-in credentials if an email conflicts; linking them to the relay requires a separate migration.

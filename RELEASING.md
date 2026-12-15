# Release the app

1. Run lint, the unit, relay, Rust and browser suites, and `pnpm content:check`. The content check must pass before tagging a stable release.
2. Add release notes under `## VERSION` in [CHANGELOG.md](CHANGELOG.md) and commit them.
3. Install Git and Gitleaks, authenticate to the source repository, and use a clean checkout with a configured `origin`.
4. Run `pnpm release VERSION`. The command checks content coverage, aligns the version files and Android version code, scans the staged changes, and atomically pushes the branch and annotated tag.
5. Watch the **Publish offline desktop and Android builds** workflow. It assembles the installers, the Standalone Setup ZIP, `latest.json`, `update.json`, and `SHA256SUMS.txt`.

The source repository needs Tauri signing secrets, Android signing secrets, and a `RELEASE_REPO_TOKEN` that can write release assets to the public `DiamondFoxy/gamesprout-releases` repository. With signing configured and the release token absent, the workflow leaves the verified package artifact for manual publishing.

Windows and AppImage use the [public updater feed](https://github.com/DiamondFoxy/gamesprout-releases/releases/latest/download/latest.json). Preserve the signing key recognized by installed apps. Verify the live manifest after publication and run the Windows update smoke workflow against the previous public installer.

To build a signed APK candidate without changing the public update feed, manually run the release workflow with `android_only=true`. Download its `game-dev-learning-android` artifact after the Android job passes and confirm the emulator result.

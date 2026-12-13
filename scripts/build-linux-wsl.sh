#!/usr/bin/env bash
set -euo pipefail

sudo apt-get update
sudo apt-get install -y build-essential curl ca-certificates file git pkg-config patchelf libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev libssl-dev libdbus-1-dev libxdo-dev
if ! command -v rustup >/dev/null && [[ ! -x "$HOME/.cargo/bin/rustup" ]]; then
  curl --proto '=https' --tlsv1.2 -fsSL https://sh.rustup.rs | sh -s -- -y --profile minimal
fi
export PATH="$HOME/.cargo/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0])<24?1:0)'; then
  echo "Install Node.js 24 or newer inside this WSL distribution, then rerun pnpm build:deb:wsl." >&2
  exit 1
fi
if ! command -v pnpm >/dev/null; then
  npm install --prefix "$HOME/.local" --global pnpm@11.25.0
  export PATH="$HOME/.local/bin:$PATH"
fi
workspace="$(pwd)"
build="$(mktemp -d "$HOME/game-dev-wsl.XXXXXX")"
tar --exclude=.git --exclude=.env --exclude=node_modules --exclude=dist --exclude=.toolchain --exclude=release --exclude=src-tauri/target --exclude=src-tauri/gen --exclude=github-content-export -cf - . | tar -xf - -C "$build"
cd "$build"
export SEED_TEST_ACCOUNTS=false ADMIN_SELF_REGISTRATION=false APPIMAGE_EXTRACT_AND_RUN=1
pnpm install --frozen-lockfile
pnpm build:deb
version="$(node -p "require('./package.json').version")"
mkdir -p "$workspace/release/$version"
cp -- "release/$version/"*.deb "$workspace/release/$version/"
pnpm build:appimage
cp -- "release/$version/"*.AppImage "$workspace/release/$version/"

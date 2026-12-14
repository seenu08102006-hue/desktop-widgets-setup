#!/usr/bin/env sh
set -eu
cd "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
case "$(uname -s)" in Darwin|Linux) ;; *) echo 'Supported setup targets: macOS and Linux desktop.'; exit 1;; esac
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo 'Install Node.js LTS from https://nodejs.org using its official instructions, then rerun: sh Setup-Unix.sh'
  exit 1
fi
node -e 'if(Number(process.versions.node.split(".")[0])<22){console.error("Node.js 22 or newer is required");process.exit(1)}'
if [ "$(id -u)" = 0 ]; then echo 'Run this app as your normal user, not root.'; exit 1; fi
npm ci
npm run build
npm start

#!/bin/bash
# Start Content OS on a Mac (double-click). Keep this window open while you use Content OS.
cd "$(dirname "$0")" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install the LTS version from https://nodejs.org and try again (see SETUP.md)."
  read -r -p "Press Enter to close." _; exit 1
fi
if [ ! -d node_modules/@anthropic-ai/sdk ]; then
  echo "First start: installing one small part (needs internet, about a minute)..."
  npm install --no-audit --no-fund || echo "npm install did not finish. Content OS still runs; only the API key route needs it."
fi
PORT="${PORT:-4790}"
( sleep 2; open "http://localhost:$PORT" ) &
echo "Starting Content OS. Close this window to stop it."
PORT="$PORT" node server.mjs
read -r -p "Content OS stopped. Press Enter to close." _

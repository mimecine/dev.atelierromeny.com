#!/usr/bin/env bash
# Get a working copy ready: update the shallow git checkout and install dependencies.
# The repo is kept shallow (no old history locally); GitHub has the full history.
# node_modules, dist and scripts/venv are rebuildable and can be deleted any time.
set -euo pipefail
cd "$(dirname "$0")"

branch="$(git rev-parse --abbrev-ref HEAD)"
echo "→ updating $branch (shallow)"
git fetch --depth 1 origin "$branch"
git merge --ff-only "origin/$branch"

echo "→ bun install"
bun install

# The Python image scripts set up scripts/venv themselves on first use (scripts/py).
echo "✓ ready — bun run dev"

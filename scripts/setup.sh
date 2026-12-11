#!/usr/bin/env bash
# Installs the recorder and links the demo-video skill into each agent's skill folder.
# Rerun after a `git pull`.
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
SKILL="$REPO/skills/demo-video"
# Claude Code, then Codex and other Agent Skills tools
DESTS=("$HOME/.claude/skills" "$HOME/.agents/skills")

for dest in "${DESTS[@]}"; do
  target="$dest/demo-video"
  if [ -e "$target" ] && [ ! -L "$target" ]; then
    echo "error: $target is a real folder; move it away and rerun" >&2
    exit 1
  fi
done

command -v pnpm >/dev/null || { echo "error: pnpm not found; install the versions in .tool-versions" >&2; exit 1; }

pnpm -C "$REPO" install --frozen-lockfile
pnpm -C "$REPO" exec playwright install chromium

for dest in "${DESTS[@]}"; do
  target="$dest/demo-video"
  mkdir -p "$dest"
  ln -sfn "$SKILL" "$target"
  echo "linked $target -> $SKILL"
done

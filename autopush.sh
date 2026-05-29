#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# autopush.sh — Commit & push all changes every 15 minutes
# Usage:  bash autopush.sh
# Stop:   Ctrl+C
# ─────────────────────────────────────────────────────────────

INTERVAL=900   # 15 minutes in seconds
REPO_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "🚀  Auto-push started for: $REPO_DIR"
echo "    Committing every $((INTERVAL / 60)) minutes. Press Ctrl+C to stop."
echo ""

while true; do
  cd "$REPO_DIR" || exit 1

  # Stage everything
  git add -A

  # Only commit if there are staged changes
  if ! git diff --cached --quiet; then
    TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")
    git commit -m "chore: auto-save $TIMESTAMP"
    git push origin main
    echo "✅  [$TIMESTAMP] Pushed changes."
  else
    echo "⏭️   [$(date "+%H:%M:%S")] No changes to commit."
  fi

  sleep "$INTERVAL"
done

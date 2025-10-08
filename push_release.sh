#!/usr/bin/env bash
set -euo pipefail

# Usage: ./push_release.sh v1.2.3 "Release title" "Release body"
TAG=${1:-}
TITLE=${2:-"Release $TAG"}
BODY=${3:-""}

if [ -z "$TAG" ]; then
  echo "Usage: $0 <tag> [title] [body]"
  exit 1
fi

echo "Creating git tag $TAG"
git tag -a "$TAG" -m "$TITLE" || true
git push origin "$TAG"

# Create GitHub release: prefer gh CLI if available
if command -v gh >/dev/null 2>&1; then
  echo "Creating GitHub release via gh"
  gh release create "$TAG" -t "$TITLE" -n "$BODY" || true
else
  # Fallback: use GitHub API if GITHUB_TOKEN provided
  if [ -n "${GITHUB_TOKEN:-}" ]; then
    echo "Creating GitHub release via API"
    API_URL="https://api.github.com/repos/${GITHUB_REPOSITORY:-YOUR_USER/YOUR_REPO}/releases"
    curl -sS -X POST -H "Authorization: token $GITHUB_TOKEN" -d "{\"tag_name\": \"$TAG\", \"name\": \"$TITLE\", \"body\": \"$BODY\"}" $API_URL
  else
    echo "No gh CLI or GITHUB_TOKEN found. Release created locally as tag only."
  fi
fi

echo "Release push complete."

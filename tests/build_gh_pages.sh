#!/usr/bin/env bash
# Rebuild the local gh-pages branch from the committed app/ folder. Does not push.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
idx="$(mktemp -u)"
trap 'rm -f "$idx"' EXIT
export GIT_INDEX_FILE="$idx"
git read-tree main:app
empty="$(git hash-object -w /dev/null)"
git update-index --add --cacheinfo "100644,$empty,.nojekyll"
tree="$(git write-tree)"
parent="$(git rev-parse -q --verify refs/heads/gh-pages || true)"
if [ -n "$parent" ] && [ "$(git rev-parse "$parent^{tree}")" = "$tree" ]; then
  echo "gh-pages already up to date"; exit 0
fi
commit="$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Deploy PawYield AI app from $(git rev-parse --short main)")"
git update-ref refs/heads/gh-pages "$commit"
echo "gh-pages -> $(git rev-parse --short gh-pages)"

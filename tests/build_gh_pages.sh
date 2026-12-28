#!/usr/bin/env bash
# Rebuild the local gh-pages branch from the committed app/ folder. Does not push.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
# Fresh clones do not copy this repo's local git identity; fall back to the existing commit author.
if ! git var GIT_COMMITTER_IDENT >/dev/null 2>&1; then
  export GIT_AUTHOR_NAME="${GIT_AUTHOR_NAME:-$(git log -1 --format=%an main)}"
  export GIT_AUTHOR_EMAIL="${GIT_AUTHOR_EMAIL:-$(git log -1 --format=%ae main)}"
  export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME"
  export GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
fi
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

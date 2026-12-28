#!/usr/bin/env bash
# PawYield AI — create the public GitHub repo and publish the app on GitHub Pages.
#
# Usage:
#   bash scripts/publish_github_pages.sh             # dry run (default): show every step, change nothing, no login needed
#   bash scripts/publish_github_pages.sh --execute --confirm-push   # real publish (needs: gh auth login, and Sushant's approval)
#
# Steps: check gh login -> rebuild local gh-pages -> create public repo sushant7631/pawyield-ai if missing
#        -> push main and gh-pages -> enable GitHub Pages from gh-pages "/" -> print the live URL.
# Never submits anything to Kaggle. Never uploads competition data (*.csv is git-ignored).
set -euo pipefail

REPO="sushant7631/pawyield-ai"
PAGES_URL="https://sushant7631.github.io/pawyield-ai/"
DRYFLAG=0; EXEC=0; CONFIRM=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRYFLAG=1 ;;
    --execute) EXEC=1 ;;
    --confirm-push) CONFIRM=1 ;;
    -h|--help) sed -n '2,11p' "$0"; exit 0 ;;
    *) echo "Unknown option: $a" >&2; exit 2 ;;
  esac
done
if [ "$EXEC" = 1 ] || [ "$CONFIRM" = 1 ]; then
  if [ "$DRYFLAG" = 1 ] || [ "$EXEC" != 1 ] || [ "$CONFIRM" != 1 ]; then
    echo "Refusing to publish: use exactly --execute --confirm-push after Sushant approves." >&2
    exit 2
  fi
  DRY=0
else
  DRY=1
fi

cd "$(git rev-parse --show-toplevel)"

say() { printf '%s\n' "$*"; }
run() {
  if [ "$DRY" = 1 ]; then say "  [dry-run] would run: $*"; else say "  + $*"; "$@"; fi
}

say "PawYield AI publish$([ "$DRY" = 1 ] && echo ' (dry run: nothing will be changed)')"
say "Target repo: $REPO"

# 1. GitHub CLI login
if ! command -v gh >/dev/null 2>&1; then
  say "ERROR: GitHub CLI (gh) is not installed."
  [ "$DRY" = 1 ] || exit 1
elif gh auth status >/dev/null 2>&1; then
  say "gh login: OK ($(gh api user --jq .login 2>/dev/null || echo 'logged in'))"
else
  say "gh login: NOT logged in."
  if [ "$DRY" = 1 ]; then
    say "  [dry-run] a real run would stop here. To log in, run:  gh auth login   (choose GitHub.com, HTTPS, login with a browser)"
  else
    say ""
    say "Please log in to GitHub first:"
    say "  1. Run:  gh auth login"
    say "  2. Choose GitHub.com -> HTTPS -> Login with a web browser, and sign in as sushant7631."
    say "  3. Check with:  gh auth status"
    say "  4. Re-run:  bash scripts/publish_github_pages.sh --execute --confirm-push"
    exit 1
  fi
fi

# 2. Safety checks
branch="$(git rev-parse --abbrev-ref HEAD)"
if [ "$branch" != "main" ]; then say "ERROR: switch to main first (git switch main). Current branch: $branch"; exit 1; fi
if [ -n "$(git status --porcelain)" ]; then
  say "WARNING: there are uncommitted changes on main. Commit them first so the published site matches the repo."
  git status --short | sed 's/^/    /'
  [ "$DRY" = 1 ] || { say "ERROR: commit or discard changes before publishing."; exit 1; }
fi
if git ls-files | grep -qiE '\.(csv|zip|parquet)$'; then
  say "ERROR: competition data files are tracked by git. Remove them before publishing."; exit 1
fi
if ! git remote get-url origin >/dev/null 2>&1; then
  run git remote add origin "https://github.com/$REPO.git"
else
  say "Remote origin: $(git remote get-url origin)"
fi

# 3. Rebuild local gh-pages from main:app
if [ "$DRY" = 1 ]; then
  say "  [dry-run] would run: bash tests/build_gh_pages.sh"
else
  bash tests/build_gh_pages.sh
fi
say "Local branches: main $(git rev-parse --short main), gh-pages $(git rev-parse --short gh-pages 2>/dev/null || echo missing)"

# 4. Create the public repo if it does not exist
exists="unknown"
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  if gh repo view "$REPO" >/dev/null 2>&1; then exists="yes"; else exists="no"; fi
elif command -v curl >/dev/null 2>&1; then
  code="$(curl -s -o /dev/null -w '%{http_code}' "https://github.com/$REPO" || echo 000)"
  case "$code" in 200) exists="yes" ;; 404) exists="no" ;; esac
fi
say "Public repo $REPO exists: $exists"
if [ "$exists" = "no" ] || [ "$exists" = "unknown" ]; then
  run gh repo create "$REPO" --public --description "PawYield AI - Zero-cost client-side ML fundraising and micro-sponsorship planner for PetFinder.my AI Fur Good"
fi

# 5. Push both branches
run git push -u origin main gh-pages

# 6. Enable GitHub Pages from gh-pages, root folder
if [ "$DRY" = 1 ]; then
  say "  [dry-run] would run: gh api -X POST repos/$REPO/pages -f source[branch]=gh-pages -f source[path]=/   (or PUT if Pages is already on)"
else
  if gh api "repos/$REPO/pages" >/dev/null 2>&1; then
    gh api -X PUT "repos/$REPO/pages" -f 'source[branch]=gh-pages' -f 'source[path]=/' >/dev/null
  else
    gh api -X POST "repos/$REPO/pages" -f 'source[branch]=gh-pages' -f 'source[path]=/' >/dev/null
  fi
  say "GitHub Pages enabled from gh-pages /."
fi

say ""
say "Repository: https://github.com/$REPO"
say "Live demo:  $PAGES_URL"
say "GitHub Pages can take 1-3 minutes to go live after the first publish."

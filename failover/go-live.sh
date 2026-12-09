#!/usr/bin/env bash
# Turn the standby mirror into a live-ready copy. Run inside a clone of the standby repo.
#   bash failover/go-live.sh www.stocktonhillinsurance.com
# What it does:
#   1. Swaps every "FAILOVER-NOINDEX" robots tag back to the page's original robots tag.
#   2. Puts the real robots.txt back (from failover/robots.live.txt).
#   3. Writes the CNAME file (custom domain).
# It does not touch DNS. Commit and push afterwards. To undo: git revert the commit.
set -euo pipefail
DOMAIN="${1:-}"
[ -n "$DOMAIN" ] || { echo "usage: bash failover/go-live.sh <custom-domain, e.g. www.stocktonhillinsurance.com>" >&2; exit 2; }
ROOT="${2:-$(pwd)}"
cd "$ROOT"
[ -f failover/robots.live.txt ] && [ -f .nojekyll ] || { echo "Run this from the root of the standby repo." >&2; exit 2; }
# Remove the noindex tag and put back the original tag (or nothing, for pages that had none).
find . -name '*.html' -not -path './.git/*' -print0 | xargs -0 perl -0pi -e 's/<!-- FAILOVER-NOINDEX --><meta name="robots" content="noindex, nofollow"><!-- FAILOVER-RESTORE ?(<meta[^>]*>)? -->/defined $1 ? $1 : ""/ge'
cp failover/robots.live.txt robots.txt
printf '%s\n' "$DOMAIN" > CNAME
LEFT=$( (grep -rl 'FAILOVER-NOINDEX' --include=*.html . || true) | wc -l | tr -d ' ')
echo "Done. Pages still carrying a standby noindex tag: $LEFT (should be 0)."
[ "$LEFT" = "0" ] || exit 1

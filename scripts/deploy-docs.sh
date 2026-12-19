#!/usr/bin/env bash
# Uploads the built docs (apps/docs/dist) to the DocsSite bucket and invalidates
# its distribution. Run by .github/workflows/docs-deploy.yml with the
# stephook-docs-deploy role's credentials and STEPHOOK_ENV set.
set -euo pipefail

dist="apps/docs/dist"
test -f "$dist/index.html" || { echo "No $dist/index.html: build the docs first" >&2; exit 1; }

param() {
  aws ssm get-parameter --name "/stephook/${STEPHOOK_ENV}/docs-site/$1" \
    --query Parameter.Value --output text
}
bucket="$(param bucket-name)"
distribution="$(param distribution-id)"

# Hashed bundles never change under one name: cache for a year, never prune,
# so a page a browser cached before this deploy still finds what it names.
aws s3 sync "$dist/_astro" "s3://$bucket/_astro" \
  --cache-control 'public, max-age=31536000, immutable'

# Everything else: browsers recheck after five minutes, the edge keeps a day
# and this deploy invalidates it. Uploaded after the bundles they name.
aws s3 sync "$dist" "s3://$bucket" --delete --exclude '_astro/*' \
  --cache-control 'public, max-age=300, s-maxage=86400'

aws cloudfront create-invalidation --distribution-id "$distribution" --paths '/*' \
  --query Invalidation.Id --output text

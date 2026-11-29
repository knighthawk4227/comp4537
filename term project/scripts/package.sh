#!/usr/bin/env bash
# Usage: scripts/package.sh <TEAM_NUMBER>
set -euo pipefail
TEAM="${1:?usage: package.sh <team number>}"
cd "$(dirname "$0")/.."
OUT="$PWD/dist-zips"; mkdir -p "$OUT"
rm -f "$OUT/team${TEAM}FrontEnd.zip" "$OUT/team${TEAM}BackEnd.zip" "$OUT/team${TEAM}Extension.zip"
(cd frontend && zip -rq "$OUT/team${TEAM}FrontEnd.zip" . -x '.env' -x '*/.git/*')
zip -rq "$OUT/team${TEAM}BackEnd.zip" backend docker-compose.yml deploy \
  -x 'backend/node_modules/*' -x 'backend/dist/*' -x 'backend/.env' -x '*/.git/*'
(cd extension && zip -rq "$OUT/team${TEAM}Extension.zip" . -x 'icons/icon.svg' -x 'README.md')
echo "Created:"; ls -1 "$OUT"

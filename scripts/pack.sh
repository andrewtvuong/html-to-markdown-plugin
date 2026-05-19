#!/usr/bin/env bash
# Stage src/ + vendor/ into dist/staged/, then zip into dist/.
# Usage: bash scripts/pack.sh
set -euo pipefail

cd "$(dirname "$0")/.."

VERSION=$(node -p "require('./package.json').version")
STAGED="dist/staged"
ZIP_PATH="dist/html-to-markdown-plugin-${VERSION}.zip"

bash scripts/verify-vendor.sh

rm -rf dist
mkdir -p "$STAGED"

cp -R src/. "$STAGED/"
cp -R vendor "$STAGED/vendor"

if ! command -v zip >/dev/null 2>&1; then
  echo "Need 'zip' installed to produce $ZIP_PATH" >&2
  exit 1
fi

(cd "$STAGED" && zip -qr "../../${ZIP_PATH}" .)

echo
echo "Staged unpacked at: $STAGED"
echo "  (point Chrome's 'Load unpacked' here)"
echo "Zipped artifact:    $ZIP_PATH"

if command -v sha256sum >/dev/null 2>&1; then
  SHA=$(sha256sum "$ZIP_PATH" | awk '{print $1}')
elif command -v shasum >/dev/null 2>&1; then
  SHA=$(shasum -a 256 "$ZIP_PATH" | awk '{print $1}')
else
  SHA=""
fi
if [ -n "$SHA" ]; then
  echo "Zip sha256:         $SHA"
fi

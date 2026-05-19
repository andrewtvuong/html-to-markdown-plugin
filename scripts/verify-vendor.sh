#!/usr/bin/env bash
# Verify SHA-256 hashes of vendored third-party files.
# Usage: bash scripts/verify-vendor.sh
set -euo pipefail

cd "$(dirname "$0")/.."

HASHES_FILE="scripts/vendor-hashes.txt"
if [ ! -f "$HASHES_FILE" ]; then
  echo "Missing $HASHES_FILE" >&2
  exit 1
fi

# Pick a sha256 tool. macOS has shasum; Linux usually has sha256sum.
if command -v sha256sum >/dev/null 2>&1; then
  SHA_CMD=(sha256sum)
elif command -v shasum >/dev/null 2>&1; then
  SHA_CMD=(shasum -a 256)
else
  echo "Need sha256sum or shasum installed." >&2
  exit 1
fi

failed=0
while IFS= read -r line; do
  # Skip blanks and comments.
  case "$line" in
    ''|\#*) continue ;;
  esac
  expected="${line%% *}"
  # Path is everything after the first run of whitespace.
  path="${line#"$expected"}"
  path="${path#"${path%%[![:space:]]*}"}"
  if [ -z "$path" ] || [ -z "$expected" ]; then
    continue
  fi
  if [ ! -f "$path" ]; then
    echo "MISSING  $path" >&2
    failed=1
    continue
  fi
  actual=$("${SHA_CMD[@]}" "$path" | awk '{print $1}')
  if [ "$actual" = "$expected" ]; then
    echo "OK       $path"
  else
    echo "MISMATCH $path" >&2
    echo "  expected: $expected" >&2
    echo "  actual:   $actual" >&2
    failed=1
  fi
done < "$HASHES_FILE"

if [ "$failed" -ne 0 ]; then
  echo "vendor verification FAILED" >&2
  exit 1
fi
echo "vendor verification OK"

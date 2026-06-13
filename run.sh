#!/usr/bin/env bash
# run.sh — one-shot card-news render. Usage: ./run.sh <content.json> <out-dir> [--pptx]
set -euo pipefail
cd "$(dirname "$0")"

CONTENT="${1:-sample/content.json}"
OUT="${2:-out}"
WANT_PPTX="${3:-}"

# --- checks ---
command -v node >/dev/null 2>&1 || { echo "✗ Node.js가 필요합니다 (18+). 설치 후 다시 실행하세요."; exit 1; }

find_chrome() {
  for c in "${CHROME_PATH:-}" "${PUPPETEER_EXECUTABLE_PATH:-}" \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    /usr/bin/google-chrome /usr/bin/google-chrome-stable \
    /usr/bin/chromium /usr/bin/chromium-browser /snap/bin/chromium; do
    [ -n "${c:-}" ] && [ -x "$c" ] && { echo "$c"; return 0; }
  done
  for b in google-chrome google-chrome-stable chromium chromium-browser chrome; do
    command -v "$b" >/dev/null 2>&1 && { command -v "$b"; return 0; }
  done
  return 1
}
if ! find_chrome >/dev/null 2>&1; then
  echo "✗ Chromium 계열 브라우저를 찾지 못했습니다."
  echo "  Linux:  sudo apt install -y chromium   (또는 chromium-browser)"
  echo "  헤르메스: hermes postinstall"
  echo "  경로 직접 지정: export CHROME_PATH=/path/to/chrome"
  exit 1
fi

echo "▶ rendering $CONTENT → $OUT"
node scripts/render.mjs "$CONTENT" "$OUT"

if [ "$WANT_PPTX" = "--pptx" ]; then
  echo "▶ building editable PPTX"
  node scripts/build-pptx.mjs "$CONTENT" "$OUT"
fi

echo "✓ done. open $OUT/_montage.png 또는 $OUT/deck.html 로 결과 확인"

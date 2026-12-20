#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  echo "Для игры по Wi-Fi нужен Node.js 22 или новее. Для игры с диска откройте index.html."
  exit 1
fi
exec node lighthouse.mjs

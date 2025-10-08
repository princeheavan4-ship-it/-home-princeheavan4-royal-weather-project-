#!/usr/bin/env bash
set -euo pipefail
OUT=royal-weather-project-$(date +%Y%m%d-%H%M%S).tar.gz
tar -czf "$OUT" .
echo "Saved project to $OUT"

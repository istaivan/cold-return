#!/usr/bin/env bash
cd "$(dirname "$0")/.." || exit 1
if [ -n "$1" ] && [ "$1" != "$(tr -d '\r\n' < VERSION)" ]; then exit 1; fi
exec python -u tools/ship.py

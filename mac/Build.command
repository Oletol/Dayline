#!/bin/zsh
set -eu
cd "$(dirname "$0")"
if ! xcode-select -p >/dev/null 2>&1; then
 echo "Установите инструменты Apple командой xcode-select --install и повторите сборку."
 exit 1
fi
DEST="${DAYLINE_BUILD_DIR:-$HOME/Applications}"
APP="$DEST/Dayline Bridge.app"
mkdir -p "$APP/Contents/MacOS"
cp Info.plist "$APP/Contents/Info.plist"
xcrun swiftc -swift-version 5 -parse-as-library -target "$(uname -m)-apple-macosx14.0" Bridge.swift -o "$APP/Contents/MacOS/DaylineBridge"
codesign --force --sign - "$APP"
codesign --verify "$APP"
echo "Готово. Откройте в Finder: $APP"

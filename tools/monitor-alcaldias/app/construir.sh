#!/bin/bash
# Compila «Monitor Alcaldías.app» en esta carpeta. No necesita Xcode, solo las herramientas de línea de comandos.
cd "$(dirname "$0")" || exit 1
APP="Monitor Alcaldías.app"; rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
swiftc -O -parse-as-library -target arm64-apple-macos14 main.swift -o "$APP/Contents/MacOS/monitor" || exit 1
if [ ! -f icono.icns ]; then swiftc -O icono.swift -o /tmp/monitor-icono && /tmp/monitor-icono icono.iconset && iconutil -c icns icono.iconset && rm -rf icono.iconset /tmp/monitor-icono; fi
cat > "$APP/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>monitor</string><key>CFBundleIdentifier</key><string>co.ricardoruiz.monitor-alcaldias-app</string>
<key>CFBundleName</key><string>Monitor Alcaldías</string><key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0</string><key>CFBundleIconFile</key><string>icono</string>
<key>LSMinimumSystemVersion</key><string>14.0</string><key>NSHighResolutionCapable</key><true/>
</dict></plist>
P
[ -f icono.icns ] && cp icono.icns "$APP/Contents/Resources/"
codesign --force -s - "$APP" 2>/dev/null; echo "lista: $PWD/$APP"

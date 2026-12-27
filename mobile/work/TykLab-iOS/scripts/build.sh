#!/bin/bash
set -euo pipefail
export PATH="/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
cd "$(dirname "$0")/.."
ROOT="$PWD"
mkdir -p dist
TEAM="${TEAM_ID:-$(security find-certificate -c 'Apple Development' -p | openssl x509 -noout -subject | sed -E 's/.*OU ?= ?([A-Z0-9]+).*/\1/')}"
[[ "$TEAM" =~ ^[A-Z0-9]{10}$ ]] || { echo 'Set TEAM_ID'; exit 2; }
ID="com.denisshishkov.tyklab"
VERSION="${MARKETING_VERSION:-1.0}"
NUMBER="${BUILD_NUMBER:-20}"
[[ "$NUMBER" =~ ^[0-9]+$ && "$VERSION" =~ ^[0-9.]+$ ]] || exit 2
out="$ROOT/dist/$VERSION-$NUMBER"
mkdir -p "$out"
archive="$out/TykLab.xcarchive"
auth=()
if [[ -n "${ASC_KEY_PATH:-}" ]]; then
  auth=(-authenticationKeyPath "$ASC_KEY_PATH" -authenticationKeyID "$ASC_KEY_ID" -authenticationKeyIssuerID "$ASC_ISSUER_ID")
fi
case "${1:-device}" in
  device|archive)
    extra=(build)
    app="$ROOT/dist/build/Build/Products/Release-iphoneos/TykLab.app"
    if [[ "${1:-device}" == archive ]]; then
      extra=(-archivePath "$archive" archive)
      app="$archive/Products/Applications/TykLab.app"
    fi
    xcodebuild -project TykLab.xcodeproj -scheme TykLab -configuration Release \
      -derivedDataPath "$ROOT/dist/build" -destination 'generic/platform=iOS' \
      -allowProvisioningUpdates ${auth[@]+"${auth[@]}"} DEVELOPMENT_TEAM="$TEAM" \
      MARKETING_VERSION="$VERSION" CURRENT_PROJECT_VERSION="$NUMBER" \
      CODE_SIGN_STYLE=Automatic CODE_SIGN_IDENTITY="Apple Development" \
      COMPILER_INDEX_STORE_ENABLE=NO "${extra[@]}"
    codesign --verify --deep --strict "$app"
    test -s "$app/Laboratory/Lab.html"
    test -s "$app/Laboratory/simulation.js"
    test "$(plutil -extract CFBundleIdentifier raw "$app/Info.plist")" = "$ID"
    test "$(plutil -extract CFBundleVersion raw "$app/Info.plist")" = "$NUMBER"
    if [[ "${1:-device}" == device && -n "${DEVICE:-}" ]]; then
      xcrun devicectl device install app --device "$DEVICE" "$app"
    fi
    ;;
  export|upload)
    dst="$1"
    plist="$out/options.plist"
    plutil -create xml1 "$plist"
    plutil -insert method -string app-store-connect "$plist"
    plutil -insert teamID -string "$TEAM" "$plist"
    plutil -insert destination -string "$dst" "$plist"
    plutil -insert signingStyle -string automatic "$plist"
    plutil -insert manageAppVersionAndBuildNumber -bool NO "$plist"
    plutil -insert uploadSymbols -bool YES "$plist"
    xcodebuild -exportArchive -archivePath "$archive" -exportPath "$out/$dst" \
      -exportOptionsPlist "$plist" -allowProvisioningUpdates ${auth[@]+"${auth[@]}"}
    ;;
  *) echo "Use device, archive, export or upload"; exit 2;;
esac

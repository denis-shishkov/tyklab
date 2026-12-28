#!/usr/bin/env bash
# Install only public files into the existing nginx webroot. Do not copy any keys here.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ACME_DIR:?}"
dst="$ACME_DIR/tyklab-app"
install -d -m 755 "$dst"
install_public(){
    local tmp
    tmp=$(mktemp "$dst/.update-XXXXXX")
    install -m 644 "$1" "$tmp"
    mv -f "$tmp" "$dst/$2"
}
if [[ $# == 3 ]]; then
    [[ $(sha256sum "$2" | cut -d' ' -f1) == b761dcedab994078232230409dda49919b6d66dce8674575fd17f2ab9b2ea066 ]] || { echo 'Unexpected pilot APK hash' >&2; exit 1; }
    [[ $(sha256sum "$3" | cut -d' ' -f1) == d2ec0e5022947dacea285de849d8e7242853dfbbc05950df1d74f765ad22341d ]] || { echo 'Unexpected lessons hash' >&2; exit 1; }
elif [[ $# != 0 && $# != 1 ]]; then
    echo 'Usage: android.sh [offline.apk [pilot.apk lessons.html]]' >&2; exit 1
fi
if [[ $# -ge 1 ]]; then
    actual=$(sha256sum "$1" | cut -d' ' -f1)
    [[ "$actual" == 8ff458d3c0d45d878ffea2eb05f6814a79f1b5366932bf29c3ea8e16a8ddce0f ]] || { echo 'Unexpected APK hash' >&2; exit 1; }
    install_public "$1" tyklab.apk
fi
if [[ $# == 3 ]]; then
    install_public "$2" five.apk
    install_public "$3" five-lab.html
fi
test -s "$dst/tyklab.apk"
install_public mobile/releases/20/a30.png lamps.png
install_public deploy/android/five.html five.html
for name in lab.png privacy.html android.html; do install_public "deploy/android/$name" "$name"; done

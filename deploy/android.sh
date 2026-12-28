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
    [[ $(sha256sum "$2" | cut -d' ' -f1) == 8c2b56f5f597f4b8b48529f2ca5d289a9f9904e5b3d25994e50dc24db88f4b25 ]] || { echo 'Unexpected pilot APK hash' >&2; exit 1; }
    [[ $(sha256sum "$3" | cut -d' ' -f1) == cc1a4eaa1f205d6c935a15448088d09a04d272c68e7df4d97717e649c9d4e518 ]] || { echo 'Unexpected lessons hash' >&2; exit 1; }
elif [[ $# != 0 && $# != 1 ]]; then
    echo 'Usage: android.sh [offline.apk [pilot.apk lessons.html]]' >&2; exit 1
fi
if [[ $# -ge 1 ]]; then
    actual=$(sha256sum "$1" | cut -d' ' -f1)
    [[ "$actual" == fa029b42902dd080c46d6cf63dbb923570dcccee4a340373e6df9e5da3e2a7d7 ]] || { echo 'Unexpected APK hash' >&2; exit 1; }
    install_public "$1" tyklab.apk
fi
if [[ $# == 3 ]]; then
    install_public "$2" five.apk
    install_public "$3" five-lab.html
fi
test -s "$dst/tyklab.apk"
install_public statistics.js statistics.js
install_public deploy/android/visit.html visit.html
install_public mobile/releases/20/a30.png lamps.png
install_public mobile/releases/21/a28.png rheostat.png
install_public deploy/android/five.html five.html
for name in lab.png privacy.html android.html; do install_public "deploy/android/$name" "$name"; done

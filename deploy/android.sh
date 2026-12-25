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
if [[ $# == 1 ]]; then
    actual=$(sha256sum "$1" | cut -d' ' -f1)
    [[ "$actual" == 474583794dd13191545b4eb9626251e7efd1a7be4bfa3dae5611890090eda3f6 ]] || { echo 'Unexpected APK hash' >&2; exit 1; }
    install_public "$1" tyklab.apk
fi
test -s "$dst/tyklab.apk"
for name in lab.png privacy.html android.html; do install_public "deploy/android/$name" "$name"; done

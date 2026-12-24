#!/usr/bin/env bash
# The edge is an existing nginx container. This script owns just tyklab.conf.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${EDGE_CONTAINER:?}" "${CONF_DIR:?}" "${LE_DIR:?}" "${ACME_DIR:?}" "${SITE_IP:?}"
exec 9>/run/lock/tyklab-tls.lock
flock -n 9 || exit 0
conf="$CONF_DIR/tyklab.conf"
cert="$LE_DIR/live/tyklab.ru/fullchain.pem"
stamp="$(pwd)/../tls-applied"
edge(){ docker exec "$EDGE_CONTAINER" nginx "$@"; }
install_site(){
    local source="$1" old tmp
    if [[ -f "$conf" ]] && cmp -s "$source" "$conf"; then return; fi
    old=$(mktemp)
    tmp=$(mktemp "$CONF_DIR/.tyklab.XXXXXX")
    if [[ -f "$conf" ]]; then cp "$conf" "$old"; fi
    install -m 0644 "$source" "$tmp"
    mv -f "$tmp" "$conf"
    if ! edge -t || ! edge -s reload; then
        if [[ -s "$old" ]]; then install -m 0644 "$old" "$conf"; else rm -f "$conf"; fi
        rm -f "$old"; return 1
    fi
    rm -f "$old"
}
if [[ ! -s "$cert" ]]; then
    install_site deploy/http.conf
    if [[ "${1:-}" == "--prepare" ]]; then exit 0; fi
    for host in tyklab.ru www.tyklab.ru; do
        if ! dig +time=3 +tries=1 +short @"${DNS_CHECK:-1.1.1.1}" "$host" A | grep -Fxq "$SITE_IP"; then
            echo "Waiting for DNS: $host"; exit 0
        fi
    done
    # Back off after any unsuccessful issuance attempt.
    attempt="$(pwd)/../tls-request"
    if [[ -e "$attempt" ]] && find "$attempt" -mmin -30 | grep -q .; then exit 0; fi
    touch "$attempt"
    docker compose --profile tls run --rm --no-deps certbot certonly --non-interactive --agree-tos \
      --register-unsafely-without-email --webroot -w /var/www/certbot --cert-name tyklab.ru -d tyklab.ru -d www.tyklab.ru
elif ! openssl x509 -in "$cert" -checkend 2419200 -noout >/dev/null; then
    docker compose --profile tls run --rm --no-deps certbot renew --cert-name tyklab.ru --webroot -w /var/www/certbot --quiet --no-random-sleep-on-renew
fi
test -s "$cert"
fingerprint=$(sha256sum "$cert" | cut -d' ' -f1)
if ! cmp -s deploy/https.conf "$conf"; then
    install_site deploy/https.conf
elif [[ ! -e "$stamp" ]] || [[ "$(cat "$stamp")" != "$fingerprint" ]]; then
    edge -t && edge -s reload || exit 1
fi
printf '%s\n' "$fingerprint" > "$stamp"


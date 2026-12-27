#!/bin/sh
set -eu
umask 077
: "${MCP_PROJECT:?set absolute path to approved DJALKA JSON}"
[ -f "$MCP_PROJECT" ] || exit 1
export MCP_PROJECT
dir="${HOME}/.config/djalka-design"
mkdir -p "$dir"
chmod 700 "$dir"
export MCP_TOKEN_FILE="$dir/token" MCP_CERT="$dir/localhost.pem" MCP_KEY="$dir/localhost.key"
if ! test -s "$MCP_TOKEN_FILE"; then openssl rand -hex 32 >"$MCP_TOKEN_FILE"; fi
if ! test -s "$MCP_CERT" || ! openssl x509 -in "$MCP_CERT" -checkend 86400 -noout >/dev/null; then
 openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -days 90 -nodes -subj '/CN=localhost' -addext 'subjectAltName=IP:127.0.0.1,DNS:localhost' -keyout "$MCP_KEY" -out "$MCP_CERT"
fi
exec node "$(dirname "$0")/mcp.mjs"

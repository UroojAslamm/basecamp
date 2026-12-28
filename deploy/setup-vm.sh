#!/usr/bin/env bash
# One-time setup of the VM that hosts BaseCamp. Safe to run again.
#
#   sudo bash setup-vm.sh                 set up, or update an earlier setup
#   sudo bash setup-vm.sh --rotate-key    also replace the GitHub deploy key
#
# If a container owns ports 80 and 443, let that proxy serve the site:
#   sudo PROXY=external BIND=172.17.0.1 bash setup-vm.sh
# The app then listens on the Docker bridge address, and the script leaves the
# web server alone. Add the site to the proxy yourself. Later runs remember both.
#
# It adds a Node.js copy, a receive script, a systemd service, a deploy user and one
# site in your web server (Caddy or nginx). It does not touch other sites or services.
set -euo pipefail

DOMAIN="${DOMAIN:-basecamp.uroojaslam.me}"
# Settings of an earlier run stay, unless given again.
saved() { sed -n "s/^$1=//p" /etc/basecamp/deploy.conf 2>/dev/null || true; }
PORT="${PORT:-$(saved PORT)}"
PORT="${PORT:-3100}"
BIND="${BIND:-$(saved BIND)}"
BIND="${BIND:-127.0.0.1}"
PROXY="${PROXY:-$(saved PROXY)}"
NODE_LINE="latest-v24.x"
ROOT=/srv/basecamp
NODE_DIR=/opt/basecamp-node
DEPLOY_USER=basecamp-deploy
DEPLOY_HOME=/home/$DEPLOY_USER

say()  { printf '\n==> %s\n' "$*"; }
warn() { printf '\nWARNING: %s\n' "$*" >&2; }
die()  { printf '\nERROR: %s\n' "$*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || die "Run this with sudo."
command -v systemctl >/dev/null || die "This script needs a Linux system with systemd."
rotate=no
case "${1:-}" in
  "") ;;
  --rotate-key) rotate=yes ;;
  *) die "Unknown option: $1" ;;
esac
for tool in curl tar xz ssh-keygen sudo ss flock sha256sum; do
  command -v "$tool" >/dev/null || die "Missing '$tool'. Install it, then run this again."
done

port_owner() { ss -ltnpH "sport = :$1" 2>/dev/null | grep -oE '\(\("[^"]+' | head -1 | cut -c4- || true; }

case "$PROXY" in
  "") [ "$BIND" = 127.0.0.1 ] || die "BIND is only for PROXY=external." ;;
  external)
    [[ "$BIND" =~ ^(127\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)[0-9.]+$ ]] || die "BIND must be a private address." ;;
  *) die "PROXY can only be 'external'." ;;
esac

# Decide on the web server before changing anything.
owner80=$(port_owner 80)
owner443=$(port_owner 443)
web=""
[ "$PROXY" != external ] || { web=external; owner80=""; owner443=""; }
for owner in "$owner80" "$owner443"; do
  case "$owner" in
    "") ;;
    caddy) web=caddy ;;
    nginx) web=nginx ;;
    *) die "'$owner' already uses port 80 or 443. Point it at 127.0.0.1:$PORT for $DOMAIN yourself, or tell Claude what it is. Nothing was changed." ;;
  esac
done
if [ "$(port_owner "$PORT")" != "" ] && ! systemctl is-active --quiet basecamp; then
  die "Port $PORT is already in use. Run again with another one, for example: sudo PORT=3200 bash setup-vm.sh"
fi

# ── Node.js, kept apart from any Node already on the VM ─────────────────────
case "$(uname -m)" in
  x86_64) arch=x64 ;;
  aarch64 | arm64) arch=arm64 ;;
  *) die "Unsupported CPU: $(uname -m)" ;;
esac
say "Installing Node.js for $arch"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL "https://nodejs.org/dist/$NODE_LINE/SHASUMS256.txt" -o "$tmp/sums"
archive=$(grep -oE "node-v[0-9.]+-linux-$arch\.tar\.xz" "$tmp/sums" | head -1)
[ -n "$archive" ] || die "Could not find a Node.js download for $arch."
version=${archive#node-}
version=${version%%-*}
if [ "$("$NODE_DIR/bin/node" --version 2>/dev/null || true)" != "$version" ]; then
  curl -fsSL "https://nodejs.org/dist/$NODE_LINE/$archive" -o "$tmp/$archive"
  (cd "$tmp" && grep " $archive\$" sums | sha256sum -c --quiet -)
  rm -rf "$NODE_DIR.new"
  mkdir -p "$NODE_DIR.new/bin"
  tar -xJf "$tmp/$archive" -C "$NODE_DIR.new" --strip-components=1 --no-same-owner "${archive%.tar.xz}/bin/node"
  rm -rf "$NODE_DIR"
  mv "$NODE_DIR.new" "$NODE_DIR"
fi
"$NODE_DIR/bin/node" --version || die "Node.js does not start on this system."

# ── Deploy user: its key can only run the receive script ────────────────────
say "Creating the deploy user"
id "$DEPLOY_USER" >/dev/null 2>&1 || useradd --create-home --home-dir "$DEPLOY_HOME" --shell /bin/bash "$DEPLOY_USER"
usermod -p '*' "$DEPLOY_USER" # no password login, key login stays possible
install -d -m 755 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$ROOT" "$ROOT/releases"
install -d -m 755 -o root -g root /etc/basecamp
printf 'PORT=%s\nBIND=%s\nPROXY=%s\n' "$PORT" "$BIND" "$PROXY" > /etc/basecamp/deploy.conf
chmod 644 /etc/basecamp/deploy.conf

cat > /usr/local/bin/basecamp-receive <<'RECEIVE'
#!/usr/bin/env bash
# Runs for every connection made with the deploy key. Reads a release from standard input,
# starts it, and goes back to the previous release if the new one does not answer.
set -euo pipefail
umask 022
ROOT=/srv/basecamp
. /etc/basecamp/deploy.conf

commit="${SSH_ORIGINAL_COMMAND:-}"
[[ "$commit" =~ ^[0-9a-f]{40}$ ]] || { echo "Expected a commit id." >&2; exit 2; }

exec 9>"$ROOT/.lock"
flock -w 120 9 || { echo "Another deploy is still running." >&2; exit 1; }

name="$(date -u +%Y%m%d%H%M%S)-${commit:0:12}"
new="$ROOT/releases/$name"
previous="$(readlink "$ROOT/current" || true)"
[ -f "$ROOT/$previous/server.js" ] || previous=""
switched=no

point_to() {
  ln -sfn "$1" "$ROOT/current.tmp"
  mv -T "$ROOT/current.tmp" "$ROOT/current"
}
healthy() {
  for _ in $(seq 1 30); do
    if [ "$(curl -fsS --max-time 3 "http://$BIND:$PORT/release.txt" 2>/dev/null)" = "$1" ] &&
      curl -fsS --max-time 5 -o /dev/null "http://$BIND:$PORT/agent" 2>/dev/null; then
      return 0
    fi
    sleep 1
  done
  return 1
}
undo() {
  status=$?
  [ "$status" = 0 ] && return
  if [ "$switched" = yes ] && [ -n "$previous" ]; then
    echo "Going back to $previous" >&2
    point_to "$previous"
    sudo -n /usr/bin/systemctl restart basecamp || true
  elif [ "$switched" = yes ]; then
    rm -f "$ROOT/current"
  fi
  rm -rf "$new"
}
trap undo EXIT

mkdir "$new"
tar -xz --no-same-owner --no-same-permissions -C "$new"
[ -f "$new/server.js" ] || { echo "The release has no server.js." >&2; exit 1; }
[ "$(cat "$new/public/release.txt")" = "$commit" ] || { echo "The release does not match the commit." >&2; exit 1; }

switched=yes
point_to "releases/$name"
sudo -n /usr/bin/systemctl restart basecamp
healthy "$commit" || { echo "The new release did not answer." >&2; exit 1; }
echo "Now running $commit"

# Keep the newest three releases.
ls -1 "$ROOT/releases" | sort -r | tail -n +4 | while read -r old; do
  [ "releases/$old" = "$(readlink "$ROOT/current")" ] || rm -rf "$ROOT/releases/${old:?}"
done
RECEIVE
chmod 755 /usr/local/bin/basecamp-receive

echo "$DEPLOY_USER ALL=(root) NOPASSWD: /usr/bin/systemctl restart basecamp" > "$tmp/sudoers"
visudo -cf "$tmp/sudoers" >/dev/null
install -m 440 -o root -g root "$tmp/sudoers" /etc/sudoers.d/basecamp-deploy

# The home folder and key file belong to root, so a deploy cannot change them.
chown root:root "$DEPLOY_HOME"
chmod 755 "$DEPLOY_HOME"
install -d -m 755 -o root -g root "$DEPLOY_HOME/.ssh"
new_key=no
if [ "$rotate" = yes ] || [ ! -s "$DEPLOY_HOME/.ssh/authorized_keys" ]; then
  ssh-keygen -q -t ed25519 -N "" -C basecamp-github-deploy -f "$tmp/key"
  printf 'restrict,command="/usr/local/bin/basecamp-receive" %s\n' "$(cat "$tmp/key.pub")" > "$DEPLOY_HOME/.ssh/authorized_keys"
  new_key=yes
fi
chown root:root "$DEPLOY_HOME/.ssh/authorized_keys"
chmod 644 "$DEPLOY_HOME/.ssh/authorized_keys"

# ── Service: runs as a throwaway user that cannot write to disk ─────────────
say "Creating the service"
cat > /etc/systemd/system/basecamp.service <<UNIT
[Unit]
Description=BaseCamp web app
After=network-online.target docker.service
Wants=network-online.target
ConditionPathExists=$ROOT/current/server.js
# A Docker bridge address may appear a little after boot, so keep trying.
StartLimitIntervalSec=0

[Service]
DynamicUser=yes
WorkingDirectory=$ROOT/current
Environment=NODE_ENV=production PORT=$PORT HOSTNAME=$BIND NEXT_TELEMETRY_DISABLED=1
ExecStart=$NODE_DIR/bin/node server.js
Restart=always
RestartSec=2
MemoryMax=512M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectControlGroups=yes

[Install]
WantedBy=multi-user.target
UNIT
command -v restorecon >/dev/null && restorecon -RF "$NODE_DIR" "$ROOT" "$DEPLOY_HOME" /usr/local/bin/basecamp-receive || true
systemctl daemon-reload
systemctl enable basecamp >/dev/null 2>&1
if [ -e "$ROOT/current/server.js" ]; then systemctl restart basecamp; fi

# ── Web server ──────────────────────────────────────────────────────────────
if [ -z "$web" ]; then
  if systemctl is-enabled --quiet nginx 2>/dev/null; then
    die "nginx is installed but not running. Start it (or disable it), then run this again."
  fi
  if ! command -v caddy >/dev/null; then
    say "Installing Caddy"
    if command -v apt-get >/dev/null; then
      apt-get update -q
      DEBIAN_FRONTEND=noninteractive apt-get install -y -q caddy || die "Caddy is not in this system's packages. Install it from https://caddyserver.com/docs/install, then run this again."
    else
      die "Install Caddy from https://caddyserver.com/docs/install, then run this again."
    fi
  fi
  web=caddy
fi

[ "$web" = external ] || say "Adding $DOMAIN to $web"
if [ "$web" = external ]; then
  say "Leaving the web server alone. Point your proxy at $BIND:$PORT for $DOMAIN."
elif [ "$web" = caddy ]; then
  file=/etc/caddy/Caddyfile
  [ -f "$file" ] || die "Caddy does not use $file here. Add this site to its config: $DOMAIN { reverse_proxy 127.0.0.1:$PORT }"
  if grep -qF "$DOMAIN" "$file"; then
    echo "$DOMAIN is already in $file, so it was left as it is."
  else
    cp -p "$file" "$file.before-basecamp"
    printf '\n%s {\n\tencode zstd gzip\n\treverse_proxy 127.0.0.1:%s\n}\n' "$DOMAIN" "$PORT" >> "$file"
    if ! caddy validate --config "$file" --adapter caddyfile >"$tmp/caddy.log" 2>&1; then
      cat "$tmp/caddy.log" >&2
      cp -p "$file.before-basecamp" "$file"
      die "Caddy rejected the new config, so the old one was put back."
    fi
  fi
  systemctl enable caddy >/dev/null 2>&1 || true
  systemctl reload-or-restart caddy
else
  file=/etc/nginx/conf.d/basecamp.conf
  if [ -e "$file" ] || grep -rqsF "$DOMAIN" /etc/nginx/conf.d /etc/nginx/sites-enabled; then
    echo "$DOMAIN is already in the nginx config, so it was left as it is."
  else
    cat > "$file" <<NGINX
server {
    listen 80;
    server_name $DOMAIN;
    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
NGINX
    if ! nginx -t; then
      rm -f "$file"
      die "nginx rejected the new config, so it was removed."
    fi
  fi
  if command -v setsebool >/dev/null; then setsebool -P httpd_can_network_connect 1 || true; fi
  systemctl reload nginx
fi

# ── Firewall on the VM (Oracle's own firewall is separate) ──────────────────
[ "$web" = external ] || say "Opening ports 80 and 443 on the VM"
if [ "$web" = external ]; then
  # Only containers on this machine may reach the app's port.
  say "Letting containers reach $BIND:$PORT"
  if command -v iptables >/dev/null && iptables -S INPUT | grep -qE 'REJECT|DROP'; then
    rule="INPUT -s 172.16.0.0/12 -d $BIND/32 -p tcp -m tcp --dport $PORT -j ACCEPT"
    # shellcheck disable=SC2086
    iptables -C $rule 2>/dev/null || iptables -I $rule
    rules=/etc/iptables/rules.v4
    if [ -f "$rules" ] && ! grep -qF -- "-A $rule" "$rules"; then
      [ -f "$rules.before-basecamp" ] || cp -p "$rules" "$rules.before-basecamp"
      sed -i "0,/^-A INPUT .*-j \(REJECT\|DROP\)/s||-A $rule\n&|" "$rules"
    fi
  fi
elif systemctl is-active --quiet firewalld; then
  firewall-cmd --permanent --add-service=http --add-service=https >/dev/null
  firewall-cmd --reload >/dev/null
elif command -v ufw >/dev/null && ufw status | grep -q '^Status: active'; then
  ufw allow 80/tcp >/dev/null
  ufw allow 443/tcp >/dev/null
elif command -v iptables >/dev/null && iptables -S INPUT | grep -qE 'REJECT|DROP'; then
  # Oracle's Ubuntu images reject everything except SSH by default.
  for port in 80 443; do
    rule="INPUT -p tcp -m state --state NEW -m tcp --dport $port -j ACCEPT"
    # shellcheck disable=SC2086
    iptables -C $rule 2>/dev/null || iptables -I $rule
    rules=/etc/iptables/rules.v4
    if [ -f "$rules" ] && ! grep -qE -- "--dport $port .*ACCEPT" "$rules"; then
      [ -f "$rules.before-basecamp" ] || cp -p "$rules" "$rules.before-basecamp"
      sed -i "0,/^-A INPUT .*-j \(REJECT\|DROP\)/s//-A $rule\n&/" "$rules"
    fi
  done
else
  echo "No active firewall found on the VM."
fi

# ── What to put in GitHub ───────────────────────────────────────────────────
say "Setup finished. Add these repository secrets in GitHub:"
echo "    Settings > Secrets and variables > Actions > New repository secret"
printf '\n--- DEPLOY_HOST\nThe public IP address of this VM (shown in the Oracle console)\n'
printf '\n--- DEPLOY_KNOWN_HOSTS\nbasecamp-vm %s\n' "$(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)"
if [ "$new_key" = yes ]; then
  printf '\n--- DEPLOY_SSH_KEY (secret: shown once, not saved on this VM)\n'
  cat "$tmp/key"
else
  printf '\n--- DEPLOY_SSH_KEY\nUnchanged. To replace it, run: sudo bash setup-vm.sh --rotate-key\n'
fi
if [ "$web" = nginx ]; then
  printf '\nnginx has no HTTPS for this site yet. Once DNS works, run:\n    sudo certbot --nginx -d %s\n' "$DOMAIN"
fi

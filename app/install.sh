#!/usr/bin/env bash
# Adds "frith blog" to the app menu for this user. Run again after moving the repo.
set -euo pipefail
DIR="$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)"
SHARE="${XDG_DATA_HOME:-$HOME/.local/share}"

install -Dm644 "$DIR/public/icon-512.png" "$SHARE/icons/hicolor/512x512/apps/frith-blog.png"
install -Dm644 "$DIR/public/icon-192.png" "$SHARE/icons/hicolor/192x192/apps/frith-blog.png"
install -Dm644 "$DIR/public/favicon.svg" "$SHARE/icons/hicolor/scalable/apps/frith-blog.svg"
chmod +x "$DIR/app/frith-blog"

install -Dm644 /dev/stdin "$SHARE/applications/eu.frith.blog.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=frith blog
GenericName=Blog editor
Comment=Write and publish posts on frith.eu
Exec="$DIR/app/frith-blog"
Icon=frith-blog
Terminal=false
Categories=Utility;TextEditor;
Keywords=blog;frith;write;posts;publish;
StartupWMClass=frith-blog
StartupNotify=true
Actions=stop;

[Desktop Action stop]
Name=Stop the app
Exec=systemctl --user stop frith-blog-app
DESKTOP

update-desktop-database -q "$SHARE/applications" 2>/dev/null || true
gtk-update-icon-cache -q -t "$SHARE/icons/hicolor" 2>/dev/null || true
echo "Added \"frith blog\" to the app menu."

#!/usr/bin/env bash
# Abre la app compilada en un iPhone y un iPad simulados y saca las pantallas de la ficha de App Store.
# Uso: pantallas-iphone.sh ruta/doce.app
set -euo pipefail
app="$1"
id=io.github.diegofranciscog.doce
mkdir -p pantallas

# Los tamaños que pide App Store Connect: 1206 x 2622 en iPhone y 2064 x 2752 en iPad.
for kind in "iPhone 1[678] Pro \(" "iPad Pro 13"; do
  device=$(xcrun simctl list devices available | grep -E "$kind" | tail -1 | grep -oE '[0-9A-F-]{36}')
  name=$([[ $kind == iPad* ]] && echo ipad || echo iphone)
  xcrun simctl boot "$device"
  xcrun simctl bootstatus "$device" -b
  xcrun simctl status_bar "$device" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
  xcrun simctl install "$device" "$app"
  xcrun simctl launch "$device" "$id"
  sleep 12
  n=1
  for path in "" jugada fallos reglas como-funciona; do
    [ -z "$path" ] || { xcrun simctl openurl "$device" "doce://$path"; sleep 6; }
    xcrun simctl io "$device" screenshot "pantallas/$name-$n-${path:-inicio}.png"
    n=$((n + 1))
  done
  xcrun simctl shutdown "$device"
done

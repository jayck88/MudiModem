#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
OUTPUT=${1:-"$ROOT/../MudiModem_1.2.5-zh.40_aarch64_cortex-a53.ipk"}
case "$OUTPUT" in
  /*) ;;
  *) OUTPUT="$(pwd)/$OUTPUT" ;;
esac
WORK=$(mktemp -d)
DATA="$WORK/data"
CONTROL="$WORK/control"
trap 'rm -rf "$WORK"' EXIT HUP INT TERM

mkdir -p "$DATA" "$CONTROL"

put() {
  source="$1"
  target="$2"
  mode="$3"
  mkdir -p "$DATA$(dirname "$target")"
  cp "$ROOT/$source" "$DATA$target"
  chmod "$mode" "$DATA$target"
}

put build/gl-sdk4-ui-mudimodem.common.js.gz /www/views/gl-sdk4-ui-mudimodem.common.js.gz 0644
put build/gl-sdk4-ui-mudimodem-tracking.common.js.gz /www/views/gl-sdk4-ui-mudimodem-tracking.common.js.gz 0644
put build/gl-sdk4-ui-mudimodem-console.common.js.gz /www/views/gl-sdk4-ui-mudimodem-console.common.js.gz 0644
put build/gl-sdk4-ui-mudimodem-speedtest.common.js.gz /www/views/gl-sdk4-ui-mudimodem-speedtest.common.js.gz 0644
put build/at-library.json.gz /www/mudimodem/at-library.json.gz 0644
put src/i18n/mudimodem-i18n.js /www/mudimodem/i18n.js 0644
put src/i18n/gl-sdk4-ui-mudimodem.en.json /www/i18n/gl-sdk4-ui-mudimodem.en.json 0644
put src/i18n/gl-sdk4-ui-mudimodem.zh-cn.json /www/i18n/gl-sdk4-ui-mudimodem.zh-cn.json 0644
put src/menu/mudimodem.json /usr/share/oui/menu.d/mudimodem.json 0644
put src/menu/mudimodem-tracking.json /usr/share/oui/menu.d/mudimodem-tracking.json 0644
put src/menu/mudimodem-speedtest.json /usr/share/oui/menu.d/mudimodem-speedtest.json 0644
put version.json /etc/mudimodem/version.json 0644

put tools/mudimodem-at.py /usr/lib/mudimodem/mudimodem-at.py 0644
put tools/mudimodem-lib /usr/lib/mudimodem/mudimodem-lib 0755
put tools/mudimodem-speedtest.py /usr/lib/mudimodem/mudimodem-speedtest.py 0755
put third_party/speedtest-go/v1.7.10/speedtest-go /usr/lib/mudimodem/speedtest-go 0755
put third_party/speedtest-go/v1.7.10/LICENSE /usr/share/licenses/mudimodem/speedtest-go-LICENSE 0644

put src/sbin/mudimodem-speedtestd /usr/sbin/mudimodem-speedtestd 0755
put src/etc/init.d/mudimodem-speedtestd /etc/init.d/mudimodem-speedtestd 0755
put src/sbin/mudimodem-revert /usr/sbin/mudimodem-revert 0755
put src/sbin/mudimodem-selfupdate /usr/sbin/mudimodem-selfupdate 0755
put src/validator/mudimodem.lua /usr/share/gl-validator.d/mudimodem.lua 0644
put src/rpc/mudimodem /usr/lib/oui-httpd/rpc/mudimodem 0644
put src/sbin/mudimodem-collectd /usr/sbin/mudimodem-collectd 0755
put src/etc/init.d/mudimodem-collectd /etc/init.d/mudimodem-collectd 0755

put src/sbin/glbattlimit /usr/bin/glbattlimit 0755
put src/hotplug/20-glbattlimit /etc/hotplug.d/i2c/20-glbattlimit 0755
put src/etc/init.d/glbattlimit /etc/init.d/glbattlimit 0755

put src/lcd/mudi.py /usr/bin/mudi.py 0755
put src/lcd/mudi-watch.py /usr/bin/mudi-watch.py 0755
put src/lcd/mudi.init /etc/init.d/mudi 0755
put src/lcd/mudi-watch.init /etc/init.d/mudi-watch 0755
put src/lcd/mudi.config /etc/config/mudi 0644

put packaging/ipk/mudimodem-lcd-deps /usr/sbin/mudimodem-lcd-deps 0755
put packaging/ipk/ipk-files.list /usr/share/mudimodem/ipk-files.list 0644

cp "$ROOT"/packaging/ipk/CONTROL/* "$CONTROL/"
chmod 0755 "$CONTROL/preinst" "$CONTROL/postinst" "$CONTROL/prerm" "$CONTROL/postrm"
chmod 0644 "$CONTROL/control" "$CONTROL/conffiles"

mkdir -p "$(dirname "$OUTPUT")"
rm -f "$OUTPUT"
case "$(tar --version 2>/dev/null | head -n 1)" in
  *GNU*) TAR_FLAGS="--format=ustar --owner=0 --group=0" ;;
  *)     TAR_FLAGS="--format ustar --uid 0 --gid 0 --uname root --gname root" ;;
esac
COPYFILE_DISABLE=1 tar $TAR_FLAGS -czf "$WORK/control.tar.gz" -C "$CONTROL" .
COPYFILE_DISABLE=1 tar $TAR_FLAGS -czf "$WORK/data.tar.gz" -C "$DATA" .
cp "$ROOT/packaging/ipk/debian-binary" "$WORK/debian-binary"
# GL firmware 4.8.5's opkg uses OpenWrt's current tar-gzip IPK container
# (debian-binary, data.tar.gz, control.tar.gz), rather than the older ar form.
(cd "$WORK" && COPYFILE_DISABLE=1 tar $TAR_FLAGS -czf "$OUTPUT" \
  ./debian-binary ./data.tar.gz ./control.tar.gz)

echo "$OUTPUT"

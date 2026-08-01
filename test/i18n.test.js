const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

function load(lang) {
  const saved = new Map();
  const document = {
    documentElement: { lang },
    body: { getAttribute() { return null; } },
    querySelectorAll() { return []; },
    querySelector() { return null; }
  };
  const window = {
    document,
    navigator: { language: "en-US" },
    requestAnimationFrame(fn) { fn(); },
    localStorage: {
      getItem(key) { return saved.has(key) ? saved.get(key) : null; },
      setItem(key, value) { saved.set(key, value); }
    }
  };
  const source = fs.readFileSync(path.join(__dirname, "../src/i18n/mudimodem-i18n.js"), "utf8");
  vm.runInNewContext(source, { window, document });
  return window.MudiModemI18n;
}

test("auto mode follows the GL page language", () => {
  const i18n = load("zh-CN");
  assert.equal(i18n.getMode(), "auto");
  assert.equal(i18n.getLanguage(), "zh-CN");
  assert.equal(i18n.t("Tracking"), "网络监控");
});

test("manual English and Chinese override auto detection", () => {
  const i18n = load("zh-CN");
  assert.equal(i18n.setMode("en"), true);
  assert.equal(i18n.getLanguage(), "en");
  assert.equal(i18n.t("Tracking"), "Tracking");
  assert.equal(i18n.setMode("zh-CN"), true);
  assert.equal(i18n.t("Couldn't read bands: timeout"), "无法读取频段：timeout");
});

test("switching to English restores menu text that was already rendered in Chinese", () => {
  const i18n = load("zh-CN");
  const node = { nodeType: 3, nodeValue: "Tracking" };
  i18n.translateNode(node);
  assert.equal(node.nodeValue, "网络监控");

  assert.equal(i18n.setMode("en"), true);
  i18n.translateNode(node);
  assert.equal(node.nodeValue, "Tracking");

  assert.equal(i18n.setMode("zh-CN"), true);
  i18n.translateNode(node);
  assert.equal(node.nodeValue, "网络监控");
});

test("invalid language mode is rejected", () => {
  const i18n = load("en");
  assert.equal(i18n.setMode("fr"), false);
  assert.equal(i18n.getMode(), "auto");
});

test("cell-lock guidance and status labels are translated", () => {
  const i18n = load("zh-CN");
  assert.equal(i18n.t("refresh"), "刷新");
  assert.equal(i18n.t("serving now"), "当前服务中");
  assert.equal(i18n.t("requires a scan"), "需要扫描");
  assert.equal(
    i18n.t("Pin the modem to the cell it is using now - the safest lock target."),
    "将 Modem 锁定到当前正在使用的小区——这是最安全的锁定目标。"
  );
  assert.match(
    i18n.t("5G SA exposes no neighbour list - only the serving cell is visible without a scan, and a scan takes the modem offline for up to ~10 minutes."),
    /^5G SA 不提供邻区列表/
  );
});

test("merged Vue text nodes translate their long guidance fragments", () => {
  const i18n = load("zh-CN");
  const recovery = "A kept cell lock lives in the modem's own NV (survives reboot, reflash and factory reset) " +
    "and in GL's store. Every lock made here auto-reverts in 60s unless you keep it, and the " +
    "watchdog fires even if this page is closed. If the router ever becomes unreachable over " +
    "the web, the ssh way back is: ssh root@<router> /usr/sbin/mudimodem-revert panic" +
    " - it unlocks both RATs, resets lock persistence, and restores the known-good bands.";
  const translatedRecovery = i18n.t(recovery);
  assert.match(translatedRecovery, /^保留后的小区锁定/);
  assert.match(translatedRecovery, /ssh root@<router> \/usr\/sbin\/mudimodem-revert panic/);
  assert.doesNotMatch(translatedRecovery, /Every lock made here/);

  const remote = "Remote sessions: applying a lock briefly re-registers the modem, which can drop a remote " +
    "(Tailscale / VPN) connection to this router for a few seconds. It reconnects on its own - if the request " +
    "seems to hang or fail, wait a moment; the lock likely applied and this page will offer to " +
    "keep or revert it once you're back.";
  const translatedRemote = i18n.t(remote);
  assert.match(translatedRemote, /^远程连接提示：/);
  assert.doesNotMatch(translatedRemote, /seems to hang/);
});

test("all bundled AT-library user-facing content has Chinese", () => {
  const i18n = load("zh-CN");
  const library = JSON.parse(fs.readFileSync(
    path.join(__dirname, "../src/at-library.snapshot.json"), "utf8"
  ));
  assert.equal(library.entries.length, 24);
  for (const entry of library.entries) {
    for (const field of ["cat", "title", "summary", "warn"]) {
      if (entry[field]) {
        assert.notEqual(i18n.t(entry[field]), entry[field], `${entry.id}.${field}`);
      }
    }
    for (const param of entry.params || []) {
      assert.notEqual(i18n.t(param.hint), param.hint, `${entry.id}.${param.name}.hint`);
    }
  }
  assert.equal(i18n.t("Sharp edge."), "高风险操作。");
  assert.equal(i18n.t("24 commands"), "24 条命令");
});

test("band-state legend keeps policy and selection meanings distinct", () => {
  const i18n = load("zh-CN");
  assert.equal(i18n.t("Config"), "电池");
  assert.equal(i18n.t("which radios the modem may use"), "Modem 可使用的网络制式");
  assert.equal(i18n.t("allowed"), "已启用");
  assert.equal(i18n.t("permitted, not selected"), "运营商允许，但未启用");
  assert.equal(i18n.t("blocked by policy"), "运营商策略禁止");
  assert.equal(i18n.t("ring = serving now"), "圆环 = 当前正在使用");
  assert.equal(
    i18n.t("18 supported / 6 permitted / 6 active"),
    "支持 18 个 / 运营商允许 6 个 / 实际可用 6 个"
  );
});

test("LCD page options and takeover guidance are translated", () => {
  const i18n = load("zh-CN");
  assert.equal(i18n.t("Keep screen on while charging"), "充电时保持亮屏");
  assert.equal(
    i18n.t("When disabled, the screen timeout also applies while external power is connected."),
    "关闭后，即使接入外部电源也会按设定时间息屏。"
  );
  assert.equal(i18n.t("Signal"), "蜂窝信号");
  assert.equal(i18n.t("WiFi"), "无线网络");
  assert.equal(i18n.t("Ethernet"), "以太网");
  assert.equal(i18n.t("10m"), "10 分钟");
  assert.match(
    i18n.t("Enabling takes over the front panel from GL's stock screen. Long-press the panel (~1.6s) to toggle back and forth. GL screen needs to be loaded from scratch, will take a couple of seconds to appear."),
    /^启用后，MudiModem 将接管/
  );
});

test("speedtest schedule uses complete Chinese phrases", () => {
  const i18n = load("zh-CN");
  assert.equal(i18n.t("Every 30 min"), "每隔 30 分钟");
  assert.equal(i18n.t("Every 6 hours"), "每隔 6 小时");
  assert.equal(i18n.t("Every 24 hours"), "每隔 24 小时");
});

test("global Modem label and lock badges have Chinese labels", () => {
  const i18n = load("zh-CN");
  assert.equal(i18n.t("Modem"), "蜂窝网络");
  assert.equal(i18n.t("🔓 Unlocked"), "🔓 未锁定");
  assert.equal(i18n.t("🔒 Locked"), "🔒 已锁定");
});

test("reactive Vue text-node reuse adopts new source instead of restoring stale text", () => {
  const i18n = load("zh-CN");
  const node = { nodeType: 3, nodeValue: "requires a scan" };
  i18n.translateNode(node);
  assert.equal(node.nodeValue, "需要扫描");

  // Vue reuses the same DOM Text object when scan.running flips true.
  node.nodeValue = "Scanning... the modem is offline until this finishes (up to ~10 minutes). Watch the strip.";
  i18n.translateNode(node);
  assert.match(node.nodeValue, /^正在扫描/);
  assert.doesNotMatch(node.nodeValue, /需要扫描/);

  // The same node can then move to an error state without being reverted.
  node.nodeValue = "Scan failed: modem busy";
  i18n.translateNode(node);
  assert.equal(node.nodeValue, "扫描失败：modem busy");
});

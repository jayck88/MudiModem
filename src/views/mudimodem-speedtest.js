// MudiModem — Speedtest tab. A hidden /mudimodem-speedtest route, loaded the
// same way as Tracking: eval()'d by GL's SPA (module.exports = {...}), and
// lazy-loaded + embedded by the main page's "Speedtest" tab (props.embedded
// drops the "← Modem" breadcrumb since the tab bar is already visible).
//
// The test itself runs device-side (tools/mudimodem-speedtest.py, spawned
// detached by mudimodem.run_speedtest because a fixed-size download+upload+
// latency test takes ~10-20s -- too long for one $rpcRequest). This page
// polls mudimodem.get_speedtest_status roughly once a second while a test is
// in flight, then refetches history. Results persist in /etc/mudimodem (NOT
// /tmp, unlike the RF-history telemetry) so they survive a normal reboot.
//
// Vue is runtime-only here too: render(h) only, never template:.
module.exports = (function () {
  "use strict";

  var IFACES = [["cellular", "Cellular"], ["wired", "Wired WAN"]];
  var ENGINES = [["cloudflare", "Quick test · Cloudflare"],
    ["speedtest-net", "Full test · Speedtest.net"]];
  var INTERVALS = [[1800, "30 min"], [3600, "1 hour"], [7200, "2 hours"],
    [21600, "6 hours"], [43200, "12 hours"], [86400, "24 hours"]];
  var PHASE_TEXT = { download: "Testing download…", upload: "Testing upload…",
    latency: "Testing latency…", speedtestnet: "Running Speedtest.net full test…" };
  function ifaceLabel(id) {
    for (var i = 0; i < IFACES.length; i++) if (IFACES[i][0] === id) return IFACES[i][1];
    return "—";
  }
  function engineLabel(id) {
    for (var i = 0; i < ENGINES.length; i++) if (ENGINES[i][0] === id) return ENGINES[i][1];
    return id === "speedtest-net" ? "Full test · Speedtest.net" : "Quick test · Cloudflare";
  }
  function signalQuality(metric, value) {
    if (value === undefined || value === null || value === "" ||
        !isFinite(Number(value))) return "none";
    var v = Number(value);
    if ((metric === "rsrp" || metric === "rsrq") && v === 0) return "none";
    if (metric === "rsrp") return v >= -90 ? "good" : (v >= -100 ? "average" : "poor");
    if (metric === "sinr") return v >= 13 ? "good" : (v >= 5 ? "average" : "poor");
    if (metric === "rsrq") return v >= -10 ? "good" : (v >= -15 ? "average" : "poor");
    return "none";
  }
  function signalColor(q) {
    return ({ poor: "var(--error)", average: "var(--warning)",
      good: "var(--success)", none: "var(--text-hint)" })[q];
  }
  // Shared label+value rows for a result record `r` -- used by both the
  // graph's hover tooltip and the latest-result panel, so the field list and
  // formatting (units, band prefix, — for null) live in exactly one place.
  function resultDetailRows(r) {
    var rows = [
      ["Test engine", engineLabel(r.engine || "cloudflare")],
      ["Latency", r.latency_ms == null ? "—" : r.latency_ms + " ms (±" + (r.jitter_ms == null ? "—" : r.jitter_ms) + ")"],
      ["Carrier", (r.carrier || "—") + " · SIM " + (r.slot == null ? "—" : r.slot)],
      ["Band", r.band == null ? "—" : (r.mode && /NR5G/.test(r.mode) ? "n" : "B") + r.band],
      ["Cell", r.cell_id == null ? "—" : r.cell_id],
      ["RSRP", r.rsrp == null ? "—" : r.rsrp + " dBm", signalQuality("rsrp", r.rsrp)],
      ["SINR", r.sinr == null ? "—" : r.sinr + " dB", signalQuality("sinr", r.sinr)],
      ["RSRQ", r.rsrq == null ? "—" : r.rsrq + " dB", signalQuality("rsrq", r.rsrq)]
    ];
    if ((r.engine || "cloudflare") === "speedtest-net") {
      rows.splice(2, 0, ["Test server",
        [r.server_sponsor, r.server_name, r.server_country].filter(Boolean).join(" · ") || "—"]);
    }
    return rows;
  }

  var component = {
    name: "mudimodem-speedtest",
    props: { embedded: { type: Boolean, default: false } },

    data: function () {
      return {
        styleId: "mms-css",
        results: [], resultsLoading: true, resultsErr: "",
        ifaces: null, ifacesErr: "",
        runIface: "cellular",
        runEngine: "cloudflare",
        filterIface: "cellular",
        filterEngine: "all",
        status: { running: false },
        lastResult: null,
        statusPoll: null,
        schedule: null, scheduleErr: "", scheduleSaving: false,
        cursor: null, pinned: null, width: 900,
        stopped: false
      };
    },

    computed: {
      filtered: function () {
        var f = this.filterIface, e = this.filterEngine;
        return this.results.filter(function (r) {
          return r.iface === f && (e === "all" || (r.engine || "cloudflare") === e);
        });
      }
    },

    created: function () { this.injectStyle(); },
    mounted: function () {
      var self = this;
      if (typeof window === "undefined") return;
      this.stopped = false;
      this.loadI18n();
      this.measure();
      this._onResize = function () { self.measure(); };
      window.addEventListener("resize", this._onResize);
      this.fetchInterfaces();
      this.fetchHistory();
      this.fetchSchedule();
      this.fetchStatus(true);
    },
    beforeDestroy: function () {
      this.stopped = true;
      if (this.statusPoll) clearInterval(this.statusPoll);
      this.statusPoll = null;
      if (typeof window !== "undefined" && this._onResize) window.removeEventListener("resize", this._onResize);
    },

    methods: {
      loadI18n: function () {
        if (typeof window === "undefined" || typeof document === "undefined") return;
        if (window.MudiModemI18n) { window.MudiModemI18n.start(); return; }
        if (document.getElementById("mudimodem-i18n-script")) return;
        var script = document.createElement("script");
        script.id = "mudimodem-i18n-script";
        script.src = "/mudimodem/i18n.js?_t=" + Date.now();
        script.async = true;
        document.head.appendChild(script);
      },
      measure: function () {
        if (this.$refs && this.$refs.graph && this.$refs.graph.clientWidth)
          this.width = this.$refs.graph.clientWidth;
      },
      rpc: function (method, params) {
        if (typeof window === "undefined" || !window.$rpcRequest) return Promise.reject(new Error("RPC unavailable"));
        return window.$rpcRequest("call", ["sid", "mudimodem", method, params || {}]);
      },
      fetchInterfaces: function () {
        var self = this;
        this.rpc("get_speedtest_interfaces", {})
          .then(function (r) { self.ifaces = r; self.ifacesErr = ""; })
          .catch(function (e) { self.ifacesErr = (e && (e.message || e.type)) || "could not check interfaces"; });
      },
      fetchHistory: function () {
        var self = this;
        this.resultsLoading = true;
        this.rpc("get_speedtest_history", {})
          .then(function (r) {
            self.results = (r && r.results) || [];
            self.resultsErr = ""; self.resultsLoading = false;
            // The graph ref does not exist during the loading placeholder.
            // Measure again after Vue has mounted the real graph; otherwise it
            // keeps the 900px fallback and the SVG is squeezed to the card.
            if (self.$nextTick) self.$nextTick(function () { self.measure(); });
          })
          .catch(function (e) {
            self.resultsErr = (e && (e.message || e.type)) || "could not load history";
            self.resultsLoading = false;
          });
      },
      fetchSchedule: function () {
        var self = this;
        this.rpc("get_speedtest_schedule", {})
          .then(function (r) { self.schedule = r; })
          .catch(function () { /* leave schedule null -> honest "unavailable" */ });
      },
      fetchStatus: function (startPollIfRunning) {
        var self = this;
        this.rpc("get_speedtest_status", {})
          .then(function (r) {
            if (self.stopped) return;
            self.status = r || { running: false };
            if (self.status.running && startPollIfRunning) self.startPoll();
            if (!self.status.running && self.statusPoll) {
              if (self.status.phase === "done" && self.status.result) self.lastResult = self.status.result;
              self.stopPollAndRefresh();
            }
          })
          .catch(function () { /* transient -- next poll tick tries again */ });
      },
      startPoll: function () {
        var self = this;
        if (this.stopped || this.statusPoll) return;
        this.statusPoll = setInterval(function () { self.fetchStatus(false); }, 1000);
      },
      stopPollAndRefresh: function () {
        clearInterval(this.statusPoll);
        this.statusPoll = null;
        this.fetchHistory();
      },
      runTest: function () {
        var self = this;
        if (this.status.running) return;
        this.status = { running: true,
          phase: this.runEngine === "speedtest-net" ? "speedtestnet" : "download",
          iface: this.runIface, engine: this.runEngine };
        this.rpc("run_speedtest", { iface: this.runIface, engine: this.runEngine })
          .then(function (r) {
            if (r && r.error === "iface_down") {
              self.status = { running: false, phase: "error",
                message: (self.runIface === "cellular" ? "Cellular" : "Wired WAN") + " is not connected" };
              return;
            }
            if (r && r.error === "engine_unavailable") {
              self.status = { running: false, phase: "error",
                message: "Speedtest.net engine is not installed" };
              return;
            }
            if (r && r.error) { self.status = { running: false, phase: "error", message: r.error }; return; }
            self.startPoll();
          })
          .catch(function (e) {
            self.status = { running: false, phase: "error", message: (e && (e.message || e.type)) || "could not start" };
          });
      },
      setSchedule: function (enabled, intervalSeconds) {
        var self = this;
        this.scheduleSaving = true;
        this.rpc("set_speedtest_schedule", { enabled: enabled, interval_seconds: intervalSeconds })
          .then(function () { self.scheduleSaving = false; self.fetchSchedule(); })
          .catch(function (e) {
            self.scheduleSaving = false;
            self.scheduleErr = (e && (e.message || e.type)) || "could not save schedule";
          });
      },
      clearHistory: function () {
        var self = this;
        this.rpc("clear_speedtest_history", {}).then(function () { self.results = []; });
      },
      clock: function (t) {
        var d = new Date(t), p = function (n) { return (n < 10 ? "0" : "") + n; };
        return p(d.getMonth() + 1) + "/" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
      },

      // ---- render ----
      renderControls: function (h) {
        var self = this;
        var ifaceSel = h("select", {
          domProps: { value: this.runIface },
          attrs: { disabled: this.status.running },
          on: { change: function (ev) { self.runIface = ev.target.value; } }
        }, IFACES.map(function (i) {
          var down = self.ifaces && self.ifaces[i[0]] && !self.ifaces[i[0]].up;
          return h("option", { attrs: { value: i[0] }, key: i[0] }, i[1] + (down ? " (not connected)" : ""));
        }));
        var engineSel = h("select", {
          domProps: { value: this.runEngine },
          attrs: { disabled: this.status.running },
          on: { change: function (ev) { self.runEngine = ev.target.value; } }
        }, ENGINES.map(function (e) {
          return h("option", { attrs: { value: e[0] }, key: e[0] }, e[1]);
        }));
        var runBtn = h("button", {
          staticClass: "mms-btn primary",
          attrs: { disabled: this.status.running },
          on: { click: function () { self.runTest(); } }
        }, this.status.running ? (PHASE_TEXT[this.status.phase] || "Testing…") : "Run speed test");
        var err = (!this.status.running && this.status.phase === "error")
          ? h("span", { staticClass: "mms-err" }, this.status.message) : null;
        var ifaceErr = this.ifacesErr
          ? h("span", { staticClass: "mms-err" }, "Couldn't check interfaces: " + this.ifacesErr) : null;
        var controls = h("div", { staticClass: "mms-controls" },
          [ifaceSel, engineSel, runBtn, err, ifaceErr].filter(Boolean));
        var note = this.runEngine === "speedtest-net"
          ? h("div", { staticClass: "mms-engine-note" },
            "Speedtest.net full test uses substantially more data and is manual only.")
          : h("div", { staticClass: "mms-engine-note" },
            "Cloudflare quick test uses about 20 MB down + 2 MB up.");
        return h("div", [controls, note]);
      },
      renderSchedule: function (h) {
        var self = this;
        if (!this.schedule) return null;
        var toggle = h("label", { staticClass: "mms-sched-toggle" }, [
          h("input", {
            attrs: { type: "checkbox", checked: this.schedule.enabled },
            domProps: { checked: this.schedule.enabled },
            on: { change: function (ev) { self.setSchedule(ev.target.checked, self.schedule.interval_seconds); } }
          }),
          "Automatic background tests (Cloudflare only)"
        ]);
        var sel = h("select", {
          attrs: { disabled: !this.schedule.enabled },
          domProps: { value: this.schedule.interval_seconds },
          on: { change: function (ev) { self.setSchedule(self.schedule.enabled, parseInt(ev.target.value, 10)); } }
        }, INTERVALS.map(function (iv) { return h("option", { attrs: { value: iv[0] }, key: iv[0] }, "Every " + iv[1]); }));
        return h("div", { staticClass: "mms-sched" }, [toggle, sel]);
      },
      renderLatestResult: function (h) {
        if (!this.lastResult) return null;
        var r = this.lastResult;
        var big = h("div", { staticClass: "mms-latest-big" }, [
          h("div", { staticClass: "mms-latest-metric" }, [
            h("span", { staticClass: "v", style: { color: "var(--primary)" } }, r.down_mbps == null ? "—" : String(r.down_mbps)),
            h("span", { staticClass: "u" }, "Mbps down")
          ]),
          h("div", { staticClass: "mms-latest-metric" }, [
            h("span", { staticClass: "v", style: { color: "var(--success)" } }, r.up_mbps == null ? "—" : String(r.up_mbps)),
            h("span", { staticClass: "u" }, "Mbps up")
          ]),
          h("div", { staticClass: "mms-latest-metric" }, [
            h("span", { staticClass: "v" }, r.latency_ms == null ? "—" : String(r.latency_ms)),
            h("span", { staticClass: "u" }, "ms latency")
          ])
        ]);
        var rows = resultDetailRows(r);
        return h("div", { staticClass: "mms-card" }, [
          h("div", { staticClass: "mms-latest-head" }, [
            h("span", { staticClass: "mms-title" }, "Latest result"),
            h("span", { staticClass: "mms-latest-when" },
              engineLabel(r.engine || "cloudflare") + " · " + ifaceLabel(r.iface) + " · " + this.clock(r.t))
          ]),
          big,
          h("div", { staticClass: "mms-latest-details" }, rows.map(function (row) {
            return h("div", { staticClass: "mms-latest-detail-row" },
              [h("span", row[0]), h("b",
                { style: row[2] ? { color: signalColor(row[2]) } : {} }, row[1])]);
          }))
        ]);
      },
      renderGraph: function (h) {
        var self = this, results = this.filtered;
        if (this.resultsLoading) return h("div", { staticClass: "mms-empty" }, "Loading history…");
        if (this.resultsErr) return h("div", { staticClass: "mms-empty" }, "Couldn't load history: " + this.resultsErr);
        if (!results.length) return h("div", { staticClass: "mms-empty" },
          "No results yet for this interface. Run a speed test above.");

        var W = this.width, PADL = 34, PADR = 12, PLOT_H = 160, LAT_H = 40, GAP = 14;
        var plotTop = 4, plotBot = plotTop + PLOT_H;
        var latTop = plotBot + GAP, latBot = latTop + LAT_H;
        var n = results.length;
        var xOf = function (i) { return n <= 1 ? PADL : PADL + i / (n - 1) * (W - PADL - PADR); };

        var maxMbps = 1;
        results.forEach(function (r) {
          if (r.down_mbps > maxMbps) maxMbps = r.down_mbps;
          if (r.up_mbps > maxMbps) maxMbps = r.up_mbps;
        });
        var yMax = maxMbps * 1.15;
        var yOf = function (v) { return plotBot - (Math.max(0, v || 0) / yMax) * PLOT_H; };
        var maxLatency = 1;
        results.forEach(function (r) { if (r.latency_ms > maxLatency) maxLatency = r.latency_ms; });
        var latYOf = function (v) { return latBot - (Math.max(0, v || 0) / (maxLatency * 1.15)) * LAT_H; };

        var kids = [];

        [plotTop, plotBot].forEach(function (yy) {
          kids.push(h("line", { attrs: { x1: PADL, x2: W - PADR, y1: yy, y2: yy,
            stroke: "var(--divider)", "stroke-width": 1 } }));
        });

        function linePath(key, color) {
          var d = "", pen = false;
          results.forEach(function (r, i) {
            var v = r[key];
            if (v == null) { pen = false; return; }
            d += (pen ? "L" : "M") + xOf(i).toFixed(1) + " " + yOf(v).toFixed(1) + " ";
            pen = true;
          });
          return d ? h("path", { attrs: { fill: "none", stroke: color, "stroke-width": 1.75, d: d.trim() } }) : null;
        }
        var downLine = linePath("down_mbps", "var(--primary)");
        var upLine = linePath("up_mbps", "var(--success)");
        if (downLine) kids.push(downLine);
        if (upLine) kids.push(upLine);
        results.forEach(function (r, i) {
          if (r.down_mbps != null) {
            kids.push(h("circle", { attrs: { cx: xOf(i).toFixed(1), cy: yOf(r.down_mbps).toFixed(1), r: 2.5, fill: "var(--primary)" } }));
          }
          if (r.up_mbps != null) {
            kids.push(h("circle", { attrs: { cx: xOf(i).toFixed(1), cy: yOf(r.up_mbps).toFixed(1), r: 2.5, fill: "var(--success)" } }));
          }
        });

        kids.push(h("text", { attrs: { x: 4, y: latTop + LAT_H / 2 + 3, "font-size": 9, fill: "var(--text-badge)" } }, "MS"));
        kids.push(h("line", { attrs: { x1: PADL, x2: W - PADR, y1: latBot, y2: latBot,
          stroke: "var(--divider)", "stroke-width": 1 } }));
        var latD = "", penL = false;
        results.forEach(function (r, i) {
          if (r.latency_ms == null) { penL = false; return; }
          latD += (penL ? "L" : "M") + xOf(i).toFixed(1) + " " + latYOf(r.latency_ms).toFixed(1) + " ";
          penL = true;
        });
        if (latD) kids.push(h("path", { attrs: { fill: "none", stroke: "var(--warning)", "stroke-width": 1.5, d: latD.trim() } }));

        if (this.cursor != null && results[this.cursor]) {
          var cx = xOf(this.cursor);
          kids.push(h("line", { attrs: { x1: cx.toFixed(1), x2: cx.toFixed(1), y1: plotTop, y2: latBot,
            stroke: this.pinned != null ? "var(--primary)" : "var(--text-weak)", "stroke-width": 1 } }));
        }

        var svg = h("svg", { ref: "svg", attrs: { viewBox: "0 0 " + W + " " + (latBot + 4),
          width: W, height: latBot + 4 } }, kids);
        // Keep labels outside the SVG so browser scaling can never stretch or
        // squash CJK glyphs. They inherit the exact same UI font as the page.
        var legend = h("div", { staticClass: "mms-chart-legend" }, [
          h("span", [h("i", { staticClass: "down" }), "Download"]),
          h("span", [h("i", { staticClass: "up" }), "Upload"])
        ]);

        var nearestIdx = function (evX) {
          if (n <= 1) return 0;
          var idx = Math.round((evX - PADL) / (W - PADL - PADR) * (n - 1));
          return Math.max(0, Math.min(n - 1, idx));
        };
        var onMove = function (e) {
          if (self.pinned != null) return;
          var el = self.$refs && self.$refs.graph;
          if (!el || !el.getBoundingClientRect) { self.cursor = results.length - 1; return; }
          var rect = el.getBoundingClientRect();
          if (!rect.width) { self.cursor = results.length - 1; return; }
          var ux = ((e.clientX || 0) - rect.left) * self.width / rect.width;
          self.cursor = nearestIdx(ux);
        };
        var onLeave = function () { if (self.pinned == null) self.cursor = null; };
        var onClick = function (e) {
          if (self.pinned != null) { self.pinned = null; return; }
          onMove(e);
          if (self.cursor == null) self.cursor = results.length - 1;
          self.pinned = self.cursor;
        };

        var tip = null;
        if (this.cursor != null && results[this.cursor]) {
          var r = results[this.cursor];
          var rows = [
            ["Down", r.down_mbps == null ? "—" : r.down_mbps + " Mbps"],
            ["Up", r.up_mbps == null ? "—" : r.up_mbps + " Mbps"]
          ].concat(resultDetailRows(r));
          tip = h("div", { staticClass: "mms-tip" }, [
            h("div", { staticClass: "t" }, this.clock(r.t) + (this.pinned != null ? " · pinned" : ""))
          ].concat(rows.map(function (row) {
            return h("div", { staticClass: "mms-tip-row" }, [
              h("span", row[0]),
              h("b", { style: row[2] ? { color: signalColor(row[2]) } : {} }, row[1])
            ]);
          })));
        }

        return h("div", { ref: "graph", staticClass: "mms-graph",
          on: { mousemove: onMove, mouseleave: onLeave, click: onClick } }, [legend, svg, tip]);
      },
      injectStyle: function () {
        if (typeof document === "undefined" || document.getElementById(this.styleId)) return;
        var css =
          '.mms{color:var(--text-regular)}' +
          '.mms-card{background:var(--background-card);border-radius:4px;box-shadow:0 1px 5px rgba(0,0,0,.06);padding:12px 14px;margin-bottom:11px}' +
          '.mms-head{display:flex;align-items:center;gap:10px;margin-bottom:8px}' +
          '.mms-crumb{background:none;border:0;font:inherit;font-size:12px;color:var(--primary);cursor:pointer;padding:0}' +
          '.mms-title{font-size:14px;font-weight:600;color:var(--text-title)}' +
          '.mms-controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap}' +
          '.mms-btn{font-size:12px;font-weight:600;border-radius:3px;padding:7px 14px;cursor:pointer;font-family:inherit;border:1px solid var(--border);background:var(--background-card);color:var(--text-regular)}' +
          '.mms-btn.primary{background:var(--primary);color:#fff;border-color:var(--primary)}' +
          '.mms-btn:disabled{opacity:.6;cursor:default}' +
          '.mms-err{color:var(--error);font-size:12px}' +
          '.mms-engine-note{color:var(--text-hint);font-size:11px;margin-top:7px}' +
          '.mms-sched{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:12px}' +
          '.mms-sched-toggle{display:flex;align-items:center;gap:6px;cursor:pointer}' +
          '.mms-empty{padding:24px 0;text-align:center;color:var(--text-hint);font-size:12.5px}' +
          '.mms-graph{position:relative;cursor:crosshair}.mms-graph svg{display:block;width:100%;height:auto}' +
          '.mms-chart-legend{display:flex;align-items:center;gap:28px;height:24px;padding-left:34px;color:var(--text-badge);font-size:12px;line-height:24px}' +
          '.mms-chart-legend span{display:inline-flex;align-items:center;gap:7px;white-space:nowrap}' +
          '.mms-chart-legend i{display:inline-block;width:16px;height:3px}.mms-chart-legend i.down{background:var(--primary)}.mms-chart-legend i.up{background:var(--success)}' +
          '.mms-tip{position:absolute;top:30px;left:8px;pointer-events:none;z-index:5;background:var(--background-card);border:1px solid var(--border);border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,.12);padding:8px 10px;min-width:170px}' +
          '.mms-tip .t{font-size:10.5px;color:var(--text-badge);margin-bottom:5px}' +
          '.mms-tip-row{display:flex;justify-content:space-between;gap:14px;font-size:11.5px;padding:1px 0}' +
          '.mms-tip-row b{font-weight:600;color:var(--text-title)}' +
          '.mms-latest-head{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:10px}' +
          '.mms-latest-when{font-size:11px;color:var(--text-badge)}' +
          '.mms-latest-big{display:flex;gap:22px;margin-bottom:10px;flex-wrap:wrap}' +
          '.mms-latest-metric{display:flex;flex-direction:column}' +
          '.mms-latest-metric .v{font-size:22px;font-weight:700;color:var(--text-title);line-height:1.15}' +
          '.mms-latest-metric .u{font-size:10.5px;color:var(--text-badge)}' +
          '.mms-latest-details{display:flex;flex-direction:column;align-items:flex-start}' +
          '.mms-latest-detail-row{display:flex;align-items:baseline;justify-content:flex-start;gap:14px;font-size:11.5px;padding:1px 0}' +
          '.mms-latest-detail-row span{flex:0 0 96px;color:var(--text-regular)}' +
          '.mms-latest-detail-row b{font-weight:600;color:var(--text-title);text-align:left}';
        var el = document.createElement("style");
        el.id = this.styleId; el.textContent = css;
        document.head.appendChild(el);
      },
      renderPage: function (h) {
        var self = this;
        var head = h("div", { staticClass: "mms-head" }, [
          this.embedded ? null : h("button", { staticClass: "mms-crumb", on: { click: function () {
            if (self.$router) self.$router.push("/mudimodem"); } } }, "← Modem"),
          h("span", { staticClass: "mms-title" }, "Speedtest")
        ].filter(Boolean));
        var ifaceFilterSel = h("select", {
          domProps: { value: this.filterIface },
          on: { change: function (ev) { self.filterIface = ev.target.value; } }
        }, IFACES.map(function (i) { return h("option", { attrs: { value: i[0] }, key: i[0] }, i[1]); }));
        var engineFilterSel = h("select", {
          domProps: { value: this.filterEngine },
          on: { change: function (ev) { self.filterEngine = ev.target.value; } }
        }, [["all", "All engines"]].concat(ENGINES).map(function (e) {
          return h("option", { attrs: { value: e[0] }, key: e[0] }, e[1]);
        }));
        return h("div", { staticClass: "mms" }, [
          h("div", { staticClass: "mms-card" }, [head, this.renderControls(h), this.renderSchedule(h)]),
          this.renderLatestResult(h),
          h("div", { staticClass: "mms-card" }, [
            h("div", { staticClass: "mms-controls" }, [
              h("span", "History"), ifaceFilterSel, engineFilterSel,
              h("button", { staticClass: "mms-btn", on: { click: function () { self.clearHistory(); } } }, "Clear history")
            ]),
            this.renderGraph(h)
          ])
        ]);
      }
    },

    render: function (h) { return this.renderPage(h); }
  };
  return component;
})();

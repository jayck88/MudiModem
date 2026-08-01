#!/usr/bin/env python3
"""MudiModem's dual-engine speed test runner.

The default ``cloudflare`` engine is the original small, curl-based
download/upload/latency test.  The optional ``speedtest-net`` engine invokes
the bundled ARM64 speedtest-go client, which speaks the speedtest.net protocol.
Both engines run over a chosen outbound interface and take the same
signal/carrier/tower snapshot immediately before the test.

Stdlib + curl subprocess only (matches mudimodem-at.py's footing: no pip, no
compiled deps). Deployed standalone to /usr/lib/mudimodem/mudimodem-speedtest.py
and spawned DETACHED by the mudimodem RPC backend (a fixed-size test takes
~10-20s -- too long for one $rpcRequest) or by mudimodem-speedtestd on a
schedule. Persists one JSON line per result to /etc/mudimodem/speedtests.jsonl
(NOT /tmp -- unlike the RF-history telemetry, these must survive a reboot).

Design doc: docs/superpowers/specs/2026-07-20-speedtest-tab-design.md
"""
import fcntl
import json
import os
import subprocess
import sys
import tempfile
import time
import re

DOWN_URL = os.environ.get("MUDIMODEM_ST_DOWN_URL", "https://speed.cloudflare.com/__down")
UP_URL = os.environ.get("MUDIMODEM_ST_UP_URL", "https://speed.cloudflare.com/__up")
DOWN_BYTES = int(os.environ.get("MUDIMODEM_ST_DOWN_BYTES", 20 * 1024 * 1024))
# Deliberately much smaller than DOWN_BYTES: cellular uplinks are asymmetric
# (often 5-10x slower than downlink, worse on TDD bands), so an 8 MiB upload
# could exceed the single fixed curl timeout below on a real, working, just-
# slow connection -- observed live 2026-07-21 (curl exitcode 28 at 20s with
# ~2.6 Mbps actual throughput; the same transfer completed fine at 40s).
UP_BYTES = int(os.environ.get("MUDIMODEM_ST_UP_BYTES", 2 * 1024 * 1024))
LATENCY_N = int(os.environ.get("MUDIMODEM_ST_LATENCY_N", 5))
HIST_PATH = os.environ.get("MUDIMODEM_ST_HIST", "/etc/mudimodem/speedtests.jsonl")
STATUS_PATH = os.environ.get("MUDIMODEM_ST_STATUS", "/tmp/mudimodem/speedtest-status.json")
LOCK_PATH = os.environ.get("MUDIMODEM_ST_LOCK", "/tmp/mudimodem/speedtest.lock")
SPEEDTEST_GO = os.environ.get("MUDIMODEM_SPEEDTEST_GO", "/usr/lib/mudimodem/speedtest-go")
HIST_MAX_LINES = 500
ENGINES = ("cloudflare", "speedtest-net")


def mbps(bytes_per_sec):
    """curl's speed_download/speed_upload (bytes/sec) -> rounded Mbps."""
    if bytes_per_sec is None:
        return None
    return round(bytes_per_sec * 8 / 1e6, 1)


def resolve_iface_from_dump(dump, which):
    """Pick the live device for 'cellular' or 'wired' out of a `ubus call
    network.interface dump` payload. Never hardcoded -- this box's own eth0
    turned out to be bridged into LAN rather than acting as WAN, and the
    cellular device index has been observed to change (rmnet_data0 <->
    rmnet_data1) after a modem reconnect. Returns (device, up)."""
    ifaces = (dump or {}).get("interface") or []
    if which == "cellular":
        for i in ifaces:
            name = str(i.get("interface") or "")
            if i.get("proto") == "rmnet" and not name.endswith("_6"):
                dev = i.get("l3_device") or i.get("device")
                return dev, bool(i.get("up")) and dev is not None
    elif which == "wired":
        for i in ifaces:
            if i.get("interface") == "wan":
                dev = i.get("l3_device") or i.get("device")
                return dev, bool(i.get("up")) and dev is not None
    return None, False


def latency_stats(samples):
    """samples: seconds (floats, None entries dropped). -> (latency_ms,
    jitter_ms) using the median as the headline number (robust to one slow
    outlier) and max-min as jitter. (None, None) if nothing usable."""
    vals = sorted(s for s in samples if s is not None)
    if not vals:
        return None, None
    mid = len(vals) // 2
    median = vals[mid] if len(vals) % 2 else (vals[mid - 1] + vals[mid]) / 2
    return round(median * 1000), round((vals[-1] - vals[0]) * 1000)


def build_snapshot(modem, net, sims):
    """Signal/carrier/tower snapshot for the active slot -- the same three
    ubus reads mudimodem-collectd uses (cellular.modem status / cellular.
    network info / cellular.sim status), independently implemented here since
    each deployed MudiModem script is self-contained (mirrors mudimodem-at.py
    / mudimodem-collectd, neither of which share code either). {} if the
    active slot can't be resolved."""
    m = ((modem or {}).get("modems") or [{}])
    m = m[0] if m else {}
    slot = m.get("current_sim_slot")
    if slot is None:
        return {}
    cell = {}
    for n in (net or {}).get("networks") or []:
        if str(n.get("slot")) == str(slot):
            cell = n.get("cell_info") or {}
            break
    carrier = ""
    for s in (sims or {}).get("sims") or []:
        if str(s.get("slot")) == str(slot):
            carrier = s.get("carrier") or ""
            break

    def num(v):
        if v is None or v == "":
            return None
        try:
            f = float(v)
        except (ValueError, TypeError):
            return None
        return int(f) if f == int(f) else f

    return {
        "slot": slot, "carrier": carrier, "band": cell.get("band"),
        "mode": cell.get("mode"), "cell_id": cell.get("id"),
        "rsrp": num(cell.get("rsrp")), "sinr": num(cell.get("sinr")), "rsrq": num(cell.get("rsrq")),
    }


def ubus_call(obj, method, args=None):
    """Return the parsed ubus result dict, or None on any failure."""
    try:
        cmd = ["ubus", "call", obj, method, json.dumps(args or {})]
        out = subprocess.run(cmd, capture_output=True, timeout=8, text=True)
        if out.returncode != 0 or not out.stdout:
            return None
        return json.loads(out.stdout)
    except (OSError, ValueError, subprocess.TimeoutExpired):
        return None


def resolve_iface(which):
    return resolve_iface_from_dump(ubus_call("network.interface", "dump"), which)


def source_ipv4_from_dump(dump, device):
    """Read *device*'s IPv4 address from OpenWrt's interface dump."""
    if not isinstance(dump, dict) or not device:
        return None
    for iface in dump.get("interface") or []:
        if not isinstance(iface, dict):
            continue
        if device not in (iface.get("l3_device"), iface.get("device")):
            continue
        for item in iface.get("ipv4-address") or []:
            address = item.get("address") if isinstance(item, dict) else None
            if isinstance(address, str) and re.match(
                    r"^[0-9]+(?:\.[0-9]+){3}$", address):
                return address
    return None


def source_ipv4(device):
    """Return the first global IPv4 address assigned to *device*.

    speedtest-go's ``--source`` accepts an address rather than an interface
    name.  Binding is important on the Mudi because wired WAN and cellular can
    both be up, and a result from the wrong egress would be actively
    misleading.

    Prefer OpenWrt's ubus data. oui-httpd/nginx runs with a deliberately small
    PATH on GL firmware 4.8.5, while the full ``ip`` binary lives in /sbin;
    relying on the bare command name made browser-triggered tests fail even
    though the address was present. Explicit ip paths remain as a fallback.
    """
    address = source_ipv4_from_dump(
        ubus_call("network.interface", "dump"), device)
    if address:
        return address
    for ip_bin in ("/sbin/ip", "/usr/sbin/ip", "/bin/ip", "ip"):
        try:
            out = subprocess.run(
                [ip_bin, "-4", "addr", "show", "dev", device],
                capture_output=True, timeout=5, text=True)
        except (OSError, subprocess.TimeoutExpired):
            continue
        if out.returncode != 0:
            continue
        m = re.search(
            r"\binet\s+([0-9]+(?:\.[0-9]+){3})/", out.stdout or "")
        if m:
            return m.group(1)
    return None


def parse_speedtest_net(payload):
    """Convert speedtest-go v1.7.x JSON into MudiModem's result schema."""
    if not isinstance(payload, dict):
        return None
    servers = payload.get("servers")
    if not isinstance(servers, list) or not servers or not isinstance(servers[0], dict):
        return None
    s = servers[0]

    def number(v):
        try:
            return float(v)
        except (TypeError, ValueError):
            return None

    dl = number(s.get("dl_speed"))       # bytes/s
    ul = number(s.get("ul_speed"))       # bytes/s
    latency = number(s.get("latency"))   # Go duration JSON: nanoseconds
    jitter = number(s.get("jitter"))
    if dl is None or ul is None or latency is None:
        return None
    return {
        "down_mbps": round(dl * 8 / 1e6, 1),
        "up_mbps": round(ul * 8 / 1e6, 1),
        "latency_ms": round(latency / 1e6),
        "jitter_ms": None if jitter is None else round(jitter / 1e6),
        "server_id": s.get("id"),
        "server_name": s.get("name"),
        "server_sponsor": s.get("sponsor"),
        "server_country": s.get("country"),
        "server_distance_km": None if number(s.get("distance")) is None
        else round(number(s.get("distance")), 1),
    }


def run_speedtest_net(device, cfg):
    """Run the bundled speedtest.net-compatible engine.

    Returns ``(result, error)``.  Standard mode is intentional here: this
    engine is manual-only and exists specifically for a fuller saturation test;
    the scheduled low-data trend test remains Cloudflare.
    """
    binary = cfg.get("speedtest_go") or SPEEDTEST_GO
    if not os.path.isfile(binary) or not os.access(binary, os.X_OK):
        return None, "Speedtest.net engine is not installed"
    source = source_ipv4(device)
    if not source:
        return None, "could not resolve the selected interface IPv4 address"
    cmd = [binary, "--json", "--ping-mode=http", "--source=" + source]
    try:
        out = subprocess.run(
            cmd, capture_output=True,
            timeout=cfg.get("speedtest_net_timeout", 180), text=True)
    except subprocess.TimeoutExpired:
        return None, "Speedtest.net test timed out"
    except OSError as e:
        return None, "could not start Speedtest.net engine: " + str(e)
    if out.returncode != 0:
        detail = (out.stderr or out.stdout or "test failed").strip().splitlines()
        return None, (detail[-1] if detail else "Speedtest.net test failed")[:240]
    try:
        payload = json.loads((out.stdout or "").strip())
    except ValueError:
        return None, "Speedtest.net engine returned invalid JSON"
    result = parse_speedtest_net(payload)
    if result is None:
        return None, "Speedtest.net engine returned an incomplete result"
    return result, None


def curl_probe(url, extra_args, timeout):
    """Run curl, discarding the response body (-o /dev/null), capturing ONLY
    the -w JSON trailer on stdout. Returns the parsed dict, or None on any
    failure (process error, timeout, or bad JSON)."""
    cmd = ["curl", "-s", "-m", str(timeout), "-o", "/dev/null", "-w", "%{json}"] + list(extra_args) + [url]
    try:
        out = subprocess.run(cmd, capture_output=True, timeout=timeout + 5)
    except subprocess.TimeoutExpired:
        return None
    if out.returncode != 0:
        return None
    try:
        return json.loads(out.stdout.decode(errors="replace"))
    except ValueError:
        return None


def _ok(probe):
    return bool(probe) and 200 <= (probe.get("http_code") or 0) < 300


def run_download(device, cfg):
    r = curl_probe(cfg["down_url"], ["--interface", device, "-G", "--data-urlencode",
                                      "bytes=%d" % cfg["down_bytes"]], cfg["timeout"])
    return mbps(r.get("speed_download")) if _ok(r) else None


def run_upload(device, cfg, upload_path):
    r = curl_probe(cfg["up_url"], ["--interface", device, "--data-binary", "@" + upload_path], cfg["timeout"])
    return mbps(r.get("speed_upload")) if _ok(r) else None


def run_latency(device, cfg):
    samples = []
    for _ in range(LATENCY_N):
        r = curl_probe(cfg["down_url"], ["--interface", device, "-G", "--data-urlencode", "bytes=0"], cfg["timeout"])
        if _ok(r):
            samples.append(r.get("time_starttransfer"))
    return latency_stats(samples)


def acquire_lock(path):
    """Non-blocking flock. Returns the open file handle (caller must close()
    to release), or None if another instance already holds it."""
    d = os.path.dirname(path)
    if d:
        os.makedirs(d, exist_ok=True)
    f = open(path, "w")
    try:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        f.close()
        return None
    return f


def write_status(path, obj):
    d = os.path.dirname(path)
    if d:
        os.makedirs(d, exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        f.write(json.dumps(obj))
    os.replace(tmp, path)


def trim_history(path, max_lines=HIST_MAX_LINES):
    try:
        with open(path) as f:
            lines = [l for l in f.readlines() if l.strip()]
    except FileNotFoundError:
        return
    if len(lines) <= max_lines:
        return
    kept = lines[-max_lines:]
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        f.writelines(kept)
    os.replace(tmp, path)


def append_result(path, result):
    d = os.path.dirname(path)
    if d:
        os.makedirs(d, exist_ok=True)
    with open(path, "a") as f:
        f.write(json.dumps(result) + "\n")
    trim_history(path)


def create_upload_file(size):
    """Securely create and fill the temporary upload body.

    mkstemp opens the new path atomically.  Do not use tempfile.mktemp here:
    this runner is root, so a predictable-name/symlink race in /tmp could turn
    the subsequent open("wb") into an overwrite of another file.
    """
    fd, path = tempfile.mkstemp(prefix="mudimodem-st-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(os.urandom(size))
    except Exception:
        try:
            os.close(fd)
        except OSError:
            pass
        try:
            os.remove(path)
        except OSError:
            pass
        raise
    return path


def _next(argv, i, flag):
    """argv[i+1], or a clean SystemExit instead of an IndexError if it's missing."""
    if i + 1 >= len(argv):
        raise SystemExit("missing value for %s" % flag)
    return argv[i + 1]


def parse_args(argv):
    """Manual argv parsing (matches mudimodem-at.py's style -- no argparse
    elsewhere in this codebase). --device is a debug/testing override that
    skips ubus resolution entirely; the Lua backend and the scheduler daemon
    never pass it -- only --iface, which is always resolved live."""
    cfg = {
        "trigger": "manual", "iface": "cellular", "engine": "cloudflare",
        "timeout": 20.0, "device": None,
        "down_url": DOWN_URL, "up_url": UP_URL,
        "down_bytes": DOWN_BYTES, "up_bytes": UP_BYTES,
        "hist": HIST_PATH, "status": STATUS_PATH, "lock": LOCK_PATH,
        "speedtest_go": SPEEDTEST_GO, "speedtest_net_timeout": 180,
    }
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--trigger":
            cfg["trigger"] = _next(argv, i, a); i += 1
        elif a == "--iface":
            cfg["iface"] = _next(argv, i, a); i += 1
        elif a == "--engine":
            cfg["engine"] = _next(argv, i, a); i += 1
        elif a == "--device":
            cfg["device"] = _next(argv, i, a); i += 1
        elif a == "--timeout":
            cfg["timeout"] = float(_next(argv, i, a)); i += 1
        elif a == "--down-url":
            cfg["down_url"] = _next(argv, i, a); i += 1
        elif a == "--up-url":
            cfg["up_url"] = _next(argv, i, a); i += 1
        elif a == "--down-bytes":
            cfg["down_bytes"] = int(_next(argv, i, a)); i += 1
        elif a == "--up-bytes":
            cfg["up_bytes"] = int(_next(argv, i, a)); i += 1
        elif a == "--hist":
            cfg["hist"] = _next(argv, i, a); i += 1
        elif a == "--status":
            cfg["status"] = _next(argv, i, a); i += 1
        elif a == "--lock":
            cfg["lock"] = _next(argv, i, a); i += 1
        elif a == "--speedtest-go":
            cfg["speedtest_go"] = _next(argv, i, a); i += 1
        elif a == "--speedtest-net-timeout":
            cfg["speedtest_net_timeout"] = float(_next(argv, i, a)); i += 1
        else:
            raise SystemExit("unknown arg: %s" % a)
        i += 1
    if cfg["iface"] not in ("cellular", "wired"):
        raise SystemExit("--iface must be 'cellular' or 'wired'")
    if cfg["engine"] not in ENGINES:
        raise SystemExit("--engine must be 'cloudflare' or 'speedtest-net'")
    return cfg


def main(argv):
    cfg = parse_args(argv)
    lock = acquire_lock(cfg["lock"])
    if lock is None:
        # Another process owns the shared status as well as the test lock. Do
        # not replace its live progress with a false "not running" error.
        return 2
    try:
        if cfg["device"]:
            device, up = cfg["device"], True
        else:
            device, up = resolve_iface(cfg["iface"])
        if not up or not device:
            write_status(cfg["status"], {"running": False, "phase": "error",
                                          "message": cfg["iface"] + " is not connected",
                                          "iface": cfg["iface"], "engine": cfg["engine"]})
            return 3

        snapshot = build_snapshot(ubus_call("cellular.modem", "status"),
                                  ubus_call("cellular.network", "info"),
                                  ubus_call("cellular.sim", "status"))

        if cfg["engine"] == "speedtest-net":
            write_status(cfg["status"], {
                "running": True, "phase": "speedtestnet",
                "iface": cfg["iface"], "engine": cfg["engine"]})
            measured, err = run_speedtest_net(device, cfg)
            if measured is None:
                write_status(cfg["status"], {
                    "running": False, "phase": "error", "message": err,
                    "iface": cfg["iface"], "engine": cfg["engine"]})
                return 4
            result = {
                "t": int(time.time() * 1000), "trigger": cfg["trigger"],
                "iface": cfg["iface"], "engine": cfg["engine"]}
            result.update(measured)
            result.update(snapshot)
            append_result(cfg["hist"], result)
            write_status(cfg["status"], {
                "running": False, "phase": "done", "result": result,
                "iface": cfg["iface"], "engine": cfg["engine"]})
            return 0

        write_status(cfg["status"], {
            "running": True, "phase": "download",
            "iface": cfg["iface"], "engine": cfg["engine"]})
        down = run_download(device, cfg)
        if down is None:
            write_status(cfg["status"], {"running": False, "phase": "error",
                                          "message": "download failed", "iface": cfg["iface"],
                                          "engine": cfg["engine"]})
            return 4

        write_status(cfg["status"], {"running": True, "phase": "upload",
                                      "iface": cfg["iface"], "engine": cfg["engine"]})
        upload_path = create_upload_file(cfg["up_bytes"])
        try:
            up_mbps = run_upload(device, cfg, upload_path)
        finally:
            try:
                os.remove(upload_path)
            except OSError:
                pass
        if up_mbps is None:
            write_status(cfg["status"], {"running": False, "phase": "error",
                                          "message": "upload failed", "iface": cfg["iface"],
                                          "engine": cfg["engine"]})
            return 4

        write_status(cfg["status"], {"running": True, "phase": "latency",
                                      "iface": cfg["iface"], "engine": cfg["engine"]})
        latency_ms, jitter_ms = run_latency(device, cfg)
        if latency_ms is None:
            write_status(cfg["status"], {"running": False, "phase": "error",
                                          "message": "latency probe failed", "iface": cfg["iface"],
                                          "engine": cfg["engine"]})
            return 4

        result = {"t": int(time.time() * 1000), "trigger": cfg["trigger"],
                  "iface": cfg["iface"], "engine": cfg["engine"],
                  "down_mbps": down, "up_mbps": up_mbps,
                  "latency_ms": latency_ms, "jitter_ms": jitter_ms}
        result.update(snapshot)
        append_result(cfg["hist"], result)
        write_status(cfg["status"], {"running": False, "phase": "done",
                                      "result": result, "iface": cfg["iface"],
                                      "engine": cfg["engine"]})
        return 0
    finally:
        lock.close()


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

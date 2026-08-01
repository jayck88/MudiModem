(function (window, document) {
  "use strict";

  if (window.MudiModemI18n) {
    window.MudiModemI18n.refresh();
    return;
  }

  var KEY = "mudimodem.language";
  var roots = ".mm,.mmt,.mmc,.mms";
  var originals = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  var rendered = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  var observer = null;
  var busy = false;

  var zh = {
    "Modem": "蜂窝网络",
    "Tracking": "网络监控",
    "SIM": "SIM 卡",
    "Cell lock": "小区锁定",
    "Bands": "频段管理",
    "AT console": "AT 命令",
    "Speedtest": "网络测速",
    "Config": "电池",
    "LCD Display": "屏幕显示",
    "History": "历史记录",
    "Clear history": "清空历史",
    "Latest result": "最近结果",
    "Cellular": "蜂窝网络",
    "Wired WAN": "有线 WAN",
    "Download": "下载",
    "Upload": "上传",
    "Latency": "延迟",
    "Jitter": "抖动",
    "Carrier": "运营商",
    "Band": "频段",
    "Cell": "小区",
    "Source": "来源",
    "Contributed by": "贡献者",
    "Vendor": "厂商",
    "Verified on": "已验证设备",
    "Command": "命令",
    "Response": "响应",
    "Send": "发送",
    "Run": "运行",
    "Cancel": "取消",
    "Apply": "应用",
    "Save": "保存",
    "Keep": "保留",
    "Revert now": "立即恢复",
    "Confirm": "确认",
    "Enable": "启用",
    "Disable": "禁用",
    "Enabled": "已启用",
    "Disabled": "已禁用",
    "Active": "运行中",
    "Off": "关闭",
    "On": "开启",
    "Auto": "自动",
    "Automatic": "自动",
    "Default": "默认",
    "Refresh": "刷新",
    "Refresh library": "更新命令库",
    "Loading…": "加载中…",
    "Unavailable": "不可用",
    "Unknown": "未知",
    "Never": "从不",
    "Live": "实时",
    "Paused": "已暂停",
    "No data": "暂无数据",
    "Signal history": "信号历史",
    "Event log": "事件记录",
    "TIME": "时间",
    "EVENT": "事件",
    "DETAIL": "详情",
    "BAND": "频段",
    "CELL": "小区",
    "Network mode": "网络模式",
    "which radios the modem may use": "Modem 可使用的网络制式",
    "Current mode": "当前模式",
    "Mode": "模式",
    "Allowed": "允许",
    "Blocked": "受限",
    "All": "全选",
    "None": "全不选",
    "Invert": "反选",
    "No changes": "没有更改",
    "Applying…": "正在应用…",
    "Applying...": "正在应用…",
    "Reset to default": "恢复默认设置",
    "Allowed bands": "允许的频段",
    "Supported bands": "支持的频段",
    "Blocked by carrier": "运营商限制",
    "Scanning…": "扫描中…",
    "Scan nearby cells": "扫描附近小区",
    "Serving cell": "当前服务小区",
    "Nearby cells": "附近小区",
    "Current cell": "当前小区",
    "Cell ID": "小区 ID",
    "Channel": "信道",
    "Bandwidth": "带宽",
    "Lock to this cell": "锁定此小区",
    "Unlock": "解除锁定",
    "Unlock all": "全部解除",
    "Lock": "锁定",
    "Locked": "已锁定",
    "Unlocked": "未锁定",
    "🔓 Unlocked": "🔓 未锁定",
    "🔒 Locked": "🔒 已锁定",
    "Network mode — open Bands": "网络模式——打开频段管理",
    "Cell lock — open Cell lock tab": "小区锁定——打开小区锁定页面",
    "Locking...": "正在锁定…",
    "Unlocking...": "正在解除…",
    "Scan for cells": "扫描小区",
    "Scan now": "立即扫描",
    "Recovery": "恢复措施",
    "No cell lock is active.": "当前未启用小区锁定。",
    "SIM settings": "SIM 卡设置",
    "Selected SIM": "已选择的 SIM",
    "Data SIM": "数据 SIM",
    "Carrying data": "正在承载数据",
    "Selected": "已选择",
    "Empty": "空卡槽",
    "No SIM": "无 SIM 卡",
    "SIM slot": "SIM 卡槽",
    "Preferred order": "优先顺序",
    "Swap priority": "交换优先级",
    "Auto failover": "自动故障切换",
    "Scheduled switch to preferred": "按计划切回首选 SIM",
    "Use this SIM": "使用此 SIM",
    "Switching…": "切换中…",
    "APN": "APN",
    "Username": "用户名",
    "Password": "密码",
    "Authentication": "认证方式",
    "IP type": "IP 类型",
    "Roaming": "漫游",
    "Data roaming": "数据漫游",
    "Home operator": "归属运营商",
    "APN in use": "当前 APN",
    "Failover": "故障切换",
    "Hide identifiers": "隐藏识别码",
    "Show identifiers": "显示识别码",
    "Phone": "电话号码",
    "Registered": "已注册",
    "Not registered": "未注册",
    "Connected": "已连接",
    "Not connected": "未连接",
    "Device": "设备",
    "Model": "型号",
    "CPU": "CPU",
    "System": "系统",
    "Default page": "默认页面",
    "Firmware": "固件",
    "Installed": "已安装版本",
    "Latest": "最新版本",
    "Check for updates": "检查更新",
    "Update now": "立即更新",
    "Updating…": "正在更新…",
    "Up to date": "已是最新版本",
    "Battery charge limit": "电池充电上限",
    "Battery history": "电池历史",
    "State of charge": "电量",
    "Voltage": "电压",
    "Current": "电流",
    "Temperature": "温度",
    "Charger connected": "已接入外部电源",
    "On battery": "正在使用电池",
    "Charging blocked by limit": "已按上限停止充电",
    "Charge control normal": "充电控制正常",
    "Now": "现在",
    "15 m ago": "15 分钟前",
    "1 h ago": "1 小时前",
    "6 h ago": "6 小时前",
    "24 h ago": "24 小时前",
    "Loading battery history…": "正在加载电池历史…",
    "Battery history will appear after the first new sample.": "采集到首条新数据后将显示电池历史。",
    "Could not load battery history.": "无法加载电池历史。",
    "Limit charging": "限制充电",
    "Target": "目标",
    "Status": "状态",
    "Charger": "充电器",
    "Plugged in": "已接入电源",
    "Not plugged in": "未接入电源",
    "Running": "运行中",
    "Stopped": "已停止",
    "Unplugged": "未接入电源",
    "Armed": "待触发",
    "Show status on the front LCD": "在设备正面屏幕显示状态",
    "Brightness": "亮度",
    "Screen timeout": "息屏时间",
    "Keep screen on while charging": "充电时保持亮屏",
    "When disabled, the screen timeout also applies while external power is connected.": "关闭后，即使接入外部电源也会按设定时间息屏。",
    "LCD Display (front panel)": "屏幕显示（正面屏幕）",
    "Theme": "主题",
    "Interface": "网络接口",
    "Schedule": "定时测速",
    "Every": "每隔",
    "Last run": "上次运行",
    "Next run": "下次运行",
    "Run speed test": "开始测速",
    "Quick test · Cloudflare": "快速测速 · Cloudflare",
    "Full test · Speedtest.net": "完整测速 · Speedtest.net",
    "All engines": "全部测速引擎",
    "Test engine": "测速引擎",
    "Test server": "测速服务器",
    "Running Speedtest.net full test…": "正在运行 Speedtest.net 完整测速…",
    "Speedtest.net full test uses substantially more data and is manual only.": "Speedtest.net 完整测速会消耗较多流量，仅允许手动运行。",
    "Cloudflare quick test uses about 20 MB down + 2 MB up.": "Cloudflare 快速测速约消耗 20 MB 下载和 2 MB 上传流量。",
    "Speedtest.net engine is not installed": "尚未安装 Speedtest.net 测速引擎",
    "Testing download…": "正在测试下载…",
    "Testing upload…": "正在测试上传…",
    "Testing latency…": "正在测试延迟…",
    "No speed tests yet.": "尚无测速记录。",
    "No results yet for this interface. Run a speed test above.": "此接口尚无结果，请点击上方按钮开始测速。",
    "Automatic background tests": "后台自动测速",
    "Automatic background tests (Cloudflare only)": "后台自动测速（仅 Cloudflare）",
    "Down": "下载",
    "Mbps down": "Mbps 下载",
    "Mbps up": "Mbps 上传",
    "Testing…": "正在测速…",
    "Loading history…": "正在加载历史记录…",
    "Loading the signal graph…": "正在加载信号图表…",
    "Loading the AT console…": "正在加载 AT 命令页面…",
    "Loading the speed test…": "正在加载测速页面…",
    "Reading band configuration from the modem...": "正在从 Modem 读取频段配置…",
    "Reading lock state from the modem...": "正在从 Modem 读取锁定状态…",
    "Waiting for the modem's first status push over the websocket...": "正在等待 Modem 通过 WebSocket 推送首条状态…",
    "Unknown tab.": "未知页面。",
    "Search commands": "搜索命令",
    "All commands": "全部命令",
    "Enable higher-risk commands": "允许执行较高风险命令",
    "Read only": "只读",
    "Higher risk": "较高风险",
    "Dangerous / persistent": "危险 / 持久写入",
    "Command library": "命令库",
    "Raw AT command": "原始 AT 命令",
    "No commands match.": "没有匹配的命令。",
    "Loading history from the router…": "正在从路由器加载历史记录…",
    "No band changes, handovers or failovers recorded yet.": "尚未记录频段变化、基站切换或故障切换。",
    "Event": "事件",
    "Detail": "详情",
    "Time": "时间",
    "User": "用户",
    "Watchdog": "自动恢复",
    "Network": "网络",
    "Handover": "小区切换",
    "PAUSED": "已暂停",
    "LIVE": "实时",
    "newest first": "最新记录优先",
    "← Modem": "← 蜂窝网络",
    "30 min": "30 分钟",
    "1 hour": "1 小时",
    "2 hours": "2 小时",
    "6 hours": "6 小时",
    "12 hours": "12 小时",
    "24 hours": "24 小时",
    "Every 30 min": "每隔 30 分钟",
    "Every 1 hour": "每隔 1 小时",
    "Every 2 hours": "每隔 2 小时",
    "Every 6 hours": "每隔 6 小时",
    "Every 12 hours": "每隔 12 小时",
    "Every 24 hours": "每隔 24 小时",
    "15 m": "15 分钟",
    "1 h": "1 小时",
    "6 h": "6 小时",
    "24 h": "24 小时",
    "4G only": "仅 4G",
    "5G only": "仅 5G",
    "4G-preferred": "4G 优先",
    "5G NR standalone": "5G NR 独立组网",
    "5G NR non-standalone": "5G NR 非独立组网",
    "refresh": "刷新",
    "refreshing...": "正在刷新…",
    "serving now": "当前服务中",
    "locked": "已锁定",
    "requires a scan": "需要扫描",
    "read before locking": "锁定前请先阅读",
    "Pin the modem to the cell it is using now - the safest lock target.": "将 Modem 锁定到当前正在使用的小区——这是最安全的锁定目标。",
    "Find every cell in range, with lockable details.": "查找范围内所有小区，并显示可用于锁定的详细信息。",
    "5G SA exposes no neighbour list - only the serving cell is visible without a scan, and a scan takes the modem offline for up to ~10 minutes.": "5G SA 不提供邻区列表；未扫描时只能看到当前服务小区。扫描会使 Modem 离线，最长约 10 分钟。",
    "Scanning... the modem is offline until this finishes (up to ~10 minutes). Watch the strip.": "正在扫描……完成前 Modem 将保持离线（最长约 10 分钟），请观察上方状态栏。",
    "Scanning takes the modem OFFLINE for up to ~10 minutes. This connection will drop if it runs over cellular.": "扫描会使 Modem 离线最长约 10 分钟。如果当前连接经过蜂窝网络，本连接将中断。",
    "A kept cell lock lives in the modem's own NV (survives reboot, reflash and factory reset) ": "保留后的小区锁定会写入 Modem 自身的非易失存储（重启、重刷固件和恢复出厂设置后仍保留），",
    "and in GL's store. Every lock made here auto-reverts in 60s unless you keep it, and the ": "同时保存在 GL.iNet 配置中。这里执行的每次锁定若未确认保留，都会在 60 秒后自动恢复；",
    "watchdog fires even if this page is closed. If the router ever becomes unreachable over ": "即使关闭本页面，自动恢复程序仍会运行。如果路由器无法通过网页访问，",
    "the web, the ssh way back is: ": "可通过 SSH 执行以下恢复命令：",
    " - it unlocks both RATs, resets lock persistence, and restores the known-good bands.": "；该命令会解除两种制式的锁定、重置持久化状态，并恢复已知可用的频段。",
    "Remote sessions: ": "远程连接提示：",
    "applying a lock briefly re-registers the modem, which can drop a remote (Tailscale / VPN) ": "应用锁定时 Modem 会短暂重新注册，可能导致远程 Tailscale/VPN ",
    "connection to this router for a few seconds. It reconnects on its own - if the request ": "连接中断数秒。连接通常会自动恢复；如果操作请求",
    "seems to hang or fail, wait a moment; the lock likely applied and this page will offer to ": "看似卡住或失败，请稍等片刻；锁定可能已经生效，重新连接后页面会提示",
    "keep or revert it once you're back.": "保留或恢复原设置。",
    "permitted (click to allow)": "运营商允许，点击启用",
    "allowed (click to remove)": "已启用，点击移除",
    "allowed": "已启用",
    "permitted, not selected": "运营商允许，但未启用",
    "permitted, not active": "运营商允许，当前未使用",
    "blocked by policy": "运营商策略禁止",
    "blocked by carrier policy": "运营商策略禁止",
    "in use": "当前正在使用",
    "ring = serving now": "圆环 = 当前正在使用",
    "low band, reaches far": "低频段，覆盖距离远",
    "high band, fast + short range": "高频段，速度快、覆盖距离短",
    "Choose the network mode and which 5G/LTE bands the modem may use. Blocked bands are ones ": "选择网络模式以及 Modem 可以使用的 5G/LTE 频段。受限频段是",
    "the module supports but your carrier forbids - they can't be selected because they never take.": "模块支持但运营商禁止的频段；这些频段无法选择，因为不会生效。",
    "Bands haven't loaded yet - hit refresh.": "频段尚未加载，请点击刷新。",
    "Each edited band group needs at least one band": "每个修改过的频段组至少要保留一个频段",
    "A change is already pending - Keep or Revert it first.": "已有更改等待确认，请先选择“保留”或“恢复”。",
    "Already at the default - re-sending Auto mode + every carrier-permitted band to the modem anyway.": "当前已是默认设置；仍将自动模式和运营商允许的全部频段重新发送给 Modem。",
    "Sending the default to the modem: Auto mode + every carrier-permitted band.": "正在向 Modem 写入默认设置：自动模式及运营商允许的全部频段。",
    "Switch": "切换",
    "The selected slot and the data-carrying slot can differ during failover — ": "故障切换期间，选中的卡槽可能与实际承载数据的卡槽不同——",
    "both facts are shown above. (AT users: sub_id must follow the active ": "上方会同时显示这两种状态。（AT 用户：sub_id 必须跟随当前使用的",
    "Switching drops connectivity for ~30 seconds while slot ": "切换卡槽时连接将中断约 30 秒；卡槽 ",
    " connects. This admin session will stall until it does.": " 建立连接前，本管理会话会暂时无响应。",
    "Front panel not available on this device.": "此设备没有可用的正面屏幕。",
    "Charge limit not available on this device.": "此设备不支持充电上限功能。",
    "Signal": "蜂窝信号",
    "Swipe left or right on the front panel to switch between Signal, Speedtest, WiFi, System, and Ethernet.": "在设备正面屏幕左右滑动，可在蜂窝信号、网络测速、Wi-Fi、系统状态和以太网页面之间切换。",
    "WiFi": "无线网络",
    "Ethernet": "以太网",
    "30s": "30 秒",
    "1m": "1 分钟",
    "5m": "5 分钟",
    "10m": "10 分钟",
    "20m": "20 分钟",
    "60m": "60 分钟",
    "Enabling takes over the front panel from GL's stock screen. Long-press the panel (~1.6s) to toggle back and forth. GL screen needs to be loaded from scratch, will take a couple of seconds to appear.": "启用后，MudiModem 将接管设备正面屏幕，替代 GL.iNet 原厂界面。长按屏幕约 1.6 秒可在两个界面之间切换。切回原厂界面时需要重新加载，通常等待几秒即可显示。",
    "one clock, all three metrics — hover for a slice, click to pin": "统一时间轴显示三项指标——悬停查看详情，点击固定",
    "a tick marks the moment — everything to its right is the radio's answer": "标记线表示事件发生时刻，其右侧是无线网络变化结果",
    "■ User": "■ 用户操作",
    "▲ Watchdog": "▲ 自动恢复",
    "○ Network": "○ 网络变化",
    "No samples yet. The collector runs on the router and gathers continuously — check back in a minute, or confirm the mudimodem-collectd service is running.": "尚无采样数据。采集器会在路由器上持续运行；请稍后再看，或确认 mudimodem-collectd 服务正在运行。",

    "Sharp edge.": "高风险操作。",
    "Commands go straight to the RG650V-NA. Nothing is validated. Entries marked nv write modem memory that survives a factory reset.": "命令会直接发送到 RG650V-NA，不进行任何有效性检查。标记为“持久写入”的条目会写入 Modem 存储，恢复出厂设置后仍然保留。",
    "Library": "命令库",
    "Raw AT": "原始 AT 命令",
    "Copy": "复制",
    "Copy the transcript": "复制全部记录",
    "Search — band, lock, signal…": "搜索——频段、锁定、信号…",
    "Search library": "搜索命令库",
    "Loading the library…": "正在加载命令库…",
    "Library not loaded.": "命令库尚未加载。",
    "No matches.": "没有匹配结果。",
    "Retry": "重试",
    "Update available": "有可用更新",
    "Refresh now": "立即更新",
    "Refreshing…": "正在更新…",
    "ready. Pick a command from the library, or type one.": "就绪。请从命令库选择一条命令，或直接输入。",
    "Decoded — field names from the library entry": "解析结果——字段名来自命令库条目",
    "safe — reads only": "安全——仅读取",
    "changes runtime state — gone on reboot": "修改运行状态——重启后失效",
    "WRITES MODEM NV — survives factory reset": "写入 MODEM 非易失存储——恢复出厂设置后仍保留",
    "read": "读取",
    "set": "临时修改",
    "nv": "持久写入",
    "commands": "条命令",
    "own channel /dev/at_mdm0 · active SIM: ": "独立通道 /dev/at_mdm0 · 当前 SIM：",
    "resolving…": "正在识别…",
    "slot ": "卡槽 ",

    "Bands the modem actually advertises": "Modem 实际公布的频段",
    "Configured 5G NSA bands": "已配置的 5G NSA 频段",
    "Configured 5G SA bands": "已配置的 5G SA 频段",
    "Configured LTE bands": "已配置的 LTE 频段",
    "Preferred network mode": "首选网络模式",
    "Set the 5G SA allowlist": "设置 5G SA 允许列表",
    "Which bands the carrier permits": "运营商允许的频段",
    "Cell-lock persistence flags": "小区锁定持久化标志",
    "Clear a cell lock": "清除小区锁定",
    "LTE cell-lock status": "LTE 小区锁定状态",
    "Lock to a 5G cell": "锁定到 5G 小区",
    "Lock to an LTE cell": "锁定到 LTE 小区",
    "NR cell-lock status": "NR 小区锁定状态",
    "5G network registration": "5G 网络注册状态",
    "Carrier aggregation": "载波聚合",
    "Modem firmware version": "Modem 固件版本",
    "Modem identity": "Modem 身份信息",
    "Operator name (from the SIM)": "运营商名称（来自 SIM）",
    "Serving cell details": "当前服务小区详情",
    "Signal quality (universal)": "信号质量（通用）",
    "Persist the change — SIM1 (QPRTPARA)": "保存更改——SIM1（QPRTPARA）",
    "Persist the change — SIM2 / eSIM (QEFSSYNC)": "保存更改——SIM2/eSIM（QEFSSYNC）",
    "Set the IMEI (SIM1)": "设置 IMEI（SIM1）",
    "Radio off / on": "关闭/开启无线模块",
    "Diagnostics": "诊断",
    "Identity": "身份信息",
    "Power": "电源控制",

    "The end result: config ∩ policy. If a band you configured is missing here, carrier policy silently dropped it.": "最终结果为“用户配置 ∩ 运营商策略”。如果已配置的频段没有出现在这里，说明运营商策略已静默移除该频段。",
    "The NSA allowlist — separate from SA, and easy to forget.": "NSA 允许列表与 SA 分开配置，容易被忽略。",
    "Your configured SA allowlist, colon-separated. A lone 0 means EMPTY, not all.": "当前配置的 SA 允许列表，以冒号分隔。单独的 0 表示列表为空，并非允许全部频段。",
    "The LTE allowlist. On this box two configured bands (7, 38) are silently dropped by carrier policy — compare with policy_band.": "LTE 允许列表。在本设备上，已配置的频段 7 和 38 会被运营商策略静默移除；可与 policy_band 对比。",
    "AUTO, NR5G, LTE, or a colon-combination.": "可返回 AUTO、NR5G、LTE 或以冒号组合的模式。",
    "Restrict the modem to these SA bands.": "将 Modem 限制为只使用这些 SA 频段。",
    "The carrier's per-SIM allowlist — the list no router UI shows you. What the modem actually uses is your config ∩ this. On this box T-Mobile permits 6 of the 18 SA bands the module supports.": "运营商针对每张 SIM 下发的允许列表，普通路由器界面不会显示。Modem 实际使用的是“用户配置 ∩ 此列表”。本设备的 T-Mobile SIM 在模块支持的 18 个 SA 频段中允许 6 个。",
    "Two 0/1 flags controlling whether cell locks persist (exact mapping unconfirmed; this box reads 0,0). Unlike band config, cell lock appears to have a non-persist option.": "两个 0/1 标志用于控制小区锁定是否持久保存；具体对应关系尚未确认，本设备读取为 0,0。与频段配置不同，小区锁定似乎支持不持久保存。",
    "Release the LTE cell lock and let the modem roam again — the other half of any lock experiment.": "解除 LTE 小区锁定，使 Modem 恢复自由选网；这是锁定实验的必要恢复步骤。",
    "Query the LTE cell lock. \",0\" means not locked.": "查询 LTE 小区锁定状态；返回“,0”表示未锁定。",
    "Pin the modem to one NR cell. PCI comes FIRST — an earlier community guess had it second, which would lock to a nonexistent cell.": "将 Modem 固定到一个 NR 小区。PCI 参数必须放在最前；早期社区资料把它放在第二位，会导致锁定到不存在的小区。",
    "Pin the modem to one LTE cell: mode, then EARFCN, then PCI.": "将 Modem 固定到一个 LTE 小区，参数顺序依次为 mode、EARFCN、PCI。",
    "Query the NR cell lock. \",0\" means not locked. Note: a band lock (QNWPREFCFG) is a different mechanism and won't show here.": "查询 NR 小区锁定状态；返回“,0”表示未锁定。频段锁定 QNWPREFCFG 属于另一种机制，不会显示在这里。",
    "Whether you're registered on 5G. Second number: 1 = home, 5 = roaming, 2 = searching, 3 = denied.": "检查是否已注册到 5G。第二个数字：1=本地网络，5=漫游，2=正在搜索，3=被拒绝。",
    "Which carriers are aggregated right now. No field decode yet: this box returns pcell_state=5, which the (5-series) manual says can't happen — don't trust positional decodes until that's resolved.": "显示当前聚合的载波。字段尚未完全解析：本设备返回 pcell_state=5，但 5 系列手册认为该值不应出现；问题解决前不要依赖字段位置解析。",
    "Full firmware build string. Quote this when reporting AT behaviour — AT command sets are firmware-specific.": "显示完整固件构建字符串。报告 AT 行为时应附上该信息，因为 AT 命令集与固件版本相关。",
    "Manufacturer, model and revision. The universal 'what am I talking to'.": "显示制造商、型号和修订版本，用于确认当前通信的 Modem 身份。",
    "Service provider name as the SIM reports it — not what the tower advertises. The last field is the registered PLMN.": "显示 SIM 报告的服务提供商名称，并非基站广播名称。最后一个字段是当前注册的 PLMN。",
    "Everything about the cell you're camped on — PCI, ARFCN, band, and the three numbers that matter (RSRP, RSRQ, SINR).": "显示当前驻留小区的详细信息，包括 PCI、ARFCN、频段及 RSRP、RSRQ、SINR。",
    "The one signal read every modem ever made understands. RSSI 0-31 (99 = unknown), bit error rate.": "几乎所有 Modem 都支持的通用信号查询。RSSI 范围 0–31，99 表示未知，并返回误码率。",
    "Save/back up modem NV so a SIM1 change (e.g. an IMEI write) survives reboot. The '1' selects the backup action; QPRTPARA=? on this box returns (1-4).": "保存/备份 Modem 非易失数据，使 SIM1 的更改（例如写入 IMEI）在重启后保留。参数 1 表示执行备份；本设备的 QPRTPARA=? 返回范围为 1–4。",
    "The save step for SIM2 / eSIM changes — the community reports this is the correct sequence for slot 2, distinct from SIM1's QPRTPARA.": "用于保存 SIM2/eSIM 更改。社区报告称这是卡槽 2 的正确保存步骤，与 SIM1 使用的 QPRTPARA 不同。",
    "Write the IMEI for SIM1's subscription (index 1,7). A community IMEI-repair step — must be followed by a save (QPRTPARA=1) and a reboot, or it won't stick.": "写入 SIM1 的 IMEI（索引 1,7）。这是社区提供的 IMEI 修复步骤；随后必须执行 QPRTPARA=1 保存并重启，否则不会持久生效。",
    "Airplane mode at the modem. 0 is off, 1 is full function. Forces re-registration on the way back up.": "控制 Modem 飞行模式：0 关闭无线功能，1 恢复完整功能。重新开启时会强制重新注册网络。",
    "Writes NV immediately — there is no commit step; it survives reboot, reflash and factory reset. GL re-applies its own stored config on cellular_manager restart, so prefer the Bands tab (confirm-or-revert + durable) over this raw form. Lock onto a band with no coverage and you lose the link.": "会立即写入非易失存储，没有额外的提交步骤；重启、重刷固件和恢复出厂设置后仍然保留。cellular_manager 重启时 GL.iNet 会重新应用自身保存的配置，因此建议优先使用“频段管理”页面。若锁定到没有覆盖的频段，连接将中断。",
    "Set-side UNVERIFIED. The query form returns \",0\" when unlocked, so \",0\" to clear is plausible — confirm on a box you can reach out-of-band before relying on it.": "写入操作尚未验证。查询在未锁定时返回“,0”，因此用“,0”解除锁定在逻辑上合理；依赖此操作前，请在具备带外访问能力的设备上验证。",
    "Set-side semantics are NOT fully mapped (scs encoding, persistence). If that cell goes away, so does your connection. Syntax is from the box's own test form; nobody has verified a successful set yet.": "写入语义尚未完全确认，包括 SCS 编码和持久化方式。如果目标小区消失，连接也会中断。目前尚无人验证成功写入。",
    "Set-side semantics are NOT fully mapped on the RG650V (mode 0-10 meaning, persistence vs save_ctrl). If that cell goes away, so does your connection. Syntax is from the box's own test form; nobody has verified a successful set yet.": "RG650V 的写入语义尚未完全确认，包括 mode 0–10 的含义及其持久化方式。如果目标小区消失，连接也会中断；目前尚无人验证成功写入。",
    "Action, not a query — writes NAND. The 1-4 argument mapping is not fully verified on the RG650V (community and a different-family app note both read =1 as the save/back-up step). Do not power off mid-execute; don't run it frequently (NAND wear).": "这是写入 NAND 的操作，不是查询。RG650V 上参数 1–4 的对应关系尚未完全验证。执行期间不要断电，也不要频繁运行，以免增加 NAND 磨损。",
    "Action that flushes the modem's EFS to NV. Unverified on the RG650V; argument 0 per community report. Use this (not QPRTPARA) after an EGMR write with index 1,11 (SIM2/eSIM).": "该操作把 Modem EFS 刷写到非易失存储。尚未在 RG650V 上验证；参数 0 来自社区报告。使用索引 1,11 写入 SIM2/eSIM 的 EGMR 后，应执行此命令而不是 QPRTPARA。",
    "Writes device identity to NV (survives reboot/factory reset). Changing an IMEI is LEGALLY RESTRICTED in many countries — only for restoring your own device's IMEI. Unverified on the RG650V; 1,7 = SIM1, 1,11 = SIM2/eSIM per community reports. Copy your current IMEI first: it is lost if you don't save it.": "会把设备身份写入非易失存储，重启或恢复出厂设置后仍然保留。许多国家依法限制修改 IMEI；仅可用于恢复本人设备的原始 IMEI。尚未在 RG650V 上验证。请先备份当前 IMEI，否则可能永久丢失。",
    "Runtime only — a reboot restores the radio — but you WILL drop the cellular link (and possibly this admin session) for ~20 seconds.": "仅修改当前运行状态，重启后会恢复无线模块；但蜂窝连接及本管理会话可能中断约 20 秒。",
    "Colon-separated band numbers, e.g. 41:66:71. Only policy-permitted bands ever take (see policy_band).": "以冒号分隔的频段号，例如 41:66:71。只有运营商策略允许的频段才会生效（参见 policy_band）。",
    "Physical cell ID of the target cell": "目标小区的物理小区 ID",
    "NR-ARFCN of the target cell": "目标小区的 NR-ARFCN",
    "Subcarrier spacing — encoding not yet mapped (likely an index for 15/30/60 kHz)": "子载波间隔；编码尚未确认，可能是 15/30/60 kHz 对应的索引",
    "NR band number, without the n prefix": "NR 频段号，不带 n 前缀",
    "Lock strength 0-10 — exact meaning not yet mapped on this module": "锁定强度 0–10；该模块上的确切含义尚未确认",
    "EARFCN of the target cell (from the serving-cell/neighbour reads)": "目标小区的 EARFCN，可从当前服务小区或邻区查询获得",
    "The 15-digit IMEI to write (keep the quotes). This form targets SIM1 (1,7); for SIM2/eSIM use index 1,11.": "要写入的 15 位 IMEI（保留引号）。此命令针对 SIM1（1,7）；SIM2/eSIM 请使用索引 1,11。",
    "0 = radio off, 1 = full function": "0=关闭无线功能，1=完整功能"
  };

  var rules = [
    [/^carrier (.+)$/, "运营商 $1"],
    [/^(\d+) supported \/ (\d+) permitted \/ (\d+) active$/, "支持 $1 个 / 运营商允许 $2 个 / 实际可用 $3 个"],
    [/^(\d+) SA$/, "$1 个 SA 频段"],
    [/^(\d+) NSA$/, "$1 个 NSA 频段"],
    [/^(\d+) LTE$/, "$1 个 LTE 频段"],
    [/^(\d+) commands$/, "$1 条命令"],
    [/^Up to date · rev (.+)$/, "已是最新 · 版本 $1"],
    [/^rev (.+)$/, "版本 $1"],
    [/^own channel \/dev\/at_mdm0 · active SIM: (.+)$/, "独立通道 /dev/at_mdm0 · 当前 SIM：$1"],
    [/^Couldn't load the library: (.+)$/, "无法加载命令库：$1"],
    [/^updated — rev (.+)$/, "已更新——版本 $1"],
    [/^Couldn't load history: (.+)$/, "无法加载历史记录：$1"],
    [/^Couldn't load the graph: (.+)$/, "无法加载信号图表：$1"],
    [/^Couldn't load the AT console: (.+)$/, "无法加载 AT 命令页面：$1"],
    [/^Couldn't load the speed test: (.+)$/, "无法加载测速页面：$1"],
    [/^Couldn't read bands: (.+)$/, "无法读取频段：$1"],
    [/^Couldn't read lock state: (.+)$/, "无法读取锁定状态：$1"],
    [/^Couldn't load dial config: (.+)$/, "无法加载拨号配置：$1"],
    [/^Couldn't load failover config: (.+)$/, "无法加载故障切换配置：$1"],
    [/^Apply failed: (.+)$/, "应用失败：$1"],
    [/^Failover apply failed: (.+)$/, "故障切换应用失败：$1"],
    [/^Switch failed: (.+)$/, "切换失败：$1"],
    [/^Scan failed: (.+)$/, "扫描失败：$1"],
    [/^Update failed: (.+)$/, "更新失败：$1"],
    [/^Couldn't check interfaces: (.+)$/, "无法检查网络接口：$1"],
    [/^SIM ([12])$/, "SIM $1"],
    [/^SIM ([12]) \(active\) is not registered on a network right now(.*)$/, "SIM $1（当前使用）目前未注册网络$2"],
    [/^RSRP · last (\d+) min$/, "RSRP · 最近 $1 分钟"],
    [/^Sampled every 4s by the MudiModem collector, last (\d+) minutes$/, "由 MudiModem 采集器每 4 秒采样，显示最近 $1 分钟"],
    [/^Updated (.+) ago$/, "$1前更新"],
    [/^(\d+) min ago$/, "$1 分钟前"],
    [/^(\d+) minutes$/, "$1 分钟"],
    [/^(\d+) seconds$/, "$1 秒"],
    [/^Auto-reverts in (\d+)s unless kept\.$/, "若不保留，将在 $1 秒后自动恢复。"],
    [/^Reverting in (\d+)s$/, "$1 秒后恢复"],
    [/^Testing (.+)…$/, "正在测试$1…"],
    [/^Every (.+)$/, "每隔 $1"],
    [/^Status: (.+)$/, "状态：$1"],
    [/^Error: (.+)$/, "错误：$1"]
  ];

  function storedMode() {
    try { return window.localStorage.getItem(KEY) || "auto"; } catch (_) { return "auto"; }
  }

  function adminLanguage() {
    var candidates = [
      document.documentElement && document.documentElement.lang,
      document.body && document.body.getAttribute("lang"),
      window.GL_LANGUAGE, window.language, window.locale
    ];
    try {
      ["language", "lang", "locale", "gl-language", "oui-language"].forEach(function (key) {
        candidates.push(window.localStorage.getItem(key));
      });
    } catch (_) {}
    for (var i = 0; i < candidates.length; i++) {
      var value = String(candidates[i] || "").toLowerCase();
      if (/^zh([_-]|$)|chinese|简体|中文/.test(value)) return "zh-CN";
      if (/^en([_-]|$)|english/.test(value)) return "en";
    }
    return /^zh([_-]|$)/i.test((window.navigator && window.navigator.language) || "") ? "zh-CN" : "en";
  }

  function language() {
    var mode = storedMode();
    return mode === "auto" ? adminLanguage() : mode;
  }

  function translate(value) {
    if (language() !== "zh-CN") return value;
    if (zh[value] != null) return zh[value];
    for (var i = 0; i < rules.length; i++) {
      if (rules[i][0].test(value)) return value.replace(rules[i][0], rules[i][1]);
    }
    // Vue may merge adjacent render-function strings into one DOM text node.
    // Translate known long fragments inside that merged node as well as exact
    // labels. Short labels stay exact-only so technical values are untouched.
    var translated = value;
    Object.keys(zh).sort(function (a, b) { return b.length - a.length; }).forEach(function (key) {
      var needle = key.trim();
      if (needle.length < 12 || translated.indexOf(needle) < 0) return;
      translated = translated.split(needle).join(zh[key]);
    });
    return translated;
  }

  function remember(node, value) {
    if (originals && !originals.has(node)) originals.set(node, value);
    else if (!originals && node.__mmOriginal == null) node.__mmOriginal = value;
  }

  function setOriginal(node, value) {
    if (originals) originals.set(node, value);
    else node.__mmOriginal = value;
  }

  function original(node) {
    return originals ? originals.get(node) : node.__mmOriginal;
  }

  function lastRendered(node) {
    return rendered ? rendered.get(node) : node.__mmRendered;
  }

  function setLastRendered(node, value) {
    if (rendered) rendered.set(node, value);
    else node.__mmRendered = value;
  }

  function localizedText(base) {
    var leading = (base.match(/^\s*/) || [""])[0];
    var trailing = (base.match(/\s*$/) || [""])[0];
    var core = base.slice(leading.length, base.length - trailing.length);
    return leading + (language() === "zh-CN" ? translate(core) : core) + trailing;
  }

  function translateNode(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      var current = node.nodeValue;
      if (!current || !current.trim()) return;
      var base = original(node);
      if (base == null) {
        remember(node, current); base = current;
      } else {
        // Vue reuses text nodes for reactive branches. If their new value is
        // neither the stored source nor the exact value we last rendered, Vue
        // has supplied fresh source text; adopt it instead of restoring stale
        // UI. Comparing with the last rendering is essential during a language
        // switch: current is still Chinese while localizedText(base) has
        // already become English.
        var previous = lastRendered(node);
        if (current !== base && current !== previous) {
          setOriginal(node, current);
          base = current;
        }
      }
      var next = localizedText(base);
      if (node.nodeValue !== next) node.nodeValue = next;
      setLastRendered(node, next);
      return;
    }
    if (node.nodeType !== 1) return;
    ["title", "placeholder", "aria-label"].forEach(function (attr) {
      if (!node.hasAttribute(attr)) return;
      var prop = "__mmOriginal_" + attr;
      if (node[prop] == null) node[prop] = node.getAttribute(attr);
      var next = language() === "zh-CN" ? translate(node[prop]) : node[prop];
      if (node.getAttribute(attr) !== next) node.setAttribute(attr, next);
    });
    for (var child = node.firstChild; child; child = child.nextSibling) translateNode(child);
  }

  function addPicker(root) {
    if (!root || root.querySelector(".mmi-picker")) return;
    var box = document.createElement("label");
    box.className = "mmi-picker";
    box.setAttribute("data-mmi-ignore", "1");
    box.style.cssText = "display:flex;justify-content:flex-end;align-items:center;gap:6px;margin:0 0 8px;font-size:12px;color:var(--text-weak)";
    var label = document.createElement("span");
    label.textContent = language() === "zh-CN" ? "语言" : "Language";
    var select = document.createElement("select");
    select.style.cssText = "font:inherit;color:var(--text-regular);background:var(--background-card);border:1px solid var(--border);border-radius:3px;padding:4px 7px";
    [["auto", "自动 / Auto"], ["zh-CN", "简体中文"], ["en", "English"]].forEach(function (item) {
      var option = document.createElement("option");
      option.value = item[0]; option.textContent = item[1];
      if (storedMode() === item[0]) option.selected = true;
      select.appendChild(option);
    });
    select.addEventListener("change", function () {
      try { window.localStorage.setItem(KEY, select.value); } catch (_) {}
      api.refresh();
      notifyLanguage();
    });
    box.appendChild(label); box.appendChild(select);
    root.insertBefore(box, root.firstChild);
  }

  function refresh() {
    busy = true;
    var all = document.querySelectorAll(roots);
    for (var i = 0; i < all.length; i++) {
      if (!all[i].parentElement || !all[i].parentElement.closest(roots)) addPicker(all[i]);
      translateNode(all[i]);
      var pickerLabel = all[i].querySelector(".mmi-picker span");
      if (pickerLabel) pickerLabel.textContent = language() === "zh-CN" ? "语言" : "Language";
    }
    var titles = document.querySelectorAll('[href*="mudimodem"],[data-route*="mudimodem"]');
    for (var j = 0; j < titles.length; j++) translateNode(titles[j]);
    // GL's side navigation may not expose a route/href attribute. Walk text
    // nodes, but translate only this exact extension label so the rest of the
    // stock admin UI remains strictly out of scope.
    var walkGlobal = function (node) {
      if (!node) return;
      if (node.nodeType === 3) {
        var base = original(node);
        if (base == null) base = node.nodeValue || "";
        if (base.trim() === "Modem") translateNode(node);
        return;
      }
      for (var child = node.firstChild; child; child = child.nextSibling) walkGlobal(child);
    };
    walkGlobal(document.body);
    busy = false;
  }

  function notifyLanguage() {
    try {
      window.dispatchEvent(new CustomEvent("mudimodem-language-change",
        { detail: { language: language(), mode: storedMode() } }));
    } catch (_) {}
  }

  function start() {
    refresh();
    notifyLanguage();
    if (observer || typeof MutationObserver === "undefined") return;
    observer = new MutationObserver(function (changes) {
      if (busy) return;
      var relevant = false;
      for (var i = 0; i < changes.length; i++) {
        var target = changes[i].target.nodeType === 1 ? changes[i].target : changes[i].target.parentElement;
        if (target && target.closest && target.closest(roots)) { relevant = true; break; }
      }
      if (relevant) window.requestAnimationFrame(refresh);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ["title", "placeholder", "aria-label", "lang"] });
  }

  var api = {
    start: start,
    refresh: refresh,
    t: translate,
    getLanguage: language,
    getMode: storedMode,
    setMode: function (mode) {
      if (["auto", "zh-CN", "en"].indexOf(mode) < 0) return false;
      try { window.localStorage.setItem(KEY, mode); } catch (_) { return false; }
      refresh(); notifyLanguage(); return true;
    },
    translateNode: translateNode,
    dictionary: zh
  };
  window.MudiModemI18n = api;
  start();
})(window, document);

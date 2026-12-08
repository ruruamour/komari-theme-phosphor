import "./style.css";
import { startApp, pref, on as isOn } from "../../core/app.js";
import { refs, setText, setHTML, setAttr, toggle, reorder, esc, debounce } from "../../core/dom.js";
import * as F from "../../core/format.js";
import { t, extend, getLang } from "../../core/i18n.js";
import { flagSrc, level } from "../../core/meta.js";
import { TimeChart } from "../../core/chart.js";
import { SORTS, matches } from "../../core/store.js";
import { createSeries, availableRanges } from "../../core/detail.js";
import { bannerHTML, distroLogo } from "./ascii.js";
import { cbar, bgraph, initMetrics } from "./term.js";

extend({
  zh: {
    pxFleet: "集群",
    pxNet: "网络",
    pxNodes: "节点",
    pxCpu: "处理器",
    pxHistory: "历史",
    pxPing: "延迟",
    pxWin: "总览",
    colSt: "状态",
    colNode: "节点",
    colRegion: "地区",
    colCpu: "CPU%",
    colMem: "内存%",
    colDisk: "磁盘%",
    colUp: "上行",
    colDown: "下行",
    colTraffic: "流量",
    colLoad: "负载",
    colUptime: "运行",
    colPing: "延迟",
    kFilter: "过滤",
    kGroup: "分组",
    kSort: "排序",
    kView: "视图",
    kOpen: "打开",
    kMove: "移动",
    kBack: "返回",
    kNode: "切换节点",
    kRange: "范围",
    kClear: "清除",
    filterPh: "过滤节点…",
    seen: "最后上报 {t}",
    neverSeen: "从未上报",
    hint: "按 / 过滤 · j/k 移动 · ⏎ 打开 · v 切换视图",
    nodesLine: "{n} 个节点 · {g} 个分组 · {r} 个地区",
    kvOnline: "在线",
    kvRegions: "地区",
    kvCores: "核心",
    kvProcs: "进程",
    kvConns: "连接",
    kvTraffic: "流量",
    kvLoad: "均负载",
    kvPing: "延迟中位",
    peak: "峰值",
    rx: "下行",
    tx: "上行",
    now: "现在",
    nfOs: "系统",
    nfKernel: "内核",
    nfUptime: "运行",
    nfCpu: "处理器",
    nfMem: "内存",
    nfSwap: "交换",
    nfDisk: "磁盘",
    nfArch: "架构",
    nfVirt: "虚拟化",
    nfRegion: "地区",
    nfLoad: "负载",
    nfProc: "进程",
    nfConn: "连接",
    nfTraffic: "流量",
    nfGroup: "分组",
    nfBilling: "账单",
    nfQuota: "配额",
    nfTags: "标签",
    taskCol: "任务",
    lastCol: "最新",
    connRefused: "连接被拒绝",
    permDenied: "权限不足",
    noSuchNode: "没有这个节点",
    retry: "重试",
    cdHome: "cd ~",
    booting: "正在连接",
    loadingNodes: "加载节点",
    noneShown: "没有匹配的节点",
  },
  en: {
    pxFleet: "fleet",
    pxNet: "net",
    pxNodes: "nodes",
    pxCpu: "cpu",
    pxHistory: "history",
    pxPing: "ping",
    pxWin: "fleet",
    colSt: "ST",
    colNode: "NODE",
    colRegion: "REGION",
    colCpu: "CPU%",
    colMem: "MEM%",
    colDisk: "DISK%",
    colUp: "NET↑",
    colDown: "NET↓",
    colTraffic: "TRAFFIC",
    colLoad: "LOAD",
    colUptime: "UPTIME",
    colPing: "LATENCY",
    kFilter: "Filter",
    kGroup: "Group",
    kSort: "Sort",
    kView: "View",
    kOpen: "Open",
    kMove: "Move",
    kBack: "Back",
    kNode: "Node",
    kRange: "Range",
    kClear: "Clear",
    filterPh: "filter nodes…",
    seen: "last seen {t}",
    neverSeen: "never seen",
    hint: "press / to filter · j/k to move · ⏎ to open · v to switch view",
    nodesLine: "{n} nodes · {g} groups · {r} regions",
    kvOnline: "online",
    kvRegions: "regions",
    kvCores: "cores",
    kvProcs: "procs",
    kvConns: "conns",
    kvTraffic: "traffic",
    kvLoad: "avg load",
    kvPing: "median rtt",
    peak: "peak",
    rx: "rx",
    tx: "tx",
    now: "now",
    nfOs: "OS",
    nfKernel: "Kernel",
    nfUptime: "Uptime",
    nfCpu: "CPU",
    nfMem: "Memory",
    nfSwap: "Swap",
    nfDisk: "Disk",
    nfArch: "Arch",
    nfVirt: "Virt",
    nfRegion: "Region",
    nfLoad: "Load",
    nfProc: "Processes",
    nfConn: "Connections",
    nfTraffic: "Traffic",
    nfGroup: "Group",
    nfBilling: "Billing",
    nfQuota: "Quota",
    nfTags: "Tags",
    taskCol: "TASK",
    lastCol: "LAST",
    connRefused: "connection refused",
    permDenied: "permission denied",
    noSuchNode: "no such node",
    retry: "retry",
    cdHome: "cd ~",
    booting: "connecting",
    loadingNodes: "loading nodes",
    noneShown: "no matching nodes",
  },
});

/* ---------------------------------------------------------------- helpers */
const SORT_KEYS = ["default", "name", "cpu", "mem", "traffic", "region"];
const SORT_LABEL = { default: "default", name: "name", cpu: "cpu", mem: "mem", traffic: "traffic", region: "region" };
const sortLabel = (k) => (getLang() === "zh" ? t("sort" + k[0].toUpperCase() + k.slice(1)) : SORT_LABEL[k] || k);
const flag = (cc) => `<img class="flag" src="${flagSrc(cc)}" alt="${esc(cc)}" width="16" height="12" decoding="async">`;
const lvl = (p) => level(p);
const latLvl = (ms) => (ms == null ? "na" : ms < 180 ? "ok" : ms < 300 ? "warn" : "crit");
const lossLvl = (l) => (l == null ? "na" : l < 0.5 ? "ok" : l < 2 ? "warn" : "crit");
/** Compact byte value, at most 4 glyphs: "1.9T", "12T", "512G". */
function short(n) {
  const p = F.bytesParts(n);
  const v = Number(p.value);
  const u = p.unit === "B" ? "B" : p.unit[0];
  return `${v >= 10 || p.unit === "B" ? Math.round(v) : v.toFixed(1)}${u}`;
}
const rateS = (n) => `${short(n)}/s`;
const pct1 = (p) => (p >= 99.95 ? "100" : p.toFixed(1));
const bestPing = (v) => {
  let b = null;
  for (const p of v.ping) if (p.avg > 0 && (b == null || p.avg < b)) b = p.avg;
  return b;
};
const msS = (x) => (x == null ? "–" : `${x >= 100 ? Math.round(x) : x.toFixed(1)}`);
const seen = (v) => (v.time ? t("seen", { t: F.ago(v.time) }) : t("neverSeen"));
const coresTxt = (n) => (n === 1 && getLang() === "en" ? "1 core" : t("coresN", { n }));
const pairShort = (used, total) => `${short(used)}/${short(total)}`;

/** Trend (1h, 1-min) merged with live samples → { t, v } for one field. */
// 1-minute trend (last bucket blended live by the store) when available; raw live
// samples otherwise. Never mix both resolutions in one graph.
function merged(tr, live, key) {
  const arr = tr?.[key];
  if (arr && arr.some((v) => v != null)) return { t: tr.t.slice(), v: arr.slice() };
  return { t: live.map((s) => s.t), v: live.map((s) => s[key] ?? null) };
}
const peak = (arr) => arr.reduce((m, x) => (x != null && x > m ? x : m), 0);

const meter = (k, label, suffix = true) => `<div class="meter" data-k="${k}">
    <span class="m-l">${label}</span><span class="m-br">[</span><span class="m-bar" data-r="${k}Bar"></span><span class="m-v" data-r="${k}V">–</span><span class="m-br">]</span>${suffix ? `<span class="m-s" data-r="${k}S"></span>` : ""}
  </div>`;

function setMeter(r, k, p, on = true, sub) {
  cbar(r[k + "Bar"], on ? p : 0, on ? lvl(p) : "off");
  setText(r[k + "V"], on ? `${pct1(p)}%` : "–");
  setAttr(r[k + "V"], "data-l", on ? lvl(p) : "off");
  if (sub != null) setText(r[k + "S"], sub);
}

const isTyping = () => /^(input|textarea|select)$/i.test(document.activeElement?.tagName || "");

/* ------------------------------------------------------------------ shell */
let SH = null;
const shell = {
  mount(root, ctx) {
    SH = this;
    this.ctx = ctx;
    root.innerHTML = `
      <header class="tmux" data-r="bar">
        <nav class="tm-l">
          <a class="tm-sess" href="/" data-nav data-r="sess">komari</a>
          <a class="tm-win" href="/" data-nav data-r="w0"><i>0</i>:<span>${t("pxWin")}</span><b data-r="w0m"></b></a>
          <a class="tm-win" href="/" data-nav data-r="w1" hidden><i>1</i>:<span data-r="w1n"></span><b data-r="w1m"></b></a>
        </nav>
        <div class="tm-r">
          <span class="tm-net"><span class="u">↑ <b data-r="up">–</b></span><span class="d">↓ <b data-r="down">–</b></span></span>
          <span class="tm-on" data-r="onWrap"><b data-r="on">–</b>/<span data-r="tot">–</span> up</span>
          <span class="tm-clock" data-r="clock">--:--:--</span>
          <button class="tm-btn" type="button" data-r="lang" title="${t("language")}"><span class="${getLang() === "zh" ? "on" : ""}">中</span>/<span class="${getLang() === "en" ? "on" : ""}">EN</span></button>
          <a class="tm-btn" href="/admin" title="${t("admin")}">admin</a>
        </div>
      </header>
      <main class="main" data-r="main"></main>
      <footer class="keys" data-r="keys"><div class="k-l" data-r="keyL"></div><div class="k-r"><span class="conn" data-r="conn" data-s="connecting"><i></i><span data-r="connT">${t("connecting")}</span></span><span class="ver" data-r="ver"></span></div></footer>
      <div class="crt" aria-hidden="true"></div>`;
    this.r = refs(root);
    this.r.lang.addEventListener("click", () => ctx.setLang(getLang() === "zh" ? "en" : "zh"));
    this.r.keyL.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]");
      if (b) this.keyItems?.[Number(b.dataset.i)]?.run?.();
    });
    const tick = () => setText(this.r.clock, F.clock());
    tick();
    setInterval(tick, 1000);
    initMetrics();
    this.r.main.innerHTML = bootScreen();
    return this.r.main;
  },
  info() {
    const { info } = this.ctx.store.state;
    const s = this.ctx.settings;
    const root = document.documentElement;
    root.dataset.tint = String(s.color || "Green").toLowerCase();
    root.dataset.crt = isOn(s.crt ?? true) ? "1" : "0";
    setText(this.r.sess, info?.sitename || "komari");
    this.ctx.title();
  },
  route(route) {
    const home = route.name !== "instance";
    setText(this.r.w0m, home ? "*" : "-");
    toggle(this.r.w0, "on", home);
    toggle(this.r.w1, "on", !home);
    setText(this.r.w1m, home ? "" : "*");
  },
  /** Second tmux window: the node currently selected (home) or open (detail). */
  setNode(v) {
    if (!v) {
      this.r.w1.hidden = true;
      return;
    }
    this.r.w1.hidden = false;
    setText(this.r.w1n, v.name);
    setAttr(this.r.w1, "href", `/instance/${encodeURIComponent(v.uuid)}`);
  },
  keys(items) {
    this.keyItems = items;
    this.r.keyL.innerHTML = items.map((k, i) => `<button type="button" data-i="${i}"><kbd>${esc(k.k)}</kbd><span>${esc(k.label)}</span></button>`).join("");
  },
  update(type) {
    const st = this.ctx.store.state;
    const r = this.r;
    if (type === "status" || type === "ready" || type === "conn") {
      setAttr(r.conn, "data-s", st.conn);
      setText(r.connT, st.conn === "live" ? t("live") : st.conn === "stale" ? t("reconnecting") : t("connecting"));
      const f = st.fleet;
      if (f) {
        setText(r.up, rateS(f.up));
        setText(r.down, rateS(f.down));
        setText(r.on, String(f.online));
        setText(r.tot, String(f.total));
        setAttr(r.onWrap, "data-l", f.offline ? "warn" : "ok");
      }
    }
    if (type === "version" && st.version?.version) setText(r.ver, `komari ${st.version.version}`);
    if ((type === "private" || type === "error") && !st.ready) {
      renderBlocked(r.main, st);
      document.documentElement.dataset.ready = "1";
    }
  },
};

function bootScreen() {
  const host = location.host || "localhost";
  return `<section class="boot">
    <p><span class="ts">[ 0.000000]</span> komari: ${esc(t("booting"))} ${esc(host)}</p>
    <p><span class="ts">[ 0.004211]</span> rpc2: GET /api/public <span class="okk">ok</span></p>
    <p><span class="ts">[ 0.009874]</span> ${esc(t("loadingNodes"))} <span class="spin"></span></p>
  </section>`;
}

function renderBlocked(main, st) {
  const priv = st.private;
  const msg = priv ? t("permDenied") : t("connRefused");
  main.innerHTML = `<section class="blocked frame">
    <header class="ft"><b>${priv ? "ssh" : "error"}</b></header>
    <p class="cmd"><span class="ps">$</span> komari attach ${esc(location.host)}</p>
    <p class="err">komari: ${esc(msg)}${priv ? " (publickey)" : ""}</p>
    <p class="dim">${esc(priv ? t("privateHint") : st.error?.message || t("stale"))}</p>
    <p class="act">${priv ? `<a class="btn" href="/admin">[ ${esc(t("login"))} ]</a>` : `<button class="btn" type="button" onclick="location.reload()">[ ${esc(t("retry"))} ]</button>`}<span class="cursor"></span></p>
  </section>`;
}

/* ------------------------------------------------------------------- home */
function HomeView(outlet, ctx) {
  const { store } = ctx;
  const prefs = { group: pref("ph-group", "all"), sort: pref("ph-sort", "default"), view: pref("ph-view", "") };
  const S = { group: prefs.group.get(), sort: prefs.sort.get(), view: prefs.view.get(), q: "", sel: null, list: [] };
  if (!SORT_KEYS.includes(S.sort)) S.sort = "default";
  const rows = new Map();
  const panes = new Map();
  let r = null;
  let built = false;
  let groupsKey = "";
  if (!store.state.ready) outlet.innerHTML = bootScreen();

  const col = (k, label, sort, cls = "") => `<span class="c c-${k} ${cls}"${sort ? ` data-sort="${sort}"` : ""}>${label}</span>`;

  function build() {
    const showBanner = isOn(ctx.settings.showBanner ?? true);
    S.view = S.view === "table" || S.view === "panes" ? S.view : ctx.settings.defaultView === "panes" ? "panes" : "table";
    const info = store.state.info || {};
    const host = (String(info.sitename || "").toLowerCase().match(/[a-z0-9][a-z0-9-]*/) || ["komari"])[0];
    const user = store.state.me?.logged_in ? "root" : "guest";
    const desc = String(info.description || "").split(/\n+/).filter(Boolean);
    outlet.innerHTML = `
      ${
        showBanner
          ? `<section class="banner">
        <pre class="ban-art" aria-label="KOMARI">${bannerHTML()}</pre>
        <div class="ban-txt">
          ${desc.map((d) => `<p class="cm"># ${esc(d)}</p>`).join("")}
          <p class="cm" data-r="bLine"></p>
          <p class="cm hint"># ${esc(t("hint"))}</p>
          <p class="prompt"><span class="pu">${user}@${esc(host)}</span>:<span class="pp">~</span>$ <span class="pc">komari top --live</span><span class="cursor"></span></p>
        </div>
      </section>`
          : ""
      }
      <section class="dash">
        <article class="frame f-fleet">
          <header class="ft"><sup>1</sup><b>${t("pxFleet")}</b></header><span class="fr" data-r="fleetR"></span>
          <div class="meters">${meter("cpu", "CPU")}${meter("mem", "MEM")}${meter("dsk", "DSK")}</div>
          <div class="kvs">
            <div class="kv"><span>${t("kvOnline")}</span><i></i><b data-r="kOnline"></b></div>
            <div class="kv"><span>${t("kvRegions")}</span><i></i><b data-r="kRegions"></b></div>
            <div class="kv"><span>${t("kvCores")}</span><i></i><b data-r="kCores"></b></div>
            <div class="kv"><span>${t("kvProcs")}</span><i></i><b data-r="kProcs"></b></div>
            <div class="kv"><span>${t("kvConns")}</span><i></i><b data-r="kConns"></b></div>
            <div class="kv"><span>${t("kvTraffic")}</span><i></i><b data-r="kTraffic"></b></div>
            <div class="kv"><span>${t("kvLoad")}</span><i></i><b data-r="kLoad"></b></div>
            <div class="kv"><span>${t("kvPing")}</span><i></i><b data-r="kPing"></b></div>
          </div>
        </article>
        <article class="frame f-net">
          <header class="ft"><sup>2</sup><b>${t("pxNet")}</b></header><span class="fr">60m</span>
          <div class="nrow d"><span class="nl">↓ ${t("rx")}</span><b data-r="rx">–</b><span class="pk">${t("peak")} <b data-r="rxPk">–</b></span></div>
          <div class="bg bg-d" data-r="gDown"></div>
          <div class="base"></div>
          <div class="bg bg-u" data-r="gUp"></div>
          <div class="nrow u"><span class="nl">↑ ${t("tx")}</span><b data-r="tx">–</b><span class="pk">${t("peak")} <b data-r="txPk">–</b></span></div>
          <div class="ticks"><span>-60m</span><span>-45m</span><span>-30m</span><span>-15m</span><span>${t("now")}</span></div>
        </article>
      </section>
      <section class="frame f-nodes">
        <header class="ft"><sup>3</sup><b>${t("pxNodes")}</b></header><span class="fr" data-r="count"></span>
        <div class="toolbar">
          <nav class="tabs" data-r="tabs"></nav>
          <div class="tools">
            <label class="filter"><span>/</span><input data-r="q" type="search" placeholder="${esc(t("filterPh"))}" autocomplete="off" spellcheck="false"></label>
            <button class="tool" type="button" data-r="sortBtn" title="s">${t("kSort").toLowerCase()}:<b data-r="sortName"></b></button>
            <div class="vt" data-r="vt"><button type="button" data-v="table">table</button><button type="button" data-v="panes">panes</button></div>
          </div>
        </div>
        <div class="tbl" data-r="tbl">
          <div class="th" data-r="th">
            ${col("st", t("colSt"), "default")}${col("node", t("colNode"), "name")}${col("rg", t("colRegion"), "region")}
            ${col("cpu", t("colCpu"), "cpu", "num")}${col("mem", t("colMem"), "mem", "num")}${col("dsk", t("colDisk"), "", "num")}
            ${col("nu", t("colUp"), "", "num")}${col("nd", t("colDown"), "", "num")}${col("tr", t("colTraffic"), "traffic", "num")}
            ${col("ld", t("colLoad"), "", "num")}${col("ut", t("colUptime"), "", "num")}${col("lat", t("colPing"), "", "num")}
          </div>
          <div class="tb" data-r="tb"></div>
        </div>
        <div class="panes" data-r="panes"></div>
        <p class="empty" data-r="empty" hidden>-- ${esc(t("noneShown"))} --</p>
      </section>`;
    r = refs(outlet);

    r.q.addEventListener(
      "input",
      debounce(() => {
        S.q = r.q.value;
        apply();
      }, 60),
    );
    r.q.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        r.q.value = "";
        S.q = "";
        apply();
        r.q.blur();
      } else if (e.key === "Enter" || e.key === "ArrowDown") {
        e.preventDefault();
        r.q.blur();
      }
    });
    r.sortBtn.addEventListener("click", () => cycleSort());
    r.vt.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-v]");
      if (b) setView(b.dataset.v);
    });
    r.th.addEventListener("click", (e) => {
      const c = e.target.closest("[data-sort]");
      if (c) setSort(c.dataset.sort);
    });
    r.tabs.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-g]");
      if (b) setGroup(b.dataset.g);
    });
    document.addEventListener("keydown", onKey);
    SH.keys([
      { k: "/", label: t("kFilter"), run: () => r.q.focus() },
      { k: "g", label: t("kGroup"), run: () => cycleGroup() },
      { k: "s", label: t("kSort"), run: () => cycleSort() },
      { k: "v", label: t("kView"), run: () => setView(S.view === "table" ? "panes" : "table") },
      { k: "j/k", label: t("kMove"), run: () => move(1) },
      { k: "⏎", label: t("kOpen"), run: () => open() },
    ]);
    syncView();
    syncSort();
    built = true;
  }

  /* ---- interaction */
  function setView(v) {
    S.view = v;
    prefs.view.set(v);
    syncView();
    updateAll();
  }
  function syncView() {
    for (const b of r.vt.querySelectorAll("button")) setAttr(b, "aria-pressed", String(b.dataset.v === S.view));
    r.tbl.hidden = S.view !== "table";
    r.panes.hidden = S.view !== "panes";
  }
  function setSort(k) {
    S.sort = k;
    prefs.sort.set(k);
    syncSort();
    apply();
  }
  function cycleSort() {
    setSort(SORT_KEYS[(SORT_KEYS.indexOf(S.sort) + 1) % SORT_KEYS.length]);
  }
  function syncSort() {
    setText(r.sortName, sortLabel(S.sort));
    for (const c of r.th.querySelectorAll("[data-sort]")) toggle(c, "sorted", c.dataset.sort === S.sort && S.sort !== "default");
  }
  function setGroup(g) {
    S.group = g;
    prefs.group.set(g);
    renderTabs(true);
    apply();
  }
  function cycleGroup() {
    const gs = ["all", ...store.fleet.groups];
    setGroup(gs[(gs.indexOf(S.group) + 1) % gs.length]);
  }
  function move(d) {
    const L = S.list;
    if (!L.length) return;
    const i = L.findIndex((v) => v.uuid === S.sel);
    const n = i < 0 ? 0 : Math.max(0, Math.min(L.length - 1, i + d));
    select(L[n].uuid, true);
  }
  function select(uuid, scroll) {
    S.sel = uuid;
    for (const [id, row] of rows) toggle(row.el, "sel", id === uuid);
    for (const [id, p] of panes) toggle(p.el, "sel", id === uuid);
    SH.setNode(store.view(uuid));
    if (scroll) {
      const el = (S.view === "table" ? rows : panes).get(uuid)?.el;
      el?.scrollIntoView({ block: "nearest" });
    }
  }
  function open() {
    if (S.sel) ctx.navigate(`/instance/${encodeURIComponent(S.sel)}`);
  }
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || isTyping()) return;
    const k = e.key;
    const map = {
      j: () => move(1),
      ArrowDown: () => move(1),
      k: () => move(-1),
      ArrowUp: () => move(-1),
      Home: () => move(-1e9),
      End: () => move(1e9),
      Enter: open,
      "/": () => r.q.focus(),
      g: cycleGroup,
      s: cycleSort,
      v: () => setView(S.view === "table" ? "panes" : "table"),
    };
    if (map[k]) {
      e.preventDefault();
      map[k]();
    }
  }

  /* ---- tabs */
  function renderTabs(force) {
    const f = store.fleet;
    const groups = f.groups;
    const key = groups.join("|");
    if (S.group !== "all" && !groups.includes(S.group)) S.group = "all";
    if (key !== groupsKey || force) {
      groupsKey = key;
      r.tabs.innerHTML = ["all", ...groups]
        .map(
          (g, i) =>
            `<button type="button" data-g="${esc(g)}" class="${g === S.group ? "on" : ""}"><i>${i}</i>:<span>${esc(g === "all" ? t("all") : g)}</span><small data-count="${esc(g)}"></small><b>${g === S.group ? "*" : ""}</b></button>`,
        )
        .join("");
    }
    for (const s of r.tabs.querySelectorAll("[data-count]")) {
      const g = s.dataset.count;
      setText(s, String(g === "all" ? f.total : store.views.filter((v) => v.group === g).length));
    }
  }

  /* ---- table rows */
  function createRow(v) {
    const a = document.createElement("a");
    a.className = "tr";
    a.href = `/instance/${encodeURIComponent(v.uuid)}`;
    a.dataset.nav = "";
    const mb = (k, label) => `<span class="c c-${k} mb"><em>${label}</em><span class="mbar" data-r="${k}B"></span><span class="mv" data-r="${k}V"></span></span>`;
    a.innerHTML = `
      <span class="c c-st" data-r="st"></span>
      <span class="c c-node"><i class="dot"></i>${flag(v.cc)}<b data-r="name"></b><small data-r="os"></small></span>
      <span class="c c-rg"><b data-r="cc"></b><small data-r="country"></small></span>
      ${mb("cpu", "CPU")}${mb("mem", "MEM")}${mb("dsk", "DSK")}
      <span class="c c-nu num" data-r="nu"></span>
      <span class="c c-nd num" data-r="nd"></span>
      <span class="c c-net num" data-r="net"></span>
      <span class="c c-tr num" data-r="tr"></span>
      <span class="c c-ld num" data-r="ld"></span>
      <span class="c c-ut num" data-r="ut"></span>
      <span class="c c-lat num" data-r="lat"></span>
      <span class="c c-off" data-r="off"></span>`;
    a.addEventListener("pointerenter", () => SH.setNode(store.view(v.uuid)));
    a.addEventListener("pointerleave", () => SH.setNode(store.view(S.sel)));
    const row = { el: a, r: refs(a) };
    rows.set(v.uuid, row);
    return row;
  }

  function updateRow(row, v) {
    const r = row.r;
    const on = v.online;
    toggle(row.el, "off", !on);
    setText(r.st, on ? "UP" : "DOWN");
    setText(r.name, v.name);
    setText(r.os, `${v.os.key === "linux" ? v.os.name.toLowerCase() : v.os.key}${v.os.version ? " " + v.os.version.replace(/ LTS$/, "").split(".").slice(0, 2).join(".") : ""}`);
    setText(r.cc, v.cc);
    setText(r.country, v.country);
    setAttr(r.country, "title", v.group ? `${v.country} · ${v.group}` : v.country);
    for (const [k, p] of [
      ["cpu", v.cpu],
      ["mem", v.memPct],
      ["dsk", v.diskPct],
    ]) {
      cbar(r[k + "B"], on ? p : 0, on ? lvl(p) : "off");
      setText(r[k + "V"], on ? pct1(p) : "–");
      setAttr(r[k + "V"], "data-l", on ? lvl(p) : "off");
    }
    setText(r.nu, on ? rateS(v.up) : "–");
    setText(r.nd, on ? rateS(v.down) : "–");
    setHTML(r.net, on ? `<span class="u">↑${short(v.up)}</span> <span class="d">↓${short(v.down)}</span>` : "");
    setHTML(r.tr, `<span class="u">↑</span>${short(v.totalUp)} <span class="d">↓</span>${short(v.totalDown)}`);
    setText(r.ld, on ? v.load1.toFixed(2) : "–");
    setText(r.ut, on ? F.uptime(v.uptime, 2) : "–");
    const bp = on ? bestPing(v) : null;
    setText(r.lat, bp == null ? "–" : `${Math.round(bp)}ms`);
    setAttr(r.lat, "data-l", latLvl(bp));
    setText(r.off, on ? "" : `-- ${seen(v)} --`);
  }

  /* ---- panes */
  function createPane(v) {
    const a = document.createElement("a");
    a.className = "pane frame";
    a.href = `/instance/${encodeURIComponent(v.uuid)}`;
    a.dataset.nav = "";
    a.innerHTML = `
      <header class="ft">${flag(v.cc)}<b data-r="name"></b></header><span class="fr" data-r="st"></span>
      <div class="p-sys" data-r="sys"></div>
      <div class="p-g"><div class="bg" data-r="g"></div></div>
      <div class="p-m">${meter("cpu", "CPU", false)}${meter("mem", "MEM", false)}${meter("dsk", "DSK", false)}</div>
      <div class="p-f">
        <span class="u">↑ <b data-r="up"></b></span><span class="d">↓ <b data-r="down"></b></span><span class="p-x" data-r="x"></span>
      </div>
      <div class="p-off" data-r="off"></div>`;
    const p = { el: a, r: refs(a), gk: "" };
    panes.set(v.uuid, p);
    return p;
  }

  function updatePane(p, v) {
    const r = p.r;
    const on = v.online;
    toggle(p.el, "off", !on);
    setText(r.name, v.name);
    setText(r.st, on ? "UP" : "DOWN");
    setText(
      r.sys,
      [v.os.name + (v.os.version ? " " + v.os.version.replace(/ LTS$/, "") : ""), v.cores ? `${v.cores}C` : "", v.memTotal ? short(v.memTotal) : "", v.virt]
        .filter(Boolean)
        .join(" · "),
    );
    setMeter(r, "cpu", v.cpu, on);
    setMeter(r, "mem", v.memPct, on);
    setMeter(r, "dsk", v.diskPct, on);
    setText(r.up, on ? rateS(v.up) : "–");
    setText(r.down, on ? rateS(v.down) : "–");
    setText(r.x, on ? F.uptime(v.uptime, 1) : "");
    setText(r.off, on ? "" : seen(v));
    const live = store.live(v.uuid);
    const key = `${live.length}:${live[live.length - 1]?.t}:${!!store.trend(v.uuid)}`;
    if (key !== p.gk) {
      p.gk = key;
      const m = merged(store.trend(v.uuid), live, "cpu");
      const now = Date.now();
      bgraph(r.g, { ...m, t0: now - 3600e3, t1: now, max: Math.max(20, peak(m.v) * 1.15), rows: 3 });
    }
  }

  /* ---- fleet panes */
  function updateFleet() {
    const f = store.fleet;
    setText(r.fleetR, `${f.online}/${f.total} up`);
    setMeter(r, "cpu", f.avgCpu, f.online > 0, coresTxt(f.cores));
    setMeter(r, "mem", f.memPct, f.online > 0, pairShort(f.memUsed, f.memTotal));
    setMeter(r, "dsk", f.diskPct, f.online > 0, pairShort(f.diskUsed, f.diskTotal));
    setHTML(r.kOnline, `<span class="${f.offline ? "w" : ""}">${f.online}</span>/${f.total}`);
    setText(r.kRegions, String(f.regions.size));
    setText(r.kCores, F.num(f.cores));
    setText(r.kProcs, F.num(f.procs));
    setText(r.kConns, F.num(f.conns));
    setHTML(r.kTraffic, `<span class="u">↑</span>${short(f.totalUp)} <span class="d">↓</span>${short(f.totalDown)}`);
    const onl = store.views.filter((v) => v.online);
    setText(r.kLoad, onl.length ? (onl.reduce((a, v) => a + v.load1, 0) / onl.length).toFixed(2) : "–");
    const pings = onl.map(bestPing).filter((x) => x != null).sort((a, b) => a - b);
    const med = pings.length ? pings[Math.floor(pings.length / 2)] : null;
    setText(r.kPing, med == null ? "–" : `${Math.round(med)}ms`);
    setAttr(r.kPing, "data-l", latLvl(med));
    if (r.bLine) setText(r.bLine, `# ${t("nodesLine", { n: f.total, g: f.groups.length, r: f.regions.size })}`);

    const fs = store.fleetSeries();
    const up = { t: fs.t, v: fs.up };
    const down = { t: fs.t, v: fs.down };
    const now = Date.now();
    const hi = Math.max(peak(up.v), peak(down.v)) * 1.1 || 1;
    bgraph(r.gDown, { ...down, t0: now - 3600e3, t1: now, max: hi, rows: 3 });
    bgraph(r.gUp, { ...up, t0: now - 3600e3, t1: now, max: hi, rows: 3, invert: true });
    setText(r.rx, F.rate(f.down));
    setText(r.tx, F.rate(f.up));
    setText(r.rxPk, F.rate(peak(down.v)));
    setText(r.txPk, F.rate(peak(up.v)));
  }

  /* ---- list */
  function sync() {
    for (const v of store.views) {
      if (!rows.has(v.uuid)) r.tb.append(createRow(v).el);
      if (!panes.has(v.uuid)) r.panes.append(createPane(v).el);
    }
    for (const [id, row] of rows)
      if (!store.view(id)) {
        row.el.remove();
        rows.delete(id);
        panes.get(id)?.el.remove();
        panes.delete(id);
      }
  }

  function apply() {
    if (!r) return;
    const list = store.views.filter((v) => (S.group === "all" || v.group === S.group) && matches(v, S.q)).sort(SORTS[S.sort] || SORTS.default);
    S.list = list;
    const shown = new Set(list.map((v) => v.uuid));
    for (const [map, parent] of [
      [rows, r.tb],
      [panes, r.panes],
    ]) {
      const order = list.map((v) => map.get(v.uuid)?.el).filter(Boolean);
      for (const [id, x] of map) {
        x.el.hidden = !shown.has(id);
        if (!shown.has(id)) order.push(x.el);
      }
      reorder(parent, order);
    }
    r.empty.hidden = list.length > 0;
    setText(r.count, `${list.length}/${store.views.length}`);
    if (!S.sel || !shown.has(S.sel)) S.sel = list[0]?.uuid || null;
    select(S.sel, false);
  }

  function updateAll() {
    for (const v of store.views) {
      if (S.view === "table") {
        const row = rows.get(v.uuid);
        if (row) updateRow(row, v);
      } else {
        const p = panes.get(v.uuid);
        if (p) updatePane(p, v);
      }
    }
  }

  function update(type) {
    if (!store.state.ready) return;
    if (!built) build();
    if (type === "ready" || type === "nodes" || rows.size !== store.views.length) {
      sync();
      renderTabs();
    }
    if (type === "status" || type === "ready" || type === "nodes") renderTabs();
    updateAll();
    updateFleet();
    apply();
    document.documentElement.dataset.ready = "1";
  }

  return {
    update,
    destroy() {
      document.removeEventListener("keydown", onKey);
    },
  };
}

/* --------------------------------------------------------------- instance */
const SERIES_C = { cpu: "var(--p)", mem: "var(--up)", swap: "var(--muted)", disk: "var(--warn)", down: "var(--down)", up: "var(--up)", tcp: "var(--p)", udp: "var(--down)", load: "var(--p)" };
const PING_C = ["var(--p)", "var(--down)", "var(--up)", "var(--warn)", "#ff8fab", "#8fb8ff", "#f5f5a0", "#9fe8c6"];
const SWATCH = ["#1b2620", "#ff5f56", "#3dff8c", "#ffb000", "#5c9dff", "#c3a6ff", "#5ce1e6", "#b7f0cb", "#3d6b4d", "#ff8b85", "#8affba", "#ffd166", "#8fbaff", "#dccbff", "#9aeef1", "#f0fff5"];

function InstanceView(outlet, ctx, uuid) {
  const { store } = ctx;
  let built = false;
  let missing = false;
  let r = null;
  let series = null;
  const charts = {};
  let pingChart = null;
  let gk = "";
  if (!store.state.ready) outlet.innerHTML = bootScreen();

  function chartCell(k, label) {
    return `<div class="ch" data-k="${k}">
      <div class="ch-h"><span class="ch-t">${label}</span><span class="ch-leg" data-r="${k}Leg"></span><b class="ch-now" data-r="${k}Now"></b></div>
      <div class="chart" data-r="${k}Chart"></div>
    </div>`;
  }

  function build(v) {
    const ranges = availableRanges(store.state.info);
    const logo = distroLogo(v.os.key);
    outlet.innerHTML = `
      <nav class="wins" data-r="wins"></nav>
      <div class="d-top">
        <section class="frame f-fetch">
          <header class="ft"><sup>1</sup><b>neofetch</b></header><span class="fr" data-r="state"></span>
          <div class="fetch">
            <pre class="logo" data-logo="${logo.id}" style="--c1:${logo.c1};--c2:${logo.c2}">${logo.html}</pre>
            <div class="info">
              <div class="who-w"><div class="who"><span class="wu">root</span>@<span class="wh" data-r="host"></span></div><div class="ul">${"-".repeat(64)}</div></div>
              <dl class="nf" data-r="nf"></dl>
              <div class="swatch">${[0, 1].map((row) => `<div>${SWATCH.slice(row * 8, row * 8 + 8).map((c) => `<i style="background:${c}"></i>`).join("")}</div>`).join("")}</div>
            </div>
          </div>
        </section>
        <div class="d-side">
          <section class="frame f-cpu">
            <header class="ft"><sup>2</sup><b>${t("pxCpu")}</b></header><span class="fr" data-r="cpuR"></span>
            <div class="p-g big"><div class="bg" data-r="gCpu"></div><span class="p-gv" data-r="cpuNowBig"></span></div>
            <div class="meters">${meter("cpu", "CPU")}${meter("mem", "MEM")}${meter("swp", "SWP")}${meter("dsk", "DSK")}</div>
          </section>
          <section class="frame f-net f-dnet">
            <header class="ft"><sup>3</sup><b>${t("pxNet")}</b></header><span class="fr" data-r="connR"></span>
            <div class="nrow d"><span class="nl">↓ ${t("rx")}</span><b data-r="rx">–</b><span class="pk">${t("total")} <b data-r="rxT">–</b></span></div>
            <div class="bg bg-d" data-r="gDown"></div>
            <div class="base"></div>
            <div class="bg bg-u" data-r="gUp"></div>
            <div class="nrow u"><span class="nl">↑ ${t("tx")}</span><b data-r="tx">–</b><span class="pk">${t("total")} <b data-r="txT">–</b></span></div>
          </section>
        </div>
      </div>
      <section class="frame f-hist">
        <header class="ft"><sup>4</sup><b>${t("pxHistory")}</b></header>
        <div class="fr ranges" data-r="ranges">${ranges.map((x) => `<button type="button" data-k="${x.key}">[${x.key}]</button>`).join("")}</div>
        <div class="charts" data-r="charts">
          ${chartCell("cpu", "cpu")}${chartCell("mem", "mem")}${chartCell("net", "net")}
          ${chartCell("disk", "disk")}${chartCell("conn", "conn")}${chartCell("load", "load")}
        </div>
      </section>
      <section class="frame f-ping">
        <header class="ft"><sup>5</sup><b>${t("pxPing")}</b></header><span class="fr" data-r="pingR"></span>
        <div class="ping">
          <div class="ptable" data-r="pingT"></div>
          <div class="chart ping-chart" data-r="pingChart"></div>
        </div>
      </section>`;
    r = refs(outlet);

    const base = { height: 132, pad: [8, 4, 20, 44], yTicks: 3, xTicks: 3, fillOpacity: 0.12, emptyText: t("noData") };
    const mk = (k, o) => (charts[k] = new TimeChart(r[k + "Chart"], { ...base, ...o }));
    mk("cpu", { yMax: 100, yTicks: 4, fmt: (x) => F.pct(x), axisFmt: (x) => `${x}%`, series: [{ key: "cpu", label: "cpu", color: SERIES_C.cpu }] });
    mk("mem", {
      bytes: true,
      fmt: (x) => F.bytes(x),
      axisFmt: (x) => short(x),
      series: [{ key: "mem", label: "mem", color: SERIES_C.mem }, ...(v.swapTotal ? [{ key: "swap", label: "swap", color: SERIES_C.swap, area: false, dash: "3 3" }] : [])],
    });
    mk("net", {
      bytes: true,
      fmt: (x) => F.rate(x),
      axisFmt: (x) => short(x),
      series: [
        { key: "down", label: "rx", color: SERIES_C.down },
        { key: "up", label: "tx", color: SERIES_C.up },
      ],
    });
    mk("disk", { bytes: true, fmt: (x) => F.bytes(x), axisFmt: (x) => short(x), series: [{ key: "disk", label: "disk", color: SERIES_C.disk }] });
    mk("conn", {
      fmt: (x) => F.num(x),
      axisFmt: (x) => (x >= 1000 ? `${(x / 1000).toFixed(x >= 1e4 ? 0 : 1)}k` : F.num(x)),
      series: [
        { key: "tcp", label: "tcp", color: SERIES_C.tcp },
        { key: "udp", label: "udp", color: SERIES_C.udp, area: false },
      ],
    });
    mk("load", { fmt: (x) => x.toFixed(2), axisFmt: (x) => (x >= 10 ? x.toFixed(0) : x.toFixed(1)), series: [{ key: "load", label: "load", color: SERIES_C.load }] });
    for (const [k, c] of Object.entries(charts))
      if (c.o.series.length > 1) setHTML(r[k + "Leg"], c.o.series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join(""));
    pingChart = new TimeChart(r.pingChart, { ...base, height: 196, area: false, fmt: (x) => F.ms(x), axisFmt: (x) => `${x < 10 && x % 1 ? x.toFixed(1) : Math.round(x)}ms`, series: [] });

    r.ranges.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-k]");
      if (b) series.setRange(b.dataset.k);
    });
    document.addEventListener("keydown", onKey);
    SH.keys([
      { k: "Esc", label: t("kBack"), run: () => ctx.navigate("/") },
      { k: "h/l", label: t("kNode"), run: () => step(1) },
      { k: ranges.length > 1 ? `1-${ranges.length}` : "1", label: t("kRange"), run: () => cycleRange() },
    ]);
    series = createSeries(ctx, uuid, onSeries);
    built = true;
  }

  function ordered() {
    return store.views.slice().sort(SORTS.default);
  }
  function step(d) {
    const L = ordered();
    const i = L.findIndex((x) => x.uuid === uuid);
    const n = L[(i + d + L.length) % L.length];
    if (n && n.uuid !== uuid) ctx.navigate(`/instance/${encodeURIComponent(n.uuid)}`);
  }
  function cycleRange() {
    const keys = [...r.ranges.querySelectorAll("button")].map((b) => b.dataset.k);
    series.setRange(keys[(keys.indexOf(series.state.range) + 1) % keys.length]);
  }
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || isTyping()) return;
    const k = e.key;
    if (k === "Escape" || k === "q" || k === "Backspace") {
      e.preventDefault();
      ctx.navigate("/");
    } else if (k === "h" || k === "ArrowLeft") step(-1);
    else if (k === "l" || k === "ArrowRight") step(1);
    else if (/^[1-9]$/.test(k)) {
      const b = r.ranges.querySelectorAll("button")[Number(k) - 1];
      if (b) series.setRange(b.dataset.k);
    }
  }

  function onSeries(type) {
    const S = series.state;
    for (const b of r.ranges.querySelectorAll("button")) setAttr(b, "aria-pressed", String(b.dataset.k === S.range));
    toggle(r.charts, "loading", S.loading);
    if (type === "data" || type === "range") {
      const d = { cpu: S.cpu, mem: S.mem, swap: S.swap, down: S.down, up: S.up, disk: S.disk, tcp: S.tcp, udp: S.udp, load: S.load };
      for (const c of Object.values(charts)) c.setData(S.t, d);
    }
    if (type === "ping" && S.ping) renderPing(S);
  }

  function renderPing(S) {
    const P = S.ping;
    setText(r.pingR, S.range === "live" ? "1h" : S.range);
    const tasks = P.tasks.map((x, i) => ({ ...x, color: PING_C[i % PING_C.length] }));
    pingChart.setSeries(tasks.map((x) => ({ key: x.key, label: x.name, color: x.color, width: 1.4 })));
    pingChart.setData(P.t, Object.fromEntries(tasks.map((x) => [x.key, x.values])));
    toggle(r.pingChart, "hide", !tasks.length);
    if (!tasks.length) {
      setHTML(r.pingT, `<p class="empty">-- ${esc(t("noPing"))} --</p>`);
      return;
    }
    const cell = (x, cls) => `<span class="num" data-l="${latLvl(x)}">${msS(x)}</span>`;
    setHTML(
      r.pingT,
      `<div class="pt-h"><span>${t("taskCol")}</span><span class="num">${t("lastCol")}</span><span class="num">AVG</span><span class="num">P50</span><span class="num">P99</span><span class="num">LOSS</span></div>` +
        tasks
          .map(
            (x, i) => `<div class="pt-r">
              <span class="pt-n"><i style="background:${x.color}"></i>${esc(x.name)}</span>
              ${cell(x.latest)}${cell(x.avg)}${cell(x.p50)}${cell(x.p99)}
              <span class="num" data-l="${lossLvl(x.loss)}">${x.loss == null ? "–" : x.loss.toFixed(1) + "%"}</span>
              <span class="pt-g" style="--c:${x.color}" data-i="${i}"></span>
            </div>`,
          )
          .join(""),
    );
    r.pingT.querySelectorAll(".pt-g").forEach((el) => {
      const x = tasks[Number(el.dataset.i)];
      bgraph(el, { t: P.t, v: x.values, rows: 1 });
    });
  }

  function renderWins(v) {
    const L = ordered();
    setHTML(
      r.wins,
      `<a class="w" href="/" data-nav><i>0</i>:${esc(t("pxWin"))}</a>` +
        L.map(
          (x, i) =>
            `<a class="w${x.uuid === uuid ? " on" : ""}${x.online ? "" : " off"}" href="/instance/${encodeURIComponent(x.uuid)}" data-nav><i>${i + 1}</i>:${esc(x.name)}${x.uuid === uuid ? "<b>*</b>" : x.online ? "" : "<b>!</b>"}</a>`,
        ).join(""),
    );
    void v;
  }

  function patch(v, first) {
    const on = v.online;
    ctx.title(v.name);
    SH.setNode(v);
    renderWins(v);
    if (first) r.wins.querySelector(".w.on")?.scrollIntoView({ block: "nearest", inline: "center" });
    setText(r.host, v.name);
    setHTML(r.state, on ? `<span class="okk">UP</span>` : `<span class="bad">DOWN</span> · ${esc(seen(v))}`);

    const kv = [
      [t("nfOs"), `${v.os.raw || v.os.name}${v.arch ? " " + v.arch : ""}`],
      [t("nfKernel"), v.kernel || "–"],
      [t("nfUptime"), on ? F.uptime(v.uptime, 3) : seen(v)],
      [t("nfCpu"), `${v.cpuShort || v.cpuName || "–"}${v.cores ? ` (${v.cores})` : ""}`],
      [t("nfMem"), `${F.bytes(v.mem)} / ${F.bytes(v.memTotal)}${on ? ` (${Math.round(v.memPct)}%)` : ""}`],
      [t("nfSwap"), v.swapTotal ? `${F.bytes(v.swap)} / ${F.bytes(v.swapTotal)}` : "–"],
      [t("nfDisk"), `${F.bytes(v.disk)} / ${F.bytes(v.diskTotal)}${on ? ` (${Math.round(v.diskPct)}%)` : ""}`],
      [t("nfArch"), v.arch || "–"],
      [t("nfVirt"), v.virt || "–"],
      [t("nfRegion"), `${v.cc} · ${v.country}${v.group ? ` · ${v.group}` : ""}`],
      [t("nfLoad"), on ? `${v.load1.toFixed(2)} ${v.load5.toFixed(2)} ${v.load15.toFixed(2)}` : "–"],
      [t("nfProc"), on ? F.num(v.proc) : "–"],
      [t("nfConn"), on ? `TCP ${F.num(v.tcp)} · UDP ${F.num(v.udp)}` : "–"],
      [t("nfTraffic"), `↑ ${F.bytes(v.totalUp)} · ↓ ${F.bytes(v.totalDown)}`],
    ];
    if (v.gpuName) kv.push([t("gpu"), v.gpuName]);
    if (v.billing || v.expiry) kv.push([t("nfBilling"), [v.billing, v.expiry?.label].filter(Boolean).join(" · ")]);
    if (v.traffic) kv.push([t("nfQuota"), `${F.bytes(v.traffic.used)} / ${F.bytes(v.traffic.limit)} (${v.traffic.pct.toFixed(1)}%)`]);
    if (v.tags.length) kv.push([t("nfTags"), v.tags.map((x) => x.text).join(", ")]);
    setHTML(r.nf, kv.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd title="${esc(val)}">${esc(val)}</dd></div>`).join(""));

    setText(r.cpuR, v.cores ? coresTxt(v.cores) : "");
    setText(r.cpuNowBig, on ? `${pct1(v.cpu)}%` : `-- ${seen(v)} --`);
    toggle(r.cpuNowBig, "off", !on);
    setMeter(r, "cpu", v.cpu, on, on ? `load ${v.load1.toFixed(2)}` : "");
    setMeter(r, "mem", v.memPct, on, pairShort(v.mem, v.memTotal));
    setMeter(r, "swp", v.swapPct, on && v.swapTotal > 0, v.swapTotal ? pairShort(v.swap, v.swapTotal) : "n/a");
    setMeter(r, "dsk", v.diskPct, on, pairShort(v.disk, v.diskTotal));

    setText(r.connR, on ? `tcp ${F.num(v.tcp)} · udp ${F.num(v.udp)}` : "");
    setText(r.rx, on ? F.rate(v.down) : "–");
    setText(r.tx, on ? F.rate(v.up) : "–");
    setText(r.rxT, F.bytes(v.totalDown));
    setText(r.txT, F.bytes(v.totalUp));

    const live = store.live(uuid);
    const tr = store.trend(uuid);
    const key = `${live.length}:${live[live.length - 1]?.t}:${!!tr}`;
    if (key !== gk) {
      gk = key;
      const now = Date.now();
      const w = { t0: now - 3600e3, t1: now };
      bgraph(r.gCpu, { ...merged(tr, live, "cpu"), ...w, max: 100, rows: 4 });
      const up = merged(tr, live, "up");
      const down = merged(tr, live, "down");
      const hi = Math.max(peak(up.v), peak(down.v)) * 1.1 || 1;
      bgraph(r.gDown, { ...down, ...w, max: hi, rows: 3 });
      bgraph(r.gUp, { ...up, ...w, max: hi, rows: 3, invert: true });
    }
    setText(r.cpuNow, on ? F.pct(v.cpu) : "–");
    setText(r.memNow, on ? F.bytes(v.mem) : "–");
    setText(r.netNow, on ? `↓${rateS(v.down)} ↑${rateS(v.up)}` : "–");
    setText(r.diskNow, F.bytes(v.disk));
    setText(r.connNow, on ? F.num(v.tcp + v.udp) : "–");
    setText(r.loadNow, on ? v.load1.toFixed(2) : "–");
  }

  function update() {
    if (!store.state.ready) return;
    const v = store.view(uuid);
    if (!v) {
      if (missing) return;
      missing = true;
      if (built) {
        document.removeEventListener("keydown", onKey);
        series?.destroy();
        for (const c of Object.values(charts)) c.destroy();
        pingChart?.destroy();
        built = false;
      }
      outlet.innerHTML = `<section class="blocked frame">
        <header class="ft"><b>bash</b></header>
        <p class="cmd"><span class="ps">$</span> komari show ${esc(uuid)}</p>
        <p class="err">komari: ${esc(uuid)}: ${esc(t("noSuchNode"))}</p>
        <p class="dim">${esc(t("nodeNotFound"))}</p>
        <p class="act"><a class="btn" href="/" data-nav>[ ${esc(t("cdHome"))} ]</a><span class="cursor"></span></p>
      </section>`;
      SH.keys([{ k: "Esc", label: t("kBack"), run: () => ctx.navigate("/") }]);
      SH.setNode(null);
      document.documentElement.dataset.ready = "1";
      return;
    }
    missing = false;
    const first = !built;
    if (first) build(v);
    patch(v, first);
    document.documentElement.dataset.ready = "1";
  }

  return {
    update,
    destroy() {
      document.removeEventListener("keydown", onKey);
      series?.destroy();
      for (const c of Object.values(charts)) c.destroy();
      pingChart?.destroy();
    },
  };
}

startApp({
  shell,
  defaults: { color: "Green", crt: true, defaultView: "table", showBanner: true },
  routes: [
    { name: "instance", path: /^\/instance\/([^/]+)\/?$/, view: InstanceView },
    { name: "home", path: /^\/?$/, view: HomeView, fallback: true },
  ],
});

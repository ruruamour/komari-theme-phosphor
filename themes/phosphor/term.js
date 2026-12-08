// Phosphor — character-cell rendering: htop-style "|" bars and a braille
// plotter (2×4 dots per glyph). Elements are sized by CSS; a shared
// ResizeObserver recomputes how many character cells fit and redraws.
import { setHTML } from "../../core/dom.js";

const BLANK = "\u2800";
const DOT = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
];
const CH = 0.6; // JetBrains Mono advance in em
let BR = 0.6; // braille advance in em (comes from a fallback font, measured)

const live = new Set();
const pending = new Set();
let raf = 0;
function flush() {
  raf = 0;
  for (const el of pending) {
    if (!el.isConnected) {
      ro?.unobserve(el);
      live.delete(el);
      continue;
    }
    el._draw?.(el);
  }
  pending.clear();
}
const ro =
  typeof ResizeObserver === "function"
    ? new ResizeObserver((entries) => {
        let dirty = false;
        for (const e of entries) {
          const el = e.target;
          if (!el.isConnected) {
            ro.unobserve(el);
            live.delete(el);
            continue;
          }
          const w = e.contentRect.width;
          if (w === el._w) continue;
          el._w = w;
          el._fs = 0;
          pending.add(el);
          dirty = true;
        }
        if (dirty && !raf) raf = requestAnimationFrame(flush);
      })
    : null;

function watch(el, draw) {
  el._draw = draw;
  if (!el._obs) {
    el._obs = true;
    live.add(el);
    ro?.observe(el);
  }
}

function width(el) {
  if (el._w == null) el._w = el.getBoundingClientRect().width;
  return el._w;
}
function fontSize(el) {
  if (!el._fs) el._fs = parseFloat(getComputedStyle(el).fontSize) || 13;
  return el._fs;
}

function measureBraille() {
  const s = document.createElement("span");
  s.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;font-size:100px;font-family:var(--mono)";
  s.textContent = "\u28ff".repeat(10);
  document.body.append(s);
  const w = s.getBoundingClientRect().width / 1000;
  s.remove();
  if (w > 0.3 && w < 1.5) BR = w;
}

/** Re-measure glyph metrics once web fonts are in, then redraw everything. */
export function initMetrics() {
  measureBraille();
  document.fonts?.ready.then(() => {
    measureBraille();
    for (const el of live) {
      if (!el.isConnected) {
        live.delete(el);
        continue;
      }
      el._fs = 0;
      el._draw?.(el);
    }
  });
}

/* ------------------------------------------------------------------ bars */
/** htop meter fill: "|||||·····" sized to the element, coloured via data-l. */
export function cbar(el, pct, lvl = "ok") {
  if (!el) return;
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  if (el._pct === p && el._lvl === lvl && el._drawn) return;
  el._pct = p;
  el._lvl = lvl;
  if (el.dataset.l !== lvl) el.dataset.l = lvl;
  watch(el, drawBar);
  drawBar(el);
}

function drawBar(el) {
  const cols = Math.max(0, Math.floor(width(el) / (fontSize(el) * CH) + 0.02));
  let n = Math.round((el._pct / 100) * cols);
  if (el._pct > 0.4 && n === 0 && cols) n = 1;
  if (n > cols) n = cols;
  el._drawn = true;
  setHTML(el, `<i>${"|".repeat(n)}</i><u>${"·".repeat(cols - n)}</u>`);
}

/* --------------------------------------------------------------- braille */
/** Buckets (t,v) samples onto `n` columns spanning [t0,t1]; max per bucket, gaps forward-filled. */
export function resample(T, V, t0, t1, n) {
  const out = new Array(n).fill(null);
  if (!n) return out;
  const span = t1 - t0 || 1;
  for (let i = 0; i < V.length; i++) {
    const v = V[i];
    if (v == null || !Number.isFinite(v)) continue;
    let k = T ? Math.floor(((T[i] - t0) / span) * n) : Math.round((i / Math.max(1, V.length - 1)) * (n - 1));
    if (k === n) k = n - 1;
    if (k < 0 || k >= n) continue;
    out[k] = out[k] == null ? v : Math.max(out[k], v);
  }
  let first = -1;
  let last = -1;
  out.forEach((v, i) => {
    if (v != null) {
      if (first < 0) first = i;
      last = i;
    }
  });
  for (let i = first + 1; i < last; i++) if (out[i] == null) out[i] = out[i - 1];
  return out;
}

/** Heights (in dots) → array of `rows` braille strings, top to bottom. */
export function brailleRows(heights, rows, invert = false) {
  const total = rows * 4;
  const cols = Math.ceil(heights.length / 2);
  const out = [];
  for (let r = 0; r < rows; r++) {
    let line = "";
    for (let c = 0; c < cols; c++) {
      let code = 0;
      for (let s = 0; s < 2; s++) {
        const h = heights[c * 2 + s] || 0;
        if (!h) continue;
        for (let d = 0; d < 4; d++) {
          const y = r * 4 + d; // dot row from top
          const on = invert ? y < h : y >= total - h;
          if (on) code |= DOT[d][s];
        }
      }
      line += code ? String.fromCharCode(0x2800 + code) : BLANK;
    }
    out.push(line);
  }
  return out;
}

/**
 * Braille area graph sized to `el`. data = { t?, v, t0?, t1?, max?, rows?, invert? }.
 * Rows are emitted as separate lines so CSS can shade them (btop-like gradient).
 */
export function bgraph(el, data) {
  if (!el) return;
  el._g = data;
  watch(el, drawGraph);
  drawGraph(el);
}

function drawGraph(el) {
  const g = el._g;
  if (!g) return;
  const rows = g.rows || 4;
  const cols = Math.max(1, Math.floor(width(el) / (fontSize(el) * BR) + 0.02));
  const n = cols * 2;
  const tail = g.t ? null : g.v.slice(-n);
  const vals = g.t ? resample(g.t, g.v, g.t0 ?? g.t[0], g.t1 ?? g.t[g.t.length - 1], n) : resample(null, tail, 0, 0, tail.length);
  // index-mode graphs are right-aligned
  const series = g.t ? vals : new Array(Math.max(0, n - vals.length)).fill(null).concat(vals);
  let max = g.max;
  if (!max) {
    max = 0;
    for (const v of series) if (v != null && v > max) max = v;
    max = max * 1.12 || 1;
  }
  const total = rows * 4;
  const heights = series.map((v) => {
    if (v == null || v <= 0) return 0;
    const h = Math.round((Math.min(v, max) / max) * total);
    return Math.max(1, h);
  });
  const lines = brailleRows(heights, rows, g.invert);
  const html = lines
    .map((line, i) => {
      const lv = g.invert ? i + 1 : rows - i; // 1 = row at the baseline … rows = far end
      return `<span class="bl" style="--k:${(lv / rows).toFixed(2)}">${line}</span>`;
    })
    .join("");
  setHTML(el, html);
}

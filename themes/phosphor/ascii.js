// Phosphor — pre-rendered ASCII art: the KOMARI banner (figlet "ANSI Shadow")
// and neofetch-style distro logos. Logos are pure ASCII so they always render
// in the bundled JetBrains Mono subset; colour runs use §1 / §2 markers.

const LETTERS = {
  K: ["██╗  ██╗", "██║ ██╔╝", "█████╔╝ ", "██╔═██╗ ", "██║  ██╗", "╚═╝  ╚═╝"],
  O: [" ██████╗ ", "██╔═══██╗", "██║   ██║", "██║   ██║", "╚██████╔╝", " ╚═════╝ "],
  M: ["███╗   ███╗", "████╗ ████║", "██╔████╔██║", "██║╚██╔╝██║", "██║ ╚═╝ ██║", "╚═╝     ╚═╝"],
  A: [" █████╗ ", "██╔══██╗", "███████║", "██╔══██║", "██║  ██║", "╚═╝  ╚═╝"],
  R: ["██████╗ ", "██╔══██╗", "██████╔╝", "██╔══██╗", "██║  ██║", "╚═╝  ╚═╝"],
  I: ["██╗", "██║", "██║", "██║", "██║", "╚═╝"],
};

/** Six rows of the "KOMARI" banner, 47 cells wide. */
export const BANNER = [0, 1, 2, 3, 4, 5].map((row) => [..."KOMARI"].map((ch) => LETTERS[ch][row]).join(""));
export const BANNER_COLS = [...BANNER[0]].length;

// Box-drawing "shadow" glyphs → CSS-drawn double lines (no font dependency).
const SHADOW = { "═": "h", "║": "v", "╔": "tl", "╗": "tr", "╚": "bl", "╝": "br" };

/**
 * Banner as fixed-width cells: solid blocks are painted with CSS (pixel exact,
 * independent of whatever fallback font provides U+2588) and the box-drawing
 * "shadow" strokes are drawn with CSS gradients. Every cell is exactly 1ch so columns never drift.
 */
export function bannerHTML() {
  return BANNER.map(
    (line, y) =>
      `<span class="ban-l" style="--y:${y}">` +
      [...line].map((c) => (c === "█" ? '<i class="bk"></i>' : c === " " ? "<i></i>" : `<i class="sh s-${SHADOW[c]}"></i>`)).join("") +
      "</span>",
  ).join("");
}

/* ---------------------------------------------------------------- logos */
// c1/c2 are CSS colours (the amber tint overrides them with the phosphor colour).
const LOGOS = {
  ubuntu: {
    c1: "#ff7a45",
    c2: "#ffc2a3",
    art: String.raw`§2                    .-.
§1           .-""""-.§2(   )
§1        .-'         §2${"`"}-'§1.
      .'                '.
§2 .-.§1 /                    \
§2(   )§1|                    |
§2 ${"`"}-'§1 \                    /
      '.                .'
        ${"`"}-.        §2.-.§1-'
           ${"`"}-....-§2(   )
                   ${"`"}-'`,
  },
  debian: {
    c1: "#ff4f7a",
    c2: "#ff8fab",
    art: String.raw`       _,met$$$$$gg.
    ,g$$$$$$$$$$$$$$$P.
  ,g$$P"     """Y$$.".
 ,$$P'              ${"`"}$$$.
',$$P       ,ggs.     ${"`"}$$b:
${"`"}d$$'     ,$P"'   §2.§1    $$$
 $$P      d$'     §2,§1    $$P
 $$:      $$.   §2-§1    ,d$$'
 $$;      Y$b._   _,d$P'
 Y$$.    ${"`"}.${"`"}"Y$$$$P"'
 ${"`"}$$b      "-.__
  ${"`"}Y$$b
    ${"`"}Y$$.
      ${"`"}"Y$b._`,
  },
  arch: {
    c1: "#3fb6ff",
    c2: "#a5dcff",
    art: String.raw`               /\
              /  \
             /    \
            /\     \
           /  '.    \
          /          \
         /    .--.    \
        /    /    \    \
       /    |      |   -\
      /   _.'      '._   \
     /_.-'            '-._${"\\"}`,
  },
  fedora: {
    c1: "#5aa9ff",
    c2: "#e8f2ff",
    art: String.raw`           _____
          /   §2__§1)\
          |  §2/  §1\ \
       ___|  §2|__§1/ /
      / §2(_    _)§1_/
     / /  §2|  |
     §1\ \__§2/  |
      §1\(_____§2/`,
  },
  rocky: {
    c1: "#3ddc84",
    c2: "#9ff0c2",
    art: String.raw`     ${"`"}-/+++++++++/-.${"`"}
  ${"`"}-+++++++++++++++++-${"`"}
 .+++++++++++++++++++++.
-+++++++++++++++++++++++.
+++++++++++++++/-/+++++++
+++++++++++++/.   ./+++++
+++++++++++:.       ./+++
+++++++++:${"`"}   ${"`"}:/:${"`"}   .:/
-++++++:${"`"}   .:+++++:${"`"}
 .+++-${"`"}   ./+++++++++:${"`"}
  ${"`"}-${"`"}   ./+++++++++++-
       -+++++++++:-.${"`"}`,
  },
  alpine: {
    c1: "#5ab8e8",
    c2: "#cdeefe",
    art: String.raw`      ________________
     /################\
    /######  ##########\
   /######    ##########\
  /######  ##  ###  #####\
 /######  ####  #    #####\
 \#####  ######   ##  ####/
  \###  #######   ###  ##/
   \#  #######  #  ###  /
    \ #######  ###  ###/
     \________________/`,
  },
  windows: {
    c1: "#4cc2ff",
    c2: "#a8e2ff",
    art: String.raw`llllllllllllll  llllllllllllll
llllllllllllll  llllllllllllll
llllllllllllll  llllllllllllll
llllllllllllll  llllllllllllll
llllllllllllll  llllllllllllll

llllllllllllll  llllllllllllll
llllllllllllll  llllllllllllll
llllllllllllll  llllllllllllll
llllllllllllll  llllllllllllll
llllllllllllll  llllllllllllll`,
  },
  linux: {
    c1: "var(--text)",
    c2: "#ffcc33",
    map: { O: 1, V: 2, Q: 2 },
    art: String.raw`        #####
       #######
       ##O#O##
       #VVVVV#
     ##  VVV  ##
    #          ##
   #            ##
   #            ###
  QQ#           ##Q
QQQQQQ#       #QQQQQQ
QQQQQQQ#     #QQQQQQQ
  QQQQQ#######QQQQQ`,
  },
};

const ALIAS = {
  ubuntu: "ubuntu",
  "linux mint": "ubuntu",
  mint: "ubuntu",
  debian: "debian",
  armbian: "debian",
  kali: "debian",
  arch: "arch",
  manjaro: "arch",
  fedora: "fedora",
  rocky: "rocky",
  almalinux: "rocky",
  centos: "rocky",
  red: "rocky",
  opencloudos: "rocky",
  alpine: "alpine",
  windows: "windows",
};

const escHTML = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

/** Picks a logo by osInfo().key and returns { html, cols, rows, c1, c2 }. */
export function distroLogo(key) {
  const id = ALIAS[String(key || "").toLowerCase()] || "linux";
  const L = LOGOS[id];
  const lines = L.art.split("\n");
  let cols = 0;
  const html = lines
    .map((line) => {
      let out = "";
      let len = 0;
      const parts = line.split(/§([12])/);
      // parts: text, colour, text, colour, ...
      let colour = null;
      for (let i = 0; i < parts.length; i++) {
        if (i % 2 === 1) {
          colour = parts[i];
          continue;
        }
        const text = parts[i];
        if (!text) continue;
        len += text.length;
        if (L.map) {
          for (const ch of text) out += L.map[ch] ? `<b class="c${L.map[ch]}">${escHTML(ch)}</b>` : escHTML(ch);
        } else if (colour === "2") out += `<b class="c2">${escHTML(text)}</b>`;
        else out += escHTML(text);
      }
      cols = Math.max(cols, len);
      return out;
    })
    .join("\n");
  return { id, html, cols, rows: lines.length, c1: L.c1, c2: L.c2 };
}

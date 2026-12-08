# Phosphor · 终端

> 复古终端风监控主题：tmux 状态栏、htop 节点表、btop 面板、盲文带宽图与 neofetch 详情页 / Retro terminal dashboard with tmux bar, htop table, btop panes, braille graphs and neofetch detail view.

![Preview](./preview.png)

## 特性 / Features

- 复古荧光终端（TUI）美学，支持绿 / 琥珀 / 青 / 白 4 种荧光色与 CRT 扫描线开关
- tmux 顶部状态栏、ASCII 横幅、htop 字符进度条与 btop 风格盲文点阵实时带宽图
- 原生键盘流操作：`j`/`k` 移动、`Enter` 进入、`/` 过滤、`g` 切分组、`s` 排序、`v` 切 table/panes 视图
- 详情页内置 neofetch 风格系统信息与发行版 ASCII Logo，支持全时段历史图表（含 7d / 30d）
- 底部 htop 风格快捷键提示栏，桌面与移动端均完整适配

<details>
<summary>English Features</summary>

- Retro phosphor terminal (TUI) aesthetic with 4 phosphor tints (Green, Amber, Cyan, White) and CRT toggle
- tmux status bar, ASCII banner, htop character bars and braille-dot live bandwidth graphs
- Full keyboard navigation: `j`/`k` move, `Enter` open, `/` filter, `g` group, `s` sort, `v` table/panes view
- neofetch-style instance detail page with distro ASCII art, full history ranges (up to 30d) and ping table
- Interactive htop-style key bar at the bottom with responsive mobile layout

</details>

## 安装 / Installation

1. 前往 [Releases](https://github.com/ruruamour/komari-theme-phosphor/releases/latest) 下载 `komari-phosphor.zip`（或直接在 Komari 主题市场一键安装）。
2. 在 Komari 后台 → **主题管理** → 上传并启用。

## 主题设置 / Theme Settings

| Key | 名称 / Label | 可选值 / Type | 默认值 / Default |
| --- | --- | --- | --- |
| `color` | 荧光色 / Phosphor colour | `Green,Amber,Cyan,White` | `Green` |
| `crt` | CRT 效果 / CRT effects | `switch` | `true` |
| `showBanner` | 显示 ASCII 横幅 / Show ASCII banner | `switch` | `true` |
| `defaultView` | 默认视图 / Default view | `table,panes` | `table` |

## 本地构建 / Build from Source

```bash
npm install
npm run build
# Output: komari-phosphor.zip
```

## License

[MIT](./LICENSE)

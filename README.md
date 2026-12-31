# 🗒️ DeepSticky — colourful sticky notes for DeepSeek Harness

**English** | [简体中文](#-简体中文)

Colourful sticky notes in the DeepSeek Harness right sidebar — and a shared notebook your agent can read and write. Paste a screenshot, clip a quote, park a prompt or an idea; it stays put across sessions and restarts, saved only on your own machine.

![DeepSticky — eight global colour themes](docs/images/themes-overview.png)

## ✨ Features

- 📌 **A fixed home in the sidebar** — a permanent **DeepSticky** entry in the left toolbar toggles the right panel. No popups, and your conversation in the middle never moves.
- 🎨 **Eight global themes** — switch a theme and every existing note recolours in place, slot by slot. New notes cycle through the active palette; the six dots on each note recolour it within the theme. Dark paper gets white ink, light paper gets dark ink, automatically.
- 📍 **Pin what matters** — unpinned notes stay clean (the pin appears on hover); pinned notes keep a solid pin and sit on top, in pin order.
- ↕️ **Drag to resize** — pull the bottom-right grip to set a note's height; the size is remembered after restart.
- ✏️ **Bold & highlight** — select text and tap **B** or the highlighter. No heavy rich-text toolbar.
- 🖼️ **Screenshots welcome** — paste images straight onto a note, with a caption underneath.
- 🌗 **Shadows & language** — one switch for note shadows, and an instant 中文 / English interface toggle, both remembered.
- 🤖 **Agent-readable** — the same notebook is exposed to your agent through `deepsticky_list`, `deepsticky_read`, `deepsticky_search`, `deepsticky_add`, `deepsticky_update`, `deepsticky_pin` and friends, so it can save and recall notes for you.
- 🔒 **Local only** — everything lives in `~/.dsh/storages/deepsticky/` on your machine. No network, no telemetry, no sync.

Paper grain, stickers and backdrop textures are on the way — the settings panel already reserves their entries.

## 🎨 Themes

| # | Theme | Palette |
|---|---|---|
| 1 | 🌈 Rainbow Candy 彩虹糖 | `#FFE066` `#FFB3C6` `#A8E6CF` `#C5F0A4` `#DCC6F5` `#A9D6F5` |
| 2 | 🌊 Deep Sea Glass 深海玻璃 | `#1B3A5F` `#2A9D8F` `#89C2D9` `#EAF6FB` `#FFB4A2` `#E9C46A` |
| 3 | 🌸 Sakura Cream 樱花奶白 | `#FFD6E0` `#FFF8EE` `#C7D8EA` `#CDEAC0` `#E3D0F5` `#FFD8B8` |
| 4 | 🌙 Midnight Court 暗夜宫廷 | `#7B2D43` `#4A306D` `#22304A` `#E8B4B8` `#D9DEE8` `#E9C97E` |
| 5 | 🍬 Macaron 马卡龙 | `#FFC8DD` `#FDFFB6` `#CAFFBF` `#9BF6FF` `#BDB2FF` `#FFD6A5` |
| 6 | 🍁 Autumn Maple 秋日枫糖 | `#D97D54` `#E9B44C` `#C8A88A` `#A3B18A` `#B5654D` `#F2E3C9` |
| 7 | 🧊 Glacier Mint 冰川薄荷 | `#BDE0FE` `#B9FBC0` `#CDB4DB` `#F8F9FA` `#A2D2FF` `#FFC8DD` |
| 8 | 🩶 Premium Gray 高级灰 | `#343A40` `#6C757D` `#ADB5BD` `#F1FAEE` `#457B9D` `#9D0208` |

| Settings | Bold & highlight |
|---|---|
| ![Settings](docs/images/settings.png) | ![Bold and highlight](docs/images/rich-formatting.png) |

| Pin | Shadows |
|---|---|
| ![Pin](docs/images/pin-overview.png) | ![Shadows](docs/images/shadows-overview.png) |

![Drag to resize](docs/images/resize-overview.png)

## 📦 Install

```bash
dsh plugin --profile web add github:XianyunFu/DeepSticky
```

Restart DeepSeek Harness, then click **DeepSticky** in the left toolbar. Requires DeepSeek Harness `^0.3.0-rc.4`. No build step and no npm dependencies — the source is the running code.

## 🔍 How it works

DeepSticky is a standard DeepSeek Harness (dsh) bundle: a host side (`index.js` + `lib/store.js`) that owns local storage and the `deepsticky_*` agent tools, and a client side (`client.js`) that renders the left entry, the right panel and the settings. Notes, colours, pins, heights and settings are written atomically to a single local JSON file; a corrupt file is backed up, never overwritten. Rich text is a minimal, sanitised dialect — only `<b>`, `<mark>` and `<br>` survive.

## 📄 License

[MIT](LICENSE) © 2026 XianyunFu

---

## 🗒️ 简体中文

DeepSeek Harness 右侧工作栏里的彩色便利贴，也是一本给 Agent 读写的全局便签本。随手贴下截图、摘录、提示词和灵感，换会话、重开应用都还在；数据只保存在本机。

![DeepSticky — 8 套全局主题](docs/images/themes-overview.png)

### ✨ 功能

- 📌 **左侧固定入口** — 最左侧工具栏固定 **DeepSticky** 入口，点一下展开右侧面板，再点收起；不弹窗，中间对话不动。
- 🎨 **8 套全局主题** — 切换主题时所有已有便签按色位一起换色；新建便签按当前主题六色轮换，底部六颗色点可在主题内换色；深纸自动白字、浅纸自动深墨。
- 📍 **Pin 固定** — 未固定时 Pin 悬停才出现，纸面保持干净；固定后常驻实心、排在最上，多张按固定先后排序。
- ↕️ **拖动调高** — 右下角握柄拖动调整高度，松手保存，重启记住。
- ✏️ **加粗与荧光高亮** — 选中文字点 **B** 或荧光笔即可，没有复杂富文本工具栏。
- 🖼️ **贴截图** — 截图直接粘贴到便签上，下方加一句说明。
- 🌗 **阴影与语言** — 阴影开关、中文 / English 界面即时切换，都记住选择。
- 🤖 **Agent 可读写** — 同一本便签通过 `deepsticky_list`、`deepsticky_read`、`deepsticky_search`、`deepsticky_add`、`deepsticky_update`、`deepsticky_pin` 等工具开放给 Agent。
- 🔒 **只存本机** — 数据在 `~/.dsh/storages/deepsticky/`，不联网、无遥测、不同步。

纸张纹理、贴画、背景纹理即将推出，设置里已留入口。

### 🎨 主题

彩虹糖 Rainbow Candy · 深海玻璃 Deep Sea Glass · 樱花奶白 Sakura Cream · 暗夜宫廷 Midnight Court · 马卡龙 Macaron · 秋日枫糖 Autumn Maple · 冰川薄荷 Glacier Mint · 高级灰 Premium Gray（色值见上方英文表）。

### 📦 安装

```bash
dsh plugin --profile web add github:XianyunFu/DeepSticky
```

重启 DeepSeek Harness，点左侧工具栏的 **DeepSticky** 即可。要求 DeepSeek Harness `^0.3.0-rc.4`；无构建步骤、无 npm 依赖，源码即运行文件。

### 🔍 工作原理

DeepSticky 是标准 DeepSeek Harness（dsh）bundle：Host 端（`index.js` + `lib/store.js`）管本地存储与 `deepsticky_*` Agent 工具，Client 端（`client.js`）渲染左侧入口、右侧面板与设置。便签、颜色、Pin、高度与设置原子写入本机单个 JSON；文件损坏时改名备份、不覆盖。富文本是最小受控方言，只保留 `<b>`、`<mark>`、`<br>`。

### 📄 许可证

[MIT](LICENSE) © 2026 XianyunFu

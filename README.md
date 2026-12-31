# 🗒️ DeepSticky — colourful sticky notes for DeepSeek Harness, a shared notebook you and your agent both read and write

**English** | [简体中文](README.zh-CN.md)

**v0.3.1** · DeepSeek Harness `^0.3.0-rc.4`

**A shared notebook you and your agent both read and write.** Colourful sticky notes in the DeepSeek Harness (DSH) right sidebar: you paste a screenshot, clip a quote, park a prompt or an idea — and your agent can save, search and recall notes for you. It stays put across sessions and restarts, saved only on your own machine.

![DeepSticky — eight global colour themes](docs/images/themes-overview.png)

## ✨ Features

- 🤖 **Agent-readable & writable** — a shared notebook you and your agent both read and write: the same notes are exposed to your agent through `deepsticky_list`, `deepsticky_read`, `deepsticky_search`, `deepsticky_add`, `deepsticky_update`, `deepsticky_pin` and friends, so it can save, search and recall notes for you.
- 📌 **A fixed home in the sidebar** — a permanent **DeepSticky** entry in the left toolbar toggles the right panel. No popups, and your conversation in the middle never moves.
- 🎨 **Eight global themes** — switch a theme and every existing note recolours in place, slot by slot. New notes cycle through the active palette; the six dots on each note recolour it within the theme. Dark paper gets white ink, light paper gets dark ink, automatically.
- 📍 **Pin what matters** — unpinned notes stay clean (the pin appears on hover); pinned notes keep a solid pin and sit on top, in pin order.
- ↕️ **Drag to resize** — pull the bottom-right grip to set a note's height; the size is remembered after restart.
- ✏️ **Bold & highlight** — select text and tap **B** or the highlighter. No heavy rich-text toolbar.
- 🖼️ **Screenshots welcome** — paste images straight onto a note, with a caption underneath.
- 🌗 **Shadows & language** — one switch for note shadows and a 中文 / English interface. Language changes preview instantly inside settings; both choices are remembered after you save.
- 💾 **Explicit Save** — settings edit a draft. Pick a global palette, toggle shadows or switch language, then press the green **✓ Save** button at the top right. A small yellow dot marks unsaved changes. Closing settings or pressing `Esc` discards the draft; saved settings apply together and survive restarts.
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

## 🩹 v0.3.1 — image stability & Save

- **No more brief “image missing” flashes.** A settings response used to return recoloured notes without their embedded `dataUrl`; the panel replaced live notes with those metadata-only rows until a revision poll rehydrated them. The host now hydrates every note returned by `/api/deepsticky/settings`, the client preserves local image data when merging settings, stale revision polls can no longer overwrite newer state, and “Loading image…” is distinguished from a genuinely missing file.
- **Explicit Save.** Theme, shadow and language choices are a draft until **✓ Save** commits them atomically. The settings screenshot above shows the button.
- Regression coverage lives in `tests/host.test.mjs`; run `npm test` for both the store and host suites.

## 📄 License

[MIT](LICENSE) © 2026 XianyunFu

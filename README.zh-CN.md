# 🗒️ DeepSticky — DeepSeek Harness 彩色便利贴，你和 Agent 共用的便签本

[English](README.md) | **简体中文**

**v0.3.1** · DeepSeek Harness `^0.3.0-rc.4`

**你和 Agent 共用的便签本。** DeepSeek Harness（DSH）右侧工作栏里的彩色便利贴：你随手贴下截图、摘录、提示词和灵感，Agent 也能帮你存、搜、找回来。换会话、重开应用都还在；数据只保存在本机。

![DeepSticky — 8 套全局主题](docs/images/themes-overview.png)

## ✨ 功能

- 🤖 **Agent 可读写** — 你和 Agent 共用的便签本：同一本便签通过 `deepsticky_list`、`deepsticky_read`、`deepsticky_search`、`deepsticky_add`、`deepsticky_update`、`deepsticky_pin` 等工具开放给 Agent，你贴的它能读，它也能帮你存、搜、找回来。
- 📌 **左侧固定入口** — 最左侧工具栏固定 **DeepSticky** 入口，点一下展开右侧面板，再点收起；不弹窗，中间对话不动。
- 🎨 **8 套全局主题** — 切换主题时所有已有便签按色位一起换色；新建便签按当前主题六色轮换，底部六颗色点可在主题内换色；深纸自动白字、浅纸自动深墨。
- 📍 **Pin 固定** — 未固定时 Pin 悬停才出现，纸面保持干净；固定后常驻实心、排在最上，多张按固定先后排序。
- ↕️ **拖动调高** — 右下角握柄拖动调整高度，松手保存，重启记住。
- ✏️ **加粗与荧光高亮** — 选中文字点 **B** 或荧光笔即可，没有复杂富文本工具栏。
- 🖼️ **贴截图** — 截图直接粘贴到便签上，下方加一句说明。
- 🌗 **阴影与语言** — 阴影开关与中文 / English 界面；在设置里切换语言会即时预览，二者都在保存后记住。
- 💾 **明确的保存按钮** — 设置里改的是草稿：选全局配色、拨阴影或切语言后，点右上角绿色 **✓ 保存**。有未保存改动时按钮后有颗小黄点；直接关闭设置或按 `Esc` 会放弃草稿。点保存后主题、阴影、语言一起生效并落盘。
- 🔒 **只存本机** — 数据在 `~/.dsh/storages/deepsticky/`，不联网、无遥测、不同步。

纸张纹理、贴画、背景纹理即将推出，设置里已留入口。

## 🎨 主题

| # | 主题 | 色值 |
|---|---|---|
| 1 | 🌈 彩虹糖 Rainbow Candy | `#FFE066` `#FFB3C6` `#A8E6CF` `#C5F0A4` `#DCC6F5` `#A9D6F5` |
| 2 | 🌊 深海玻璃 Deep Sea Glass | `#1B3A5F` `#2A9D8F` `#89C2D9` `#EAF6FB` `#FFB4A2` `#E9C46A` |
| 3 | 🌸 樱花奶白 Sakura Cream | `#FFD6E0` `#FFF8EE` `#C7D8EA` `#CDEAC0` `#E3D0F5` `#FFD8B8` |
| 4 | 🌙 暗夜宫廷 Midnight Court | `#7B2D43` `#4A306D` `#22304A` `#E8B4B8` `#D9DEE8` `#E9C97E` |
| 5 | 🍬 马卡龙 Macaron | `#FFC8DD` `#FDFFB6` `#CAFFBF` `#9BF6FF` `#BDB2FF` `#FFD6A5` |
| 6 | 🍁 秋日枫糖 Autumn Maple | `#D97D54` `#E9B44C` `#C8A88A` `#A3B18A` `#B5654D` `#F2E3C9` |
| 7 | 🧊 冰川薄荷 Glacier Mint | `#BDE0FE` `#B9FBC0` `#CDB4DB` `#F8F9FA` `#A2D2FF` `#FFC8DD` |
| 8 | 🩶 高级灰 Premium Gray | `#343A40` `#6C757D` `#ADB5BD` `#F1FAEE` `#457B9D` `#9D0208` |

| 设置 | 加粗与高亮 |
|---|---|
| ![设置](docs/images/settings.png) | ![加粗与高亮](docs/images/rich-formatting.png) |

| Pin | 阴影 |
|---|---|
| ![Pin](docs/images/pin-overview.png) | ![阴影](docs/images/shadows-overview.png) |

![拖动调高](docs/images/resize-overview.png)

## 📦 安装

```bash
dsh plugin --profile web add github:XianyunFu/DeepSticky
```

重启 DeepSeek Harness，点左侧工具栏的 **DeepSticky** 即可。要求 DeepSeek Harness `^0.3.0-rc.4`；无构建步骤、无 npm 依赖，源码即运行文件。

## 🔍 工作原理

DeepSticky 是标准 DeepSeek Harness（dsh）bundle：Host 端（`index.js` + `lib/store.js`）管本地存储与 `deepsticky_*` Agent 工具，Client 端（`client.js`）渲染左侧入口、右侧面板与设置。便签、颜色、Pin、高度与设置原子写入本机单个 JSON；文件损坏时改名备份、不覆盖。富文本是最小受控方言，只保留 `<b>`、`<mark>`、`<br>`。

## 🩹 v0.3.1 — 图片稳定与保存

- **不再偶发「图片文件找不到了」。** 之前保存设置接口返回的便签只有图片元数据、没有内嵌 `dataUrl`，面板用它们整体替换了带数据的本地便签，直到下一次版本轮询重新水合才恢复。现在 Host 的 `/api/deepsticky/settings` 响应逐条 `hydrate()` 图片，Client 合并设置时保留本地可用图片数据，旧版本轮询结果不能再覆盖新状态，并且「正在载入图片…」与真正文件缺失分开显示。
- **显式保存。** 主题、阴影与语言先改草稿，点右上角 **✓ 保存** 才一次性提交。上方设置截图即为带保存按钮的实机英文界面。
- 回归测试见 `tests/host.test.mjs`；`npm test` 会同时运行存储与 Host 路由两套测试。

## 📄 许可证

[MIT](LICENSE) © 2026 XianyunFu

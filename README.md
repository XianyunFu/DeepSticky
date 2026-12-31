# DeepSticky

**DeepSeek Harness 右侧工作栏里的彩色便利贴，也是一本给 Agent 读写的全局便签本。**

版本 **v0.3.1** · 运行环境 DeepSeek Harness `^0.3.0-rc.4` · 数据只保存在本机。

DeepSticky 把彩色纸条放进 DSH 右边的原生工作栏：随手贴下截图、摘录、提示词和灵感，换会话、重开应用都还在。左侧工具栏固定 `DeepSticky` 入口，点一下展开右侧面板，再点收起，不弹窗、不打断中间对话。同一本便签也开放给 Agent 直接读写。

![DeepSticky — Eight global colour themes](docs/images/themes-overview.png)

*英文界面实机截图：8 套全局主题，每套 6 张同样内容的便签；切换主题时全部已有便签在原位换成新主题的对应色位与自动墨色。公开图片均为右侧栏内容裁切，不含对话、其他插件或其他项目名。*

## 目录

- [v0.3.1 修复与保存](#v031-修复与保存)
- [v0.3 更新内容](#v03-更新内容)
- [功能说明](#功能说明)
- [8 套主题配色表](#8-套主题配色表)
- [英文实机截图](#英文实机截图)
- [安装](#安装)
- [数据、迁移与隐私](#数据迁移与隐私)
- [Agent 工具](#agent-工具)
- [代码结构](#代码结构)
- [测试与验收](#测试与验收)
- [已知边界](#已知边界)

## v0.3.1 修复与保存

### 修复：图片偶发显示「图片文件找不到了」，过一会儿又恢复

**原因**：v0.3.0 的全局配色由 `/api/deepsticky/settings` 提交，这个响应把已换色的便签以“仅元数据”形式返回，里面的 `images[]` 只有 id、尺寸、MIME、文件名，没有 UI 真正显示的 `dataUrl`。Client 收到后又用这份列表整体替换了内存里的便签，渲染层看到“有图片引用但没有内嵌数据”，误判成文件丢失并闪出警告；下一次 `rev` 变化触发 `/state` 重新读取附件并编码为 data URL 后，图片又恢复。另一条可能路径是粘贴图片尚在上传/编码时，较早启动的后台轮询带着旧 `rev` 的 `/state` 在图片响应之后才返回，把刚贴好的图片覆盖掉。附件文件本身一直在磁盘上。

v0.3.1 从四处收口：

1. **Host `/settings` 响应带完整图片数据**：更新设置后对返回的每张便签执行 `store.hydrate()`（与 `/state` 同一形状），再并行返回带 `dataUrl` 的活跃便签。
2. **Client 不再用纯元数据覆盖本地图片**：保存设置成功后的合并只取服务端权威的 `color / colorIndex / pinnedAt` 等字段；若服务端图片未带内嵌数据而本地已有可用 `dataUrl`，保留本地图片数据。即使未来某个接口漏了 hydration，也不会再误报丢图。
3. **旧轮询不能覆盖新状态**：后台轮询在应用 `/state` 前检查 `incomingRev <= revRef.current` 就丢弃；图片粘贴/设置提交期间也计入 `inFlight`，让轮询跳过/放弃陈旧响应。
4. **语义区分**：只有 Host 明确返回 `missing: true`（文件真的读不到）才显示「图片文件找不到了」；仅有引用但数据尚未到达时显示「正在载入图片…」，不再把加载态说成丢文件。

新增 `tests/host.test.mjs` 走真实 Host 路由注册：创建便签 → 上传 PNG → 连续调用 `/settings` 改主题/语言/阴影，断言每次返回的 `notes[].images[0].dataUrl` 与原始上传完全一致、`missing` 为空，并验证 `/state` 与 Agent `deepsticky_read` 仍能看到附件。

### 新增：设置面板右上角明确的「保存 / Save」按钮

设置不再是“点一下就悄悄写入”：

- 打开设置时从当前**已保存**配置复制一份草稿。选主题、拨阴影、切换中文/English 都只改草稿；语言会即时预览整块设置面板，但磁盘 `settings`、全局配色与已保存语言**直到点保存才改变**。
- 面板标题 `设置 / Settings` 同行右侧新增绿色 `✓ 保存 / ✓ Save` 按钮。有未保存改动时按钮文字后出现一颗小黄点提示；点击后把有差异的字段一次性提交 Host，保存期间显示 `保存中… / Saving…`，成功后关闭设置面板并弹 `设置已保存 / Settings saved`，主题全局换色、阴影、语言一起原子生效并落盘。
- 不点保存直接点齿轮或按 `Esc` 关闭：草稿丢弃，已保存主题/语言/阴影完全不变；下次打开重新从已保存值开始。
- 没有任何改动时点保存：直接收起面板，不发请求。
- `data-settings-dirty="true|false"` 暴露草稿是否有改动，方便自动化验收。

### v0.3.1 实机核对

- 在真实带图便签（固定、423px 高、带荧光文本）上切换草稿主题：磁盘 `rev/settings` 未变，按钮出现黄点；关闭不保存后板面仍是已保存的冰川薄荷与中文。
- 草稿切 English → Save：磁盘仅 `language` 变 `en`、`rev+1`，toast `Settings saved`，带图便签图片仍显示；重开设置的干净英文截图保存为 `docs/images/settings.png`。
- 草稿选 Rainbow Candy → Save：磁盘 `themeId` 变 `rainbow`、六张便签按位换色、带图便签图片持续可见，无「missing」闪烁；随后草稿同时改回 `中文 + 冰川薄荷` → Save，磁盘恢复 `{themeId:"glacier",shadows:true,language:"zh"}`，图片文件 SHA-256 与升级前备份一致，插件重载后仍加载。验收结束把本机原有配置与附件原样保留。

## v0.3 更新内容

在 v0.2（左侧入口、8 色主题、Pin、拖动调高、加粗/高亮、本地持久化）之上，这一版按使用反馈改四点：

1. **主题配色变成真正的全局主题**  
   选中一套新主题，**所有已经建好的便签一起换色**，不再只影响之后新建的。每张便签记住自己的六色色位（0–5）；换主题时按色位映射到新主题，同一位置的颜色一起变化，内容、顺序、Pin、高度与格式都不动。归档与回收站里的便签同样跟随全局主题，恢复后不会突然变成旧主题色。每张便签底部六色点仍然可以手动换到当前主题的其他色位；下一次切主题时继续跟随新选色位。
2. **Pin 只在需要时出现，固定后常驻且为实心**  
   没钉住的便签右上角不再常驻 Pin 图标，纸面保持干净；鼠标悬停（或键盘 Tab 聚焦）时才出现空心 Pin，与复制/删除一起出现。钉住之后 Pin 常驻、变成红底白色实心图标，并保留顶部红色「Pinned / 已固定」标贴。未钉住的便签即使正在编辑也不显示 Pin，只有真正悬停或键盘聚焦才出现。
3. **阴影开关同时控制便签与新建按钮**  
   设置里的 `Note shadows / 便利贴阴影` 现在统一管理所有便签投影和标头的 `+ New / + 新建` 黄色按钮。打开时两者都有外投影；关闭时两者同时变平，只保留按钮内部的轻微高光边与颜色渐变。空状态和错误页复用同一个黄色按钮样式，也跟随开关。
4. **设置里新增中文 / English 界面切换**  
   设置面板新增 `Language / 界面语言` 分段选择：`中文` 与 `English`。点击立即预览整块 DeepSticky 面板：标题、计数、副标题、便签占位、日期（`Today 15:15 / 今天 15:15`）、保存状态、Pin/复制/删除提示、拖动高度无障碍说明、加粗/高亮按钮、设置全部标签、占位「Coming soon / 即将推出」、Toast 与错误提示。**v0.3.1 起改为草稿预览，点「保存 / Save」后才写入 `settings.language` 并持久化**；重载插件、重启应用后保留；只切换 DeepSticky 自己的界面，不改 DSH 宿主语言。

## 功能说明

### 左侧固定入口

最左侧工具栏插件入口组里的固定行 **DeepSticky**（黄色小纸条图标）。它不占用中间主栏：

- 右侧面板未展开或停在别的工具 → 点击打开/切到 DeepSticky；
- 右侧面板已展开且停在 DeepSticky → 再点一次收起；
- 中间的对话、输入框、滚动位置不变。入口复用 DSH 原生行高与样式，无自定义弹窗。

![DeepSticky left launcher](docs/images/left-entry.png)

### 设置面板

面板标题右侧、新建按钮左边是一枚齿轮。点击进入设置，再点齿轮或按 `Esc` 返回便签板：

- **Global palette / 全局配色**：8 套主题色卡（名称 + 六颗色点），单选，当前主题带描边与勾；点击先改草稿，点右上角 `保存 / Save` 后所有已有便签一起换色，由 Host 在一次原子写中完成并落盘。
- **Sticky-note shadows / 便利贴阴影**：草稿开关，默认开启；保存后同时作用于全部便签与 `+ New` 按钮，并记住选择。
- **Language / 界面语言**：`中文` / `English`；选择后即时预览设置面板语言，点保存才生效并记住。
- **保存 / Save**：标题行右侧绿色按钮。有改动时带小黄点；点击原子提交草稿并关闭面板、弹成功提示。直接关闭设置或按 `Esc` 视为放弃草稿。
- **Paper / stickers / backdrop texture**：纸张纹理、贴画、背景纹理三项入口占位，各自标 `Coming soon / 即将推出`，本版不可操作。

### 全局主题与选色

- 八套主题各六色；新建便签按当前主题的轮换指针取下一个颜色。每套主题的“下一张用什么颜色”指针仍然分别记住；保存新主题后会重排全部已有便签。
- 每张便签保存 `color`（当前 HEX）与 `colorIndex`（0–5 色位）。例如彩虹糖第 1 色 `#FFE066` 的便签，切到深海玻璃后变成第 1 色 `#1B3A5F`；第 2 色 `#FFB3C6` 变成 `#2A9D8F`，以此类推。再切到高级灰时同样映射到 `#343A40`、`#6C757D`… 切回彩虹糖回到 `#FFE066`、`#FFB3C6`…（手动换过色位的便签跟随它最近的手动色位）。
- 每张便签底部六颗颜色点只显示当前主题六色，点击即可在当前主题内换色。
- 墨色自动：按纸色相对亮度计算，深色纸自动白字（`#FFFFFF`），浅色纸自动深墨（`#1F1B16`）；正文、时间、图标、工具、状态都随纸色切换。8 套主题中带白字的具体纸色见下表。

### Pin 固定

- 未固定：Pin 默认透明且不接收指针事件，保持纸面干净；悬停在便签上时显示**空心 Pin**，键盘 Tab 聚焦该按钮时也能看到并可操作。
- 点击固定：纸条移到列表最上，顶部出现红色 `Pinned / 已固定` 标贴，Pin 按钮保持常驻并变为**红底白色实心 Pin**，即使鼠标移开也一直可见。
- 多张固定按 Pin 的先后排序，先固定的在最上；重复点已固定的不改变顺序；取消后再固定排到已固定队列末尾；未固定区按创建时间倒序（最新在前）；固定的始终在未固定之上。
- `pinnedAt` / `pinSeq` 落盘，重启保留；归档、回收站保留 Pin 状态，回收站中禁止改 Pin/正文/颜色。

### 拖动调整高度

- 每张便签右下角有斜纹握柄；按住上下拖动只改高度，宽度永远跟随右侧栏。
- 拖动时纸条变平、投影加深、握柄高亮、浮出实时 `264 px` 读数；范围夹取 96–900px。
- 松手立即保存；重开插件、重启应用保持同样高度；内容比高度长时在纸内滚动，多余高度留在纸面内，色点与工具始终贴底。
- 双击握柄恢复自适应；键盘聚焦握柄可用 `↑ / ↓` 每次调 16px。失焦/指针取消也会正确结束拖动并保存最后高度。

### 文字加粗与荧光高亮

- 点击便签进入编辑（`contenteditable`，中文输入、多行、纯文本粘贴、截图粘贴）。
- 选中文字后，底部颜色点右侧两枚小按钮亮起：**B** 加粗、**荧光笔** 高亮。没有复杂富文本工具栏。
- `B` 为粗体（800 字重，英文与中文都清晰可辨）；荧光笔是暖黄色底 + 深色字，深色纸上同样清楚。两者可叠加、可只覆盖一句里的一小段、可跨行；再次点击取消。取消按选区触及的整个格式包裹段处理，与常见编辑器按段切换一致。
- 保存最小受控方言：仅 `<b>`、`<mark>`、`<br>`（`strong → b`），Host 单遍白名单清洗，剥离所有属性、样式、事件和其他标签；纯文本同步保存供搜索/复制/Agent 使用。
- 通过 Agent `deepsticky_update` 用纯文本改写会清除该便签格式；只改颜色、置顶、高度不影响格式。重载插件后格式保留。

### 本地持久化

所有便签、颜色与色位、受控富文本、Pin 顺序、自定义高度、主题、阴影开关、界面语言、每主题新便签轮换进度都写入本机同一个 JSON。卸载/禁用插件不删数据，重新启用恢复。

## 8 套主题配色表

| # | 主题 | 颜色 1 | 颜色 2 | 颜色 3 | 颜色 4 | 颜色 5 | 颜色 6 |
|---|---|---|---|---|---|---|---|
| 1 | 彩虹糖 Rainbow Candy | `#FFE066` | `#FFB3C6` | `#A8E6CF` | `#C5F0A4` | `#DCC6F5` | `#A9D6F5` |
| 2 | 深海玻璃 Deep Sea Glass | `#1B3A5F` | `#2A9D8F` | `#89C2D9` | `#EAF6FB` | `#FFB4A2` | `#E9C46A` |
| 3 | 樱花奶白 Sakura Cream | `#FFD6E0` | `#FFF8EE` | `#C7D8EA` | `#CDEAC0` | `#E3D0F5` | `#FFD8B8` |
| 4 | 暗夜宫廷 Midnight Court | `#7B2D43` | `#4A306D` | `#22304A` | `#E8B4B8` | `#D9DEE8` | `#E9C97E` |
| 5 | 马卡龙 Macaron | `#FFC8DD` | `#FDFFB6` | `#CAFFBF` | `#9BF6FF` | `#BDB2FF` | `#FFD6A5` |
| 6 | 秋日枫糖 Autumn Maple | `#D97D54` | `#E9B44C` | `#C8A88A` | `#A3B18A` | `#B5654D` | `#F2E3C9` |
| 7 | 冰川薄荷 Glacier Mint | `#BDE0FE` | `#B9FBC0` | `#CDB4DB` | `#F8F9FA` | `#A2D2FF` | `#FFC8DD` |
| 8 | 高级灰 Premium Gray | `#343A40` | `#6C757D` | `#ADB5BD` | `#F1FAEE` | `#457B9D` | `#9D0208` |

自动白字的深色纸：`#1B3A5F`、`#2A9D8F`、`#7B2D43`、`#4A306D`、`#22304A`、`#B5654D`、`#343A40`、`#6C757D`、`#457B9D`、`#9D0208`；其余纸色自动深墨 `#1F1B16`。Host 与 Client 两端使用同一亮度公式（相对亮度阈值 0.28）。

## 英文实机截图

GitHub 宣传图统一使用 DeepSticky 自带 **English UI** 实机运行并截图；全部为右侧栏内容裁切（`docs/themes/` 保留八张 488×977 单图，`docs/images/` 保留下面这些概览与功能图）。

| 设置面板：全局配色 · 阴影开关 · Language · 保存 | 加粗 + 荧光高亮 |
|---|---|
| ![English settings](docs/images/settings.png) | ![Bold and highlight](docs/images/rich-formatting.png) |

| Pin：默认隐藏 → 悬停空心 → 固定后常驻实心 | 阴影开关：便签与 New 同时开关 |
|---|---|
| ![Pin overview](docs/images/pin-overview.png) | ![Shadows overview](docs/images/shadows-overview.png) |

![Drag to resize](docs/images/resize-overview.png)

八套单张： [01 Rainbow Candy](docs/themes/01-rainbow.png) · [02 Deep Sea Glass](docs/themes/02-deepsea.png) · [03 Sakura Cream](docs/themes/03-sakura.png) · [04 Midnight Court](docs/themes/04-court.png) · [05 Macaron](docs/themes/05-macaron.png) · [06 Autumn Maple](docs/themes/06-maple.png) · [07 Glacier Mint](docs/themes/07-glacier.png) · [08 Premium Gray](docs/themes/08-gray.png)

原始验收还包含：全局主题点击前后（同一批 6 张便签原位换色落盘）、中文界面切换、拖动前后与保存的 `height`、富文本 `html` 与重载保留等，保存在维护者私有验收目录，不随公开仓库分发。

## 安装

DeepSticky 是标准 DSH bundle，源码即运行文件，没有构建步骤、没有 npm 依赖、没有安装脚本。

1. 克隆本仓库到任意本地目录，例如 `~/plugins/DeepSticky`。
2. 在 DeepSeek Harness 中安装本地插件目录：
   - 打开 **插件 / Plugins** 页面 → 添加本地插件 → 选择 `DeepSticky` 目录；或
   - 在 Agent 中调用 `plugin_manager install_bundle`，`target` 填该目录的绝对路径。
3. 插件链接进当前 profile 并立即启用。首次默认中文界面、彩虹糖主题、阴影开启。
4. 入口：最左侧工具栏固定行 **DeepSticky**，或右侧起始页的 DeepSticky 卡片；面板右上角齿轮进入设置。

要求：DSH `^0.3.0-rc.4`（在 `0.3.0-rc.4` 上实机验证）。桌面端 Web 渲染层现代 Chromium 内核（`contenteditable`、`PointerEvent`、`color-mix`、`:focus-visible` 等标准能力）。

## 数据、迁移与隐私

- 数据目录：`$DSH_HOME/storages/deepsticky/`，默认 `~/.dsh/storages/deepsticky/`。
  - `notes.json`：当前结构化版本 `version: 3`；`settings: { themeId, shadows, language }`、`rev`、每主题 `rotation`、`pinSeq`、`notes[]`。每张便签含 `text`、受控 `html`、`color`、`colorIndex`、`images` 引用、`height`、`pinnedAt`、`status`、时间戳。
  - `attachments/<id>.webp|png|jpg|gif`：粘贴图片；目录 `0700`、文件 `0600`。
- 原子写入：临时文件写完再 `rename`；一次主题全局换色在单次 mutation 内完成并只落盘一次。损坏 JSON 改名备份，不覆盖原文件。
- 全局于当前 DSH profile，不绑定会话；切换/关闭会话、重开应用都不丢。
- 不联网、不外发、不读取其他插件数据。图片只在当前本机页面与磁盘间流转。无遥测。
- **v0.1 → v0.3**：旧命名纸色 `yellow/pink/aqua/mint/lavender/peach` 映射为色位 0–5，再采用当前全局主题（默认彩虹糖）对应颜色；正文转义生成 HTML，高度/Pin 默认值补齐。
- **v0.2 → v0.3**：旧文件没有 `colorIndex`，迁移按便签原 HEX 所属色表推断色位，优先使用旧 `settings.themeId` 对应主题的色位，因此同为 `#FFC8DD` 的便签在 Macaron 记 0 号、在 Glacier Mint 记 5 号不会混淆。迁移在读取时完成，首次下一次写入即持久化为 `version: 3`；若旧本子在 v0.2 下已经混有多套主题颜色，同一色位可能收拢成新主题的同一个颜色，这是全局主题化的预期归一。迁移前的运行数据原文另存于仓库外备份。

## Agent 工具

界面和 Agent 调用同一套 Host 存储；Agent 写入后，已打开的便签面板约 3 秒内自动刷新。

| 工具 | 作用 |
|---|---|
| `deepsticky_list` | 列 `active`（默认）/ `archive` / `trash`；置顶按 Pin 先后在前，其后按创建时间倒序；标记 `[pinned]`、颜色、更新时间、预览、图片数 |
| `deepsticky_read` | 读全文与元数据：状态、Pin 序号、高度、是否含加粗/高亮、时间戳、图片本地路径与尺寸 |
| `deepsticky_search` | 纯文本不区分大小写搜索 |
| `deepsticky_add` | 新建纯文本；省略颜色时取当前主题轮换下一色；显式颜色必须是当前主题六色之一的 HEX |
| `deepsticky_update` | 改正文/换色；正文按纯文本替换并清格式，只改颜色保留格式；颜色必须在当前主题，换色同时更新 `colorIndex` |
| `deepsticky_pin` / `deepsticky_unpin` | 固定/取消固定；重复固定保持原位置 |
| `deepsticky_archive` / `deepsticky_unarchive` | 归档/取消归档；归档便签跟随全局换色 |
| `deepsticky_trash` / `deepsticky_restore` | 软删除/恢复；保留 Pin、高度、颜色色位与格式 |

Agent 工具描述保持英文（面向模型），不随界面语言切换；界面语言只影响人看到的 DeepSticky 面板。

## 代码结构

```text
DeepSticky/
├── README.md
├── LICENSE                MIT © 2026 XianyunFu
├── .gitignore
├── package.json           @local/deepsticky 0.3.0，DSH bundle/client 清单
├── cordis.patch.yml       Host 行声明
├── icon.svg
├── index.js               Host：认证 fetch 路由 + deepsticky_* 工具
├── client.js              Client：左侧入口 / 右侧面板 / 设置 / 全局换色 / i18n / Pin / 富文本
├── lib/
│   ├── store.js           持久层：全局色位、语言、Pin、高度、受控 HTML、v1/v2 迁移、原子落盘
│   └── themes.js          8 套主题色表、旧色映射、colorSlotForHex、自动墨色
├── locale/
│   ├── zh.json
│   └── en.json            插件清单元数据（v0.3.1 描述）
├── docs/
│   ├── images/            英文实机功能图、总览、左侧行
│   └── themes/            8 套英文实机单张（488×977）
└── tests/
    ├── store.test.mjs     Node 内置断言：存储、迁移、全局色位与富文本
    └── host.test.mjs      Host 路由回归：settings 响应保留已水合的图片 dataUrl
```

### 主要协议

- **Client 入口**：`ctx.sidebarRightTabs.register` + `ctx.slots.register`（右侧面板、自定义标签标题）；`sidebar.panellist` 左侧固定入口捕获本行点击，调用 `ctx.sidebarRight.openTab/toggleExpanded`，不切主栏不弹窗。
- **Host 传输**：`ctx.connection.fetch.register` 注册 `/api/deepsticky/{state,rev,create,update,settings,pin,addImages,trash,restore}`，仅 POST JSON、宿主认证、`Cache-Control: no-store`。
- **设置**：`POST /api/deepsticky/settings` 接受 `themeId`（8 个合法 id）、`shadows`（boolean）、`language`（`zh` | `en`）；响应 `settings`、`recolored` 数量与当前活跃 `notes`。v0.3.1 起路由先 `hydrate()` 每条返回便签，`notes[].images[].dataUrl` 必须与 `/state` 一样完整；Client 仅从设置草稿点「保存」时调用。
- **全局换色**：`DeepStickyStore.updateSettings({themeId})` 遍历全部 `state.notes`（含 archived/trash），`note.color = newTheme.colors[note.colorIndex]`；不修改 `updatedAt`、Pin、高度、HTML；单次 `rev+1` 持久化。Client 先乐观重映射再以服务端结果校准，失败回滚设置与便签。
- **创建/换色**：`create` 自动轮换或校验当前主题显式色，同时写入 `color` 与 `colorIndex`；`update.color` 同样校验当前主题并更新色位。
- **界面语言**：Client 的 `tt()` 完全由 `settings.language` 选择 `ZH`/`EN` 字典，日期用 `Intl.DateTimeFormat('zh-CN'|'en-US')`，根节点带 `data-language`；不依赖宿主 locale 才能显示英文。
- **富文本**：只允许 `b / strong→b / mark / br`，属性全剥离；纯文本由受控 HTML 推导。加粗字重 CSS 800，仅表现层，HTML 仍是 `<b>`。
- **无外部值依赖**：Client 只从页面模块表 `require('react')`，不 import 任何 `@deepseek-ai/dsh-client-*` 运行时包。

## 测试与验收

```bash
node --check index.js
node --check lib/store.js
node --check lib/themes.js
node --check client.js
node tests/store.test.mjs
node tests/host.test.mjs
```

`tests/store.test.mjs`（v3）覆盖：

- 8×6 色值精确；每个色位识别；共享色 `#FFC8DD` 在 Macaron 0 / Glacier Mint 5 的上下文消歧；深纸白字/浅纸深墨；
- 新建轮换与每主题续点；显式色必须当前主题；`colorIndex` 写入与手动换色；
- 全局换主题：已有普通/固定/归档/回收站便签全部按位换色，内容/格式/Pin/高度/`updatedAt` 保持；返回 `recolored`；切回时回原色位；
- 阴影、语言 `zh`/`en` 落盘与非法值拒绝；未知设置键拒绝；
- HTML 白名单清洗（属性/事件/脚本/图片 XSS）、纯文本推导、格式保存与纯文本更新清除；
- Pin 先后、新建不越顶、重复固定不动、取消再固定排末尾、重启保留、回收站拒绝 Pin、换主题固定便签一起换色；
- 高度保存、96–900 夹取、恢复自适应、非法值拒绝；
- `tests/host.test.mjs` 覆盖真实路由注册、创建、PNG 上传、连续 `/settings` 改主题/语言/阴影后的 `dataUrl` 完整性以及 Agent 读取；
- 图片 PNG 解码、权限 `0600`、内容伪装拒绝、数量限制；
- 并发创建与全局换色后轮换分配；磁盘重载一致；`version: 3` 持久化；损坏文件备份不覆盖；
- v0.1 迁移到默认全局彩虹糖并按位换到 Gray；v0.2 混合旧色本子升级到 Deep Sea/Gray 的色位映射，写入 `colorIndex`。

实机验收（DSH 桌面端 `0.3.0-rc.4`，Computer Use 操作真实窗口、截图与磁盘核对）覆盖并全部通过：

- v0.3 时验证中文预览切 English 即时重绘全部标签、按钮、日期与状态；v0.3.1 改为草稿预览、保存后磁盘才写入 `language: "en"`，并有中文/英文带保存按钮截图。
- v0.3 验证全局按位换色；v0.3.1 进一步在带真实附件的便签上以草稿→保存验证 Rainbow Candy/Glacier Mint 多次切换，图片始终可见，Host `settings` 响应 dataUrl 与磁盘附件一致。
- Pin：未固定时所有 Pin 图标不可见；真实鼠标悬停/激活中间便签后出现空心 Pin、复制与删除；用 Host 固定 A、B 后刷新，A/B 顶部红色 Pinned 标贴 + 红底白色实心 Pin 常驻，未固定 C 仍隐藏。
- 阴影：设置开时便签与 New 均有外投影；真实点击关闭后设置/磁盘 `shadows:false`，便签与 New 同时变平；重新打开恢复并留最终状态。
- 拖动：英文单张便签由自然高度拖动到 `height: 264`，落盘；再次拖到 `310` 并重载，高度/正文/格式保留；`rich-formatting-en` 截图显示 310px 定高便签。
- 富文本：英文便签内输入句子，选中 `bold the headline` 点击 Bold 保存为 `<b>`；选中 `highlight the key line` 点击高亮保存为 `<mark>`；重载后静态视图仍粗体+荧光；磁盘 `html = … <b>bold the headline</b>, <mark>highlight the key line</mark>`。
- 八套主题在 English UI 下逐套加载 6 张便签实机截图，自动白字/深墨与色点选中环逐张可见。
- v0.3.1 保留真实用户数据：保存/放弃均不改变正文格式、Pin、高度或附件哈希；最终回到原来的 `中文 + 冰川薄荷 + 阴影开`，重载后图片仍加载。

私有验收目录保存英文 8 张单图、总览、设置、Pin 三态、阴影对比、全局换主题前后、富文本与原始整窗口截图以及升级前数据备份；均不进入公开仓库。

## 已知边界

- **纹理类占位**：纸张纹理、贴画、背景纹理仍只是设置入口占位，未实现，也不影响配色主题。
- **全局主题迁移的色位归并**：v0.2 只存 HEX 时无法区分同一 HEX 在不同主题的语义，v0.3 用“旧活动主题优先、旧色表色位”推断；跨旧主题混排的便签可能收拢到新主题同一色位，这是把多套旧色统一为全局主题的正常结果。升级后的下一次主题切换完全按 `colorIndex` 精确映射。
- **每主题轮换**：换主题会重染全部旧便签，但不会消耗新主题的创建轮换指针；各主题指针独立保存。新建/手动换色都必须在当前主题六色内。
- **语言范围**：只切 DeepSticky 自己的界面；DSH 左侧工具栏原生标签、聊天区与其他插件仍随宿主语言。默认新安装为中文；英文为完整内置字典但未做 RTL/其他语言。设置中的语言是草稿预览，只有点保存才持久化。
- **本地单机**：不云同步、不跨设备；不同步到其他浏览器 profile。
- **Pin 可见性**：设计面向有悬停的桌面指针环境；触屏无 hover 时点击便签会进入编辑，但未固定 Pin 仍需键盘聚焦或外接鼠标悬停显示（固定后的便签不受影响，常驻可点）。
- **富文本范围**：仅加粗（`<b>` 字重 800）、荧光高亮（`<mark>`）、换行/纯文本粘贴；不支持斜体/下划线/字体/字号/颜色/列表，撤销栈不跨重启保存。取消 B 或高亮会移除选区触及的整个同名包裹段。
- **粘贴图片**：统一转 WebP（最长边 2560px、质量 0.92），GIF 动图变静态一帧；单张便签最多 12 张、单图解码后上限 16 MiB；富文本以外来 HTML 按纯文本插入。
- **容量**：正文 200,000 字符；高度 UI 夹取 96–900px；超长内容在定高便签内滚动，自适应便签整体长高。
- **宿主外观/语言覆盖**：实机截图在 macOS 桌面端浅色宿主完成；英文截图只切 DeepSticky 自己的语言，宿主侧边栏仍是宿主语言。深色宿主与英文外的宿主 locale 未单独截图；面板文字使用宿主 `--dsw-alias-label-*` token。
- **左侧入口实现**：复用 `sidebar.panellist` 的图标行样式并在本行捕获点击切换右侧栏；若未来 DSH 改动该内部委托，需要按新版本适配。

## License

[MIT](LICENSE) © 2026 XianyunFu

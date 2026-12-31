/**
 * DeepSticky v0.3 Client half.
 *
 * A native right-sidebar tab plus a fixed left-sidebar launcher that toggles
 * it. Eight global colour themes recolour every existing note, a shadow switch
 * is shared by notes and New, ordinary notes reveal Pin on hover while pinned
 * notes stay solid, the UI persists a 中文/English choice, and vertical resize
 * plus a tiny rich-text dialect (bold + highlighter) complete the surface.
 *
 * React is provided by the page module table; no Harness Client package is
 * imported as a value. Styles are scoped under `.ds-` and unmount with the tab.
 */
window.__ModuleLoader__.load({
  id: '@local/deepsticky',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback } = React

    const NS = 'deepsticky'
    const TAB_ID = '@local/deepsticky'
    const KIND = 'deepsticky'
    const NAV_ID = 'deepsticky'
    const API = '/api/deepsticky'
    const MIN_HEIGHT = 96
    const MAX_HEIGHT = 900
    const TILTS = ['0deg', '0.30deg', '-0.26deg', '0.32deg', '-0.20deg', '0.22deg', '-0.18deg']

    const THEMES = [
      { id: 'rainbow', name: '彩虹糖', nameEn: 'Rainbow Candy', colors: ['#FFE066', '#FFB3C6', '#A8E6CF', '#C5F0A4', '#DCC6F5', '#A9D6F5'] },
      { id: 'deepsea', name: '深海玻璃', nameEn: 'Deep Sea Glass', colors: ['#1B3A5F', '#2A9D8F', '#89C2D9', '#EAF6FB', '#FFB4A2', '#E9C46A'] },
      { id: 'sakura', name: '樱花奶白', nameEn: 'Sakura Cream', colors: ['#FFD6E0', '#FFF8EE', '#C7D8EA', '#CDEAC0', '#E3D0F5', '#FFD8B8'] },
      { id: 'court', name: '暗夜宫廷', nameEn: 'Midnight Court', colors: ['#7B2D43', '#4A306D', '#22304A', '#E8B4B8', '#D9DEE8', '#E9C97E'] },
      { id: 'macaron', name: '马卡龙', nameEn: 'Macaron', colors: ['#FFC8DD', '#FDFFB6', '#CAFFBF', '#9BF6FF', '#BDB2FF', '#FFD6A5'] },
      { id: 'maple', name: '秋日枫糖', nameEn: 'Autumn Maple', colors: ['#D97D54', '#E9B44C', '#C8A88A', '#A3B18A', '#B5654D', '#F2E3C9'] },
      { id: 'glacier', name: '冰川薄荷', nameEn: 'Glacier Mint', colors: ['#BDE0FE', '#B9FBC0', '#CDB4DB', '#F8F9FA', '#A2D2FF', '#FFC8DD'] },
      { id: 'gray', name: '高级灰', nameEn: 'Premium Gray', colors: ['#343A40', '#6C757D', '#ADB5BD', '#F1FAEE', '#457B9D', '#9D0208'] },
    ]
    const DEFAULT_SETTINGS = { themeId: 'rainbow', shadows: true, language: 'zh' }

    const ZH = {
      guideDescription: '随手贴，关掉会话也还在',
      subtitle: '存在本机 · 关掉会话也还在',
      count: '{count} 张', countOne: '{count} 张',
      newNote: '新建', newNoteAria: '新建便签',
      placeholder: '在这里粘贴截图、文字，或者直接写…',
      captionPlaceholder: '加一句说明…',
      noteAria: '{color}便签',
      copy: '复制便签', remove: '移到废纸篓',
      pin: '固定到顶部', unpin: '取消固定', pinned: '已固定',
      pinToast: '已固定到顶部', unpinToast: '已取消固定',
      pinFailed: '固定失败：{error}', unpinFailed: '取消固定失败：{error}',
      colors: '便签颜色', useColor: '换成主题色 {index}（{hex}）',
      saved: '自动保存', saving: '保存中…', saveFailed: '保存失败 · 重试',
      justNow: '刚刚', today: '今天', yesterday: '昨天', monthDay: '{month}{day}日', dateWithYear: '{year}年{month}{day}日', intlLocale: 'zh-CN',
      copiedText: '已复制文字', copiedImage: '已复制图片', copiedBoth: '已复制图片和文字', copiedTextOnly: '已复制文字；图片可点开后单独复制', nothingToCopy: '这张便签还是空的', copyFailed: '复制失败，请点开内容手动复制',
      imagePasting: '正在贴入图片…', imagePasted: '图片已贴进便签', imagePasteFailed: '图片没能贴进来：{error}',
      deleteToast: '已删除这张便签', deleteFailed: '删除失败：{error}', undo: '撤销', restored: '已恢复这张便签', restoreFailed: '撤销失败：{error}',
      createFailed: '新建失败：{error}',
      loading: '正在翻开便签本…', loadFailed: '便签本没能打开', loadHint: '本地数据没有丢失，可以再试一次。', retry: '重试',
      emptyTitle: '还没有便签', emptyAction: '新建第一张',
      imageAlt: '便签里贴的图片', imagePreview: '查看图片', closeImage: '关闭大图', missingImage: '图片文件找不到了', imageLoading: '正在载入图片…',
      settingsOpen: '打开设置', settingsClose: '收起设置', settingsTitle: '设置',
      themeSection: '全局配色', themeHint: '全局生效 · 已创建的便签一起换色',
      shadowsLabel: '便利贴阴影', shadowsHint: '同时控制所有便签与「新建」按钮',
      languageLabel: '界面语言', languageHint: '即时预览界面语言，保存后记住选择',
      languageZh: '中文', languageEn: 'English',
      saveSettings: '保存', settingsSaved: '设置已保存',
      comingSection: '纸张 / 贴画 / 背景纹理', comingSoon: '即将推出',
      comingPaper: '纸张纹理', comingSticker: '贴画', comingBackground: '背景纹理',
      settingsFailed: '设置没能保存：{error}',
      formatBold: '加粗选中文字', formatHighlight: '高亮选中文字',
      resizeHandle: '拖动调整高度 · 双击恢复自适应',
      resizeToastReset: '已恢复自适应高度',
      theme_rainbow: '彩虹糖', theme_deepsea: '深海玻璃', theme_sakura: '樱花奶白', theme_court: '暗夜宫廷',
      theme_macaron: '马卡龙', theme_maple: '秋日枫糖', theme_glacier: '冰川薄荷', theme_gray: '高级灰',
    }

    const EN = {
      guideDescription: 'Quick notes that outlive the chat',
      subtitle: 'Stored locally · survives every chat',
      count: '{count} notes', countOne: '{count} note',
      newNote: 'New', newNoteAria: 'New sticky note',
      placeholder: 'Paste a screenshot, text, or just start writing…',
      captionPlaceholder: 'Add a caption…',
      noteAria: '{color} sticky note',
      copy: 'Copy note', remove: 'Move to Trash',
      pin: 'Pin to top', unpin: 'Unpin', pinned: 'Pinned',
      pinToast: 'Pinned to the top', unpinToast: 'Unpinned',
      pinFailed: 'Could not pin: {error}', unpinFailed: 'Could not unpin: {error}',
      colors: 'Paper colour', useColor: 'Use theme colour {index} ({hex})',
      saved: 'Autosaved', saving: 'Saving…', saveFailed: 'Save failed · Retry',
      justNow: 'Just now', today: 'Today', yesterday: 'Yesterday', monthDay: '{month} {day}', dateWithYear: '{month} {day}, {year}', intlLocale: 'en-US',
      copiedText: 'Text copied', copiedImage: 'Image copied', copiedBoth: 'Image and text copied', copiedTextOnly: 'Text copied; open the image to copy it separately', nothingToCopy: 'This note is still blank', copyFailed: 'Copy failed — open the note and copy manually',
      imagePasting: 'Pasting image…', imagePasted: 'Image added to the note', imagePasteFailed: 'Could not paste the image: {error}',
      deleteToast: 'Note moved to Trash', deleteFailed: 'Could not delete: {error}', undo: 'Undo', restored: 'Note restored', restoreFailed: 'Could not undo: {error}',
      createFailed: 'Could not create the note: {error}',
      loading: 'Opening your notebook…', loadFailed: 'The notebook could not be opened', loadHint: 'Your local data is safe. Try once more.', retry: 'Retry',
      emptyTitle: 'No notes yet', emptyAction: 'Make the first one',
      imageAlt: 'Image pasted into a sticky note', imagePreview: 'Image preview', closeImage: 'Close image', missingImage: 'The image file is missing', imageLoading: 'Loading image…',
      settingsOpen: 'Open settings', settingsClose: 'Close settings', settingsTitle: 'Settings',
      themeSection: 'Global palette', themeHint: 'Every note follows this palette',
      shadowsLabel: 'Sticky-note shadows', shadowsHint: 'Controls every note and the New button together',
      languageLabel: 'Language', languageHint: 'Preview the UI instantly; Save remembers your choice',
      languageZh: '中文', languageEn: 'English',
      saveSettings: 'Save', settingsSaved: 'Settings saved',
      comingSection: 'Paper / stickers / backdrop texture', comingSoon: 'Coming soon',
      comingPaper: 'Paper texture', comingSticker: 'Stickers', comingBackground: 'Backdrop texture',
      settingsFailed: 'Could not save settings: {error}',
      formatBold: 'Bold selected text', formatHighlight: 'Highlight selected text',
      resizeHandle: 'Drag to resize height · double-click to fit content',
      resizeToastReset: 'Height reset to fit content',
      theme_rainbow: 'Rainbow Candy', theme_deepsea: 'Deep Sea Glass', theme_sakura: 'Sakura Cream', theme_court: 'Midnight Court',
      theme_macaron: 'Macaron', theme_maple: 'Autumn Maple', theme_glacier: 'Glacier Mint', theme_gray: 'Premium Gray',
    }

    const CSS = `
.ds-root{
  --ds-sans:"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  --ds-shadow-rest:drop-shadow(0 1px 1px rgba(1,8,16,.38)) drop-shadow(0 5px 8px rgba(1,8,16,.23));
  --ds-shadow-hover:drop-shadow(0 1.2px 1.3px rgba(1,8,16,.38)) drop-shadow(0 10px 14px rgba(1,8,16,.27));
  --ds-shadow-active:drop-shadow(0 1.2px 1.3px rgba(1,8,16,.38)) drop-shadow(0 10px 14px rgba(1,8,16,.27)) drop-shadow(0 22px 28px rgba(1,8,16,.10));
  --ds-shadow-drag:drop-shadow(0 2px 2px rgba(1,8,16,.36)) drop-shadow(0 16px 24px rgba(1,8,16,.34));
  --ds-new-shadow:inset 0 1px 0 rgba(255,255,255,.72),inset 0 -1px 0 rgba(170,124,0,.22),inset 0 0 0 .5px rgba(255,246,180,.35),0 1px 1.5px rgba(0,8,16,.42),0 6px 14px rgba(0,10,20,.24);
  position:relative;display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;width:100%;
  box-sizing:border-box;overflow:hidden;container-type:inline-size;
  color:var(--dsw-alias-label-primary,#EEF6FA);font-family:var(--ds-sans);
  -webkit-font-smoothing:antialiased;text-rendering:geometricPrecision;
}
.ds-root *,.ds-root *::before,.ds-root *::after{box-sizing:border-box;}
.ds-root button{font-family:inherit;}
.ds-root[data-shadows="off"]{--ds-shadow-rest:none;--ds-shadow-hover:none;--ds-shadow-active:none;--ds-shadow-drag:none;--ds-new-shadow:inset 0 1px 0 rgba(255,255,255,.72),inset 0 -1px 0 rgba(170,124,0,.22),inset 0 0 0 .5px rgba(255,246,180,.35);}
.ds-root mark{background:linear-gradient(180deg,rgba(255,216,77,0) 8%,#FFD84D 8%,#FFD84D 92%,rgba(255,216,77,0) 92%);color:#241B08!important;border-radius:2px;padding:0 .08em;-webkit-box-decoration-break:clone;box-decoration-break:clone;font-weight:inherit;}
.ds-root b,.ds-root strong{font-weight:800;}

/* ---------- header ---------- */
.ds-header{flex:none;padding:16px 64px 0 26px;}
.ds-header-in{width:100%;max-width:520px;margin:0 auto;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;}
.ds-titles{min-width:0;}
.ds-title-row{display:flex;align-items:center;min-width:0;}
.ds-title{font-size:22px;line-height:30px;font-weight:600;letter-spacing:.15px;color:var(--dsw-alias-label-primary,#EEF6FA);white-space:nowrap;text-shadow:0 1px 1px rgba(0,10,20,.12);}
.ds-count{margin-left:9px;margin-top:3px;height:20px;padding:0 8px;border-radius:10px;display:inline-flex;align-items:center;flex:none;
  font-size:11px;line-height:1;font-weight:500;letter-spacing:.3px;font-variant-numeric:tabular-nums;white-space:nowrap;
  color:var(--dsw-alias-label-secondary,#A7C3D3);
  background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 8%,transparent);
  box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-label-primary,#A6CBDF) 10%,transparent);}
.ds-subtitle{margin-top:2px;font-size:11.5px;line-height:17px;letter-spacing:.25px;font-weight:400;color:var(--dsw-alias-label-secondary,#86A2B4);opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ds-head-actions{display:flex;align-items:center;gap:8px;flex:none;}
.ds-gear{appearance:none;-webkit-appearance:none;width:36px;height:36px;margin:0;padding:0;border:0;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none;
  color:var(--dsw-alias-label-secondary,#6F8696);background:transparent;transition:background .14s ease,color .14s ease,transform .2s ease;}
.ds-gear:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary,#1F2D3A) 8%,transparent);color:var(--dsw-alias-label-primary,#1F2D3A);}
.ds-gear:active{transform:scale(.95);}
.ds-gear:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#EEF6FA);outline-offset:2px;}
.ds-gear[aria-expanded="true"]{color:var(--dsw-alias-label-primary,#1F2D3A);background:color-mix(in srgb,var(--dsw-alias-label-primary,#1F2D3A) 10%,transparent);}
.ds-gear svg{display:block;}
.ds-new{
  flex:none;margin-top:0;height:36px;padding:0 15px 0 12px;border-radius:10px;border:0;display:inline-flex;align-items:center;gap:5px;
  font-size:14px;font-weight:600;letter-spacing:.35px;color:#2F2607;cursor:pointer;white-space:nowrap;user-select:none;
  background:linear-gradient(180deg,#FFF492 0%,#FFEC74 46%,#FFE358 100%);
  box-shadow:var(--ds-new-shadow);
  transition:transform .12s ease,filter .12s ease;
}
.ds-new:hover{filter:brightness(1.035);}
.ds-new:active{transform:translateY(1px);}
.ds-new:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#EEF6FA);outline-offset:2px;}
.ds-new[disabled]{opacity:.62;cursor:default;filter:none;transform:none;}
.ds-new svg{display:block;width:14px;height:14px;margin-top:-.5px;flex:none;}

/* ---------- scroll column ---------- */
.ds-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:18px 64px 30px 26px;scrollbar-width:thin;scrollbar-color:rgba(145,182,204,.28) transparent;}
.ds-col{width:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:14px;}

/* ---------- flat colour paper ---------- */
.ds-note{
  position:relative;width:100%;color:var(--ds-ink);transform:rotate(var(--ds-tilt,0deg));transform-origin:50% 45%;
  filter:var(--ds-shadow-rest);transition:transform .16s ease,filter .16s ease;
}
.ds-note:hover{transform:rotate(0deg) translateY(-1px);filter:var(--ds-shadow-hover);}
.ds-note.ds-active{transform:rotate(0deg) translateY(-1px);filter:var(--ds-shadow-active);}
.ds-note.ds-resizing{transform:rotate(0deg) translateY(0)!important;transition:none!important;filter:var(--ds-shadow-drag)!important;z-index:6;}
.ds-note[data-tone="light-ink"]{--ds-soft-ring:rgba(255,255,255,.46);--ds-edge:rgba(255,255,255,.17);--ds-inset-top:rgba(255,255,255,.14);--ds-inset-bottom:rgba(0,0,0,.12);}
.ds-note[data-tone="dark-ink"]{--ds-soft-ring:rgba(31,27,22,.26);--ds-edge:rgba(60,40,10,.13);--ds-inset-top:rgba(255,255,255,.28);--ds-inset-bottom:rgba(70,40,0,.065);}
.ds-sheet{
  position:relative;display:flex;flex-direction:column;width:100%;padding:15px 20px 14px;border-radius:5px;color:var(--ds-ink);cursor:text;
  background:var(--ds-note-bg);
  box-shadow:inset 0 0 0 .55px var(--ds-edge),inset 0 1px 0 var(--ds-inset-top),inset 0 -1px 0 var(--ds-inset-bottom);
}
.ds-sheet.ds-fixed{overflow:hidden;}
.ds-note.ds-resizing .ds-sheet{cursor:ns-resize;}

/* ---------- pinned marker ---------- */
.ds-pin-badge{position:absolute;top:-11px;left:50%;transform:translateX(-50%);z-index:5;height:24px;padding:0 9px 0 8px;border-radius:12px;display:inline-flex;align-items:center;gap:4px;
  background:linear-gradient(180deg,#F05A5F 0%,#E0444B 100%);color:#fff;font-size:11px;line-height:1;font-weight:600;letter-spacing:.25px;white-space:nowrap;pointer-events:none;
  box-shadow:0 2px 5px rgba(80,10,15,.30),inset 0 1px 0 rgba(255,255,255,.30),inset 0 0 0 .5px rgba(120,10,15,.25);}
.ds-pin-badge svg{display:block;transform:rotate(-18deg);margin-top:-1px;}

/* ---------- meta row ---------- */
.ds-meta{flex:none;display:flex;align-items:center;height:16px;font-size:11px;line-height:16px;font-weight:500;letter-spacing:.35px;font-variant-numeric:tabular-nums;color:var(--ds-ink);}
.ds-time{opacity:.82;transform:translateY(-.1px);white-space:nowrap;}
.ds-actions{margin-left:auto;display:flex;align-items:center;gap:1px;margin-right:-5px;}
.ds-act{appearance:none;-webkit-appearance:none;margin:0;border:0;padding:0;width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex:none;
  color:var(--ds-ink);background:transparent;cursor:pointer;transition:background .12s ease,opacity .14s ease;}
.ds-act:hover{background:color-mix(in srgb,var(--ds-ink) 13%,transparent);}
.ds-act:active{background:color-mix(in srgb,var(--ds-ink) 19%,transparent);}
.ds-act:focus-visible{outline:1.5px solid var(--ds-ink);outline-offset:1px;}
.ds-act:disabled{opacity:.3;cursor:default;}
.ds-act:disabled:hover{background:transparent;}
.ds-act svg{display:block;}
.ds-act.ds-reveal{opacity:0;pointer-events:none;}
.ds-note:hover .ds-act.ds-reveal,.ds-note:focus-within .ds-act.ds-reveal{opacity:.8;pointer-events:auto;}
.ds-note.ds-empty:not(:hover) .ds-act.ds-reveal{opacity:0;pointer-events:none;}
.ds-note .ds-act.ds-reveal:focus-visible{opacity:.9;pointer-events:auto;}
.ds-act.ds-pin{opacity:0;pointer-events:none;}
.ds-note:hover .ds-act.ds-pin{opacity:.7;pointer-events:auto;}
.ds-note .ds-act.ds-pin:focus-visible{opacity:1;pointer-events:auto;}
.ds-act.ds-pin:hover{opacity:1;}
.ds-act.ds-pin.ds-pin-on{background:#E5484D;color:#fff;opacity:1;pointer-events:auto;box-shadow:0 1px 3px rgba(80,10,15,.28),inset 0 1px 0 rgba(255,255,255,.22);}
.ds-act.ds-pin.ds-pin-on:hover{background:#D63C42;}

/* ---------- content body ---------- */
.ds-body{flex:0 0 auto;min-height:27px;min-width:0;}
.ds-sheet.ds-fixed .ds-body{flex:1 1 auto;min-height:27px;overflow-y:auto;overflow-x:hidden;padding-right:2px;scrollbar-width:thin;scrollbar-color:var(--ds-soft-ring) transparent;}
.ds-text{display:block;width:100%;margin:8px 0 0;padding:0;border:0;outline:none;background:transparent;font-family:inherit;font-size:15px;line-height:27px;font-weight:400;letter-spacing:.05px;color:var(--ds-ink);min-height:27px;tab-size:2;}
.ds-rich-view{white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word;cursor:text;user-select:text;}
.ds-editor{white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word;caret-color:var(--ds-ink);cursor:text;user-select:text;outline:none;}
.ds-editor:empty::before{content:attr(data-placeholder);color:var(--ds-ink);opacity:.82;pointer-events:none;}
.ds-editor:focus,.ds-editor:focus-visible{outline:none;}
.ds-media{margin-top:9px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;max-width:100%;}
.ds-media + .ds-text{margin-top:10px;}
.ds-thumb{appearance:none;-webkit-appearance:none;display:block;max-width:100%;margin:0;padding:0;border:0;border-radius:6px;overflow:hidden;background:transparent;cursor:zoom-in;line-height:0;
  box-shadow:0 0 0 1px rgba(20,15,10,.17),0 2px 5px rgba(60,25,35,.16);}
.ds-thumb img{display:block;width:auto;height:auto;max-width:100%;max-height:320px;border-radius:6px;}
.ds-thumb:hover{filter:brightness(1.025);}
.ds-thumb:focus-visible{outline:2px solid var(--ds-ink);outline-offset:2px;}
.ds-missing{display:flex;align-items:center;gap:6px;padding:9px 11px;border-radius:6px;font-size:12px;line-height:18px;color:var(--ds-ink);background:color-mix(in srgb,var(--ds-ink) 9%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ds-ink) 16%,transparent);}

/* ---------- footer: theme dots, bold/highlight, autosave ---------- */
.ds-sheet.ds-empty{min-height:128px;padding:16px 20px 12px;}
.ds-sheet.ds-empty .ds-body{flex:1 1 auto;display:flex;flex-direction:column;}
.ds-foot{flex:none;margin-top:8px;min-height:24px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-right:22px;color:var(--ds-ink);}
.ds-swatches{display:flex;align-items:center;gap:0;height:24px;padding-left:0;margin-left:-6px;flex:none;}
.ds-sw{appearance:none;-webkit-appearance:none;position:relative;margin:0;border:0;padding:0;width:24px;height:24px;border-radius:50%;cursor:pointer;flex:none;display:inline-flex;align-items:center;justify-content:center;background:transparent;}
.ds-sw::before{content:"";display:block;width:12px;height:12px;border-radius:50%;background:var(--dot,#FFE066);transition:transform .12s ease;
  box-shadow:0 0 0 1px var(--ds-soft-ring),inset 0 0 0 .5px rgba(0,0,0,.12),inset 0 1px 0 rgba(255,255,255,.35),0 1px 1px rgba(60,40,0,.14);}
.ds-sw:hover::before{transform:scale(1.2);}
.ds-sw:focus-visible{outline:none;}
.ds-sw:focus-visible::before{outline:1.5px solid var(--ds-ink);outline-offset:2px;}
.ds-sw.ds-sel::before{outline:1.5px solid var(--ds-ink);outline-offset:1.8px;}
.ds-foot-tools{margin-left:auto;display:flex;align-items:center;gap:8px;flex:none;}
.ds-format{display:flex;align-items:center;gap:2px;}
.ds-fmt{appearance:none;-webkit-appearance:none;margin:0;border:0;padding:0;width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex:none;background:transparent;color:var(--ds-ink);cursor:pointer;transition:background .12s ease,opacity .14s ease;}
.ds-fmt:hover{background:color-mix(in srgb,var(--ds-ink) 14%,transparent);}
.ds-fmt:focus-visible{outline:1.5px solid var(--ds-ink);outline-offset:1px;}
.ds-fmt:disabled{opacity:.32;cursor:default;}
.ds-fmt:disabled:hover{background:transparent;}
.ds-fmt-b{font-family:Georgia,"Times New Roman",serif;font-size:16px;line-height:1;font-weight:800;}
.ds-fmt-b.ds-on{background:color-mix(in srgb,var(--ds-ink) 16%,transparent);}
.ds-fmt-h svg{display:block;}
.ds-fmt-h.ds-on{background:#FFD84D;color:#241B08;}
.ds-saved{appearance:none;-webkit-appearance:none;margin:0;border:0;padding:0;background:transparent;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;flex:none;
  font-family:inherit;font-size:10.5px;line-height:16px;letter-spacing:.3px;font-weight:500;color:var(--ds-ink);opacity:.82;cursor:default;}
.ds-saved svg{display:block;flex:none;}
.ds-saved.ds-save-error{opacity:.92;cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px;}
.ds-saved:focus-visible{outline:1.5px solid var(--ds-ink);outline-offset:2px;border-radius:3px;}
.ds-spin{width:9px;height:9px;border-radius:50%;border:1.4px solid color-mix(in srgb,var(--ds-ink) 25%,transparent);border-top-color:var(--ds-ink);animation:ds-spin .7s linear infinite;flex:none;}
@keyframes ds-spin{to{transform:rotate(360deg);}}

/* ---------- resize handle ---------- */
.ds-resize{position:absolute;right:6px;bottom:6px;width:24px;height:24px;border-radius:7px;display:flex;align-items:center;justify-content:center;color:var(--ds-ink);opacity:.5;cursor:ns-resize;touch-action:none;z-index:4;transition:opacity .12s ease,background .12s ease;}
.ds-resize:hover{opacity:.9;background:color-mix(in srgb,var(--ds-ink) 12%,transparent);}
.ds-resize:focus-visible{outline:1.5px solid var(--ds-ink);outline-offset:1px;opacity:.9;}
.ds-resize svg{display:block;pointer-events:none;}
.ds-note.ds-resizing .ds-resize{opacity:1;background:color-mix(in srgb,var(--ds-ink) 17%,transparent);}
.ds-resize-pill{position:absolute;right:9px;bottom:36px;z-index:7;height:22px;padding:0 8px;border-radius:11px;display:inline-flex;align-items:center;pointer-events:none;
  background:rgba(18,22,28,.88);color:#fff;font-size:11px;line-height:1;font-weight:600;letter-spacing:.25px;font-variant-numeric:tabular-nums;box-shadow:0 2px 6px rgba(0,0,0,.25);}
body.ds-resizing-cursor,body.ds-resizing-cursor *{cursor:ns-resize!important;user-select:none!important;-webkit-user-select:none!important;}

/* ---------- settings panel ---------- */
.ds-settings-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:14px 64px 30px 26px;scrollbar-width:thin;scrollbar-color:rgba(145,182,204,.28) transparent;}
.ds-settings-col{width:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:12px;}
.ds-settings-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 2px;min-height:34px;}
.ds-settings-heading{margin:0;font-size:19px;line-height:26px;font-weight:600;letter-spacing:.3px;color:var(--dsw-alias-label-primary,#EEF6FA);}
.ds-save{appearance:none;-webkit-appearance:none;margin:0;border:0;height:32px;padding:0 14px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:none;
  color:#fff;background:linear-gradient(180deg,#37AD78 0%,#2E9E6B 100%);font-family:inherit;font-size:13px;line-height:1;font-weight:650;letter-spacing:.2px;cursor:pointer;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 3px rgba(16,84,54,.25);transition:filter .12s ease,transform .12s ease,opacity .12s ease;}
.ds-save:hover{filter:brightness(1.045);}
.ds-save:active{transform:translateY(1px);}
.ds-save:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#EEF6FA);outline-offset:2px;}
.ds-save:disabled{opacity:.66;cursor:default;filter:none;transform:none;}
.ds-save.ds-dirty::after{content:'';width:6px;height:6px;border-radius:50%;background:#FFF2A6;box-shadow:0 0 0 1px rgba(70,50,0,.12);}
.ds-save svg{display:block;flex:none;}
.ds-set-card{display:flex;flex-direction:column;gap:11px;padding:14px 16px 15px;border-radius:14px;
  background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 4.5%,transparent);
  box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 10%,transparent);}
.ds-set-caption{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:13.5px;line-height:20px;font-weight:600;letter-spacing:.25px;color:var(--dsw-alias-label-primary,#EEF6FA);}
.ds-set-caption>span:first-child{flex:none;white-space:nowrap;}
.ds-set-hint{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:11px;line-height:17px;font-weight:400;letter-spacing:.15px;color:var(--dsw-alias-label-tertiary,#7F9BAC);white-space:nowrap;}
.ds-theme-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;}
.ds-theme-card{appearance:none;-webkit-appearance:none;position:relative;margin:0;border:0;min-height:54px;padding:9px 12px 10px;border-radius:11px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:8px;text-align:left;cursor:pointer;
  color:var(--dsw-alias-label-primary,#EEF6FA);
  background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 3.5%,transparent);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 11%,transparent);
  transition:background .14s ease,box-shadow .14s ease,transform .1s ease;}
.ds-theme-card:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 8%,transparent);}
.ds-theme-card:active{transform:scale(.985);}
.ds-theme-card:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#EEF6FA);outline-offset:2px;}
.ds-theme-card.ds-sel{background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 7%,transparent);box-shadow:inset 0 0 0 1.6px var(--dsw-alias-label-primary,#EEF6FA);}
.ds-theme-name{font-size:13.5px;line-height:19px;font-weight:550;letter-spacing:.25px;padding-right:18px;}
.ds-theme-dots{display:flex;align-items:center;gap:4px;height:12px;}
.ds-theme-dot{display:block;width:12px;height:12px;border-radius:50%;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.15),0 0 0 .5px rgba(127,127,127,.22);}
.ds-theme-check{position:absolute;top:9px;right:10px;width:17px;height:17px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--dsw-alias-label-primary,#EEF6FA);color:var(--dsw-alias-bg-base,#10202C);}
.ds-theme-check svg{display:block;}
.ds-set-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 16px;border-radius:14px;
  background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 4.5%,transparent);
  box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 10%,transparent);}
.ds-set-row-text{display:flex;flex-direction:column;gap:2px;min-width:0;}
.ds-set-label{font-size:13.5px;line-height:20px;font-weight:600;letter-spacing:.25px;color:var(--dsw-alias-label-primary,#EEF6FA);}
.ds-set-sub{font-size:11px;line-height:17px;color:var(--dsw-alias-label-tertiary,#7F9BAC);letter-spacing:.15px;}
.ds-switch{appearance:none;-webkit-appearance:none;position:relative;margin:0;padding:0;border:0;width:42px;height:25px;border-radius:13px;flex:none;cursor:pointer;background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 19%,transparent);transition:background .16s ease;}
.ds-switch.ds-on{background:#2E9E6B;}
.ds-switch:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#EEF6FA);outline-offset:2px;}
.ds-switch-knob{position:absolute;top:3px;left:3px;width:19px;height:19px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.28);transition:transform .16s cubic-bezier(.2,.8,.2,1);}
.ds-switch.ds-on .ds-switch-knob{transform:translateX(17px);}
.ds-set-language{gap:12px;}
.ds-lang-switch{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:11px;flex:none;
  background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 6%,transparent);
  box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 10%,transparent);}
.ds-lang-btn{appearance:none;-webkit-appearance:none;margin:0;border:0;height:28px;min-width:58px;padding:0 11px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;
  background:transparent;color:var(--dsw-alias-label-secondary,#86A2B4);font-family:inherit;font-size:12px;line-height:1;font-weight:600;letter-spacing:.2px;cursor:pointer;
  transition:background .14s ease,color .14s ease,box-shadow .14s ease,transform .12s ease;}
.ds-lang-btn:hover{color:var(--dsw-alias-label-primary,#EEF6FA);}
.ds-lang-btn:active{transform:scale(.985);}
.ds-lang-btn:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#EEF6FA);outline-offset:1px;}
.ds-lang-btn.ds-sel{background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 11%,transparent);color:var(--dsw-alias-label-primary,#EEF6FA);
  box-shadow:inset 0 0 0 .75px color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 14%,transparent),0 1px 2px rgba(0,0,0,.08);}
.ds-set-coming{gap:4px;}
.ds-coming-list{display:flex;flex-direction:column;}
.ds-coming-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:36px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary,#86A2B4);border-top:.5px solid color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 8%,transparent);cursor:default;}
.ds-coming-row:first-child{border-top:0;}
.ds-coming-badge{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:10px;font-size:10.5px;line-height:1;font-weight:500;letter-spacing:.3px;color:var(--dsw-alias-label-tertiary,#7F9BAC);background:color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 7%,transparent);}
.ds-root[data-theme-sm] .ds-theme-card{min-height:52px;}

/* ---------- empty / loading / error states ---------- */
.ds-state{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px 28px 84px;text-align:center;color:var(--dsw-alias-label-secondary,#8FAABC);font-size:13px;line-height:20px;letter-spacing:.2px;}
.ds-state .ds-spin-lg{width:18px;height:18px;border-radius:50%;border:2px solid color-mix(in srgb,var(--dsw-alias-label-primary,#EEF6FA) 22%,transparent);border-top-color:var(--dsw-alias-label-primary,#EEF6FA);animation:ds-spin .8s linear infinite;margin-bottom:3px;}
.ds-state-title{font-size:16px;line-height:24px;font-weight:600;letter-spacing:.2px;color:var(--dsw-alias-label-primary,#EEF6FA);}
.ds-state-hint{max-width:300px;font-size:12px;line-height:19px;color:var(--dsw-alias-label-tertiary,#7F9BAC);}
.ds-state-detail{max-width:320px;font-size:11px;line-height:17px;opacity:.72;word-break:break-word;}
.ds-empty-state{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 24px 86px;text-align:center;}
.ds-empty-art{position:relative;width:132px;height:100px;transform:rotate(-3.2deg);margin-bottom:26px;filter:var(--ds-shadow-active);}
.ds-root[data-shadows="off"] .ds-empty-art{filter:none;}
.ds-empty-paper{position:absolute;inset:0;border-radius:6px;background:var(--ds-theme-first,#FFE066);box-shadow:inset 0 0 0 .6px rgba(40,30,10,.14),inset 0 1px 0 rgba(255,255,255,.32);}
.ds-empty-title{margin-bottom:16px;font-size:16px;line-height:24px;font-weight:500;letter-spacing:.3px;color:var(--dsw-alias-label-primary,#EEF6FA);}

/* ---------- toast ---------- */
.ds-toast{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);z-index:40;display:flex;align-items:center;gap:12px;max-width:calc(100% - 44px);padding:9px 14px;border-radius:10px;
  background:rgba(11,24,34,.95);color:#EAF3F8;font-size:12.5px;line-height:18px;letter-spacing:.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  box-shadow:0 8px 24px rgba(0,0,0,.42),inset 0 0 0 .5px rgba(255,255,255,.11);animation:ds-toast-in .18s ease;}
.ds-toast span{overflow:hidden;text-overflow:ellipsis;}
.ds-toast button{appearance:none;-webkit-appearance:none;flex:none;margin:0;border:0;padding:3px 9px;border-radius:6px;background:rgba(255,228,92,.16);color:#FFE97A;font-family:inherit;font-size:12.5px;font-weight:600;letter-spacing:.2px;cursor:pointer;}
.ds-toast button:hover{background:rgba(255,228,92,.25);}
.ds-toast button:focus-visible{outline:1.5px solid #FFE97A;outline-offset:1px;}
@keyframes ds-toast-in{from{opacity:0;transform:translate(-50%,6px);}to{opacity:1;transform:translate(-50%,0);}}

/* ---------- image lightbox ---------- */
.ds-lightbox{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:56px;background:rgba(2,9,16,.82);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);animation:ds-fade .16s ease;}
.ds-lightbox-img{display:block;width:auto;height:auto;max-width:min(92vw,1700px);max-height:86vh;border-radius:10px;background:#0a1822;box-shadow:0 24px 60px rgba(0,0,0,.55),0 0 0 .5px rgba(255,255,255,.16);}
.ds-lightbox-close{appearance:none;-webkit-appearance:none;position:absolute;top:18px;right:20px;width:36px;height:36px;margin:0;padding:0;border:0;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#EAF3F8;background:rgba(255,255,255,.10);cursor:pointer;transition:background .12s ease;}
.ds-lightbox-close:hover{background:rgba(255,255,255,.19);}
.ds-lightbox-close:focus-visible{outline:2px solid #EAF3F8;outline-offset:2px;}
@keyframes ds-fade{from{opacity:0;}to{opacity:1;}}

@container (max-width: 372px){
  .ds-header{padding-left:18px;padding-right:56px;}
  .ds-scroll,.ds-settings-scroll{padding-left:18px;padding-right:56px;}
  .ds-title{font-size:20px;}
  .ds-count{margin-left:7px;padding:0 6px;}
  .ds-new{padding:0 11px 0 9px;gap:4px;}
  .ds-sheet{padding-left:16px;padding-right:16px;}
  .ds-foot{gap:4px;padding-right:20px;}
  .ds-swatches{margin-left:-5px;}
  .ds-sw{width:22px;height:22px;}
  .ds-saved{letter-spacing:.1px;}
  .ds-set-card,.ds-set-row{padding-left:13px;padding-right:13px;}
  .ds-theme-card{padding-left:10px;padding-right:8px;}
}
@media (prefers-reduced-motion: reduce){
  .ds-note,.ds-new,.ds-gear,.ds-act,.ds-act.ds-reveal,.ds-sw::before,.ds-fmt,.ds-saved,.ds-switch,.ds-switch-knob,.ds-theme-card,.ds-toast,.ds-lightbox{transition:none!important;animation:none!important;}
  .ds-spin,.ds-spin-lg{animation-duration:2s!important;}
}
`

    // ------------------------------------------------------------------ icons
    function PlusGlyph({ width = 14, height = 14, strokeWidth = 2 }) {
      return h('svg', { viewBox: '0 0 16 16', width, height, fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M8 2.7v10.6M2.7 8h10.6', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round' }))
    }
    function CloseGlyph({ size = 11, strokeWidth = 1.35 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M2.4 2.4 9.6 9.6M9.6 2.4 2.4 9.6', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round' }))
    }
    function CopyGlyph() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('rect', { x: 5.2, y: 5.2, width: 8.2, height: 8.2, rx: 1.7, stroke: 'currentColor', strokeWidth: 1.45 }),
        h('path', { d: 'M10.7 3.5V3.3A1.5 1.5 0 0 0 9.2 1.8H3.9a1.5 1.5 0 0 0-1.5 1.5v5.3a1.5 1.5 0 0 0 1.5 1.5h.2', stroke: 'currentColor', strokeWidth: 1.45, strokeLinecap: 'round' }))
    }
    function TrashGlyph() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M2.9 4.4h10.2M6.2 4.4V3.2c0-.5.4-.9.9-.9h1.8c.5 0 .9.4.9.9v1.2M4.3 4.4l.55 7.9c0 .85.7 1.5 1.55 1.5h3.2c.85 0 1.55-.65 1.55-1.5l.55-7.9M6.6 7v4.3M9.4 7v4.3', stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }
    function CheckGlyph({ width = 11, height = 11, strokeWidth = 1.55 }) {
      return h('svg', { width, height, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M2.2 6.4 4.8 8.9 9.8 3.4', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }
    function WarnGlyph() {
      return h('svg', { width: 11, height: 11, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('circle', { cx: 6, cy: 6, r: 4.6, stroke: 'currentColor', strokeWidth: 1.35 }),
        h('path', { d: 'M6 3.6v3.1', stroke: 'currentColor', strokeWidth: 1.45, strokeLinecap: 'round' }),
        h('circle', { cx: 6, cy: 8.55, r: .72, fill: 'currentColor' }))
    }
    function PinGlyph({ size = 15, filled = true }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24',
        fill: filled ? 'currentColor' : 'none',
        stroke: filled ? 'none' : 'currentColor',
        strokeWidth: filled ? undefined : 1.7,
        strokeLinejoin: filled ? undefined : 'round',
        strokeLinecap: filled ? undefined : 'round',
        'aria-hidden': 'true', focusable: 'false',
      },
        h('path', { d: 'M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z' }))
    }
    function GearGlyph({ size = 18 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.65, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' }),
        h('circle', { cx: 12, cy: 12, r: 3.1 }))
    }
    function MarkerGlyph() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M14.6 4.4 19.6 9.4 11.2 17.8H6.2v-5L14.6 4.4Z' }),
        h('path', { d: 'M4 21h16' }))
    }
    function GripGlyph() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M12 4 4 12M12 7.4 7.4 12M12 .6 .6 12', stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round' }))
    }
    /** The small paper mark used by the left launcher, tab chip and Start-page card. */
    function StickyMark({ size = 16 }) {
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', 'aria-hidden': 'true', focusable: 'false', style: { display: 'block', flex: 'none' } },
        h('path', { d: 'M5.1 4.1h13.8a1.5 1.5 0 0 1 1.5 1.5v8.7l-4.9 4.9H5.1a1.5 1.5 0 0 1-1.5-1.5V5.6a1.5 1.5 0 0 1 1.5-1.5Z', fill: '#FFE45F' }),
        h('path', { d: 'M20.3 14.2h-3.5a1.3 1.3 0 0 0-1.3 1.3v3.6', stroke: '#2E2607', strokeWidth: 1.45, strokeLinejoin: 'round', strokeLinecap: 'round' }),
        h('path', { d: 'M7.4 8.3h8.8', stroke: '#5A4708', strokeWidth: 1.25, strokeLinecap: 'round', opacity: '.55' }))
    }
    function DeepStickyGuideIcon(props = {}) {
      const size = Number(props.size) || 26
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, h(StickyMark, { size }))
    }
    function DeepStickyTabTitle() {
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px', paddingRight: '32px', whiteSpace: 'nowrap', minWidth: 0 } },
        h(StickyMark, { size: 16 }),
        h('span', { style: { fontWeight: 500, letterSpacing: '.1px' } }, 'DeepSticky'))
    }

    let toggleFromNav = () => {}

    /**
     * Fixed left-toolbar row. The Host renders panellist glyphs inside its own
     * navigation button, which normally selects a main-column panel. DeepSticky
     * has no main panel: capture the click on our own row and toggle the right
     * sidebar instead, so the conversation in the centre never changes.
     */
    function DeepStickyNavIcon(props = {}) {
      const ref = useRef(null)
      useEffect(() => {
        const glyph = ref.current
        const button = glyph && glyph.closest('button')
        if (!button) return undefined
        const onClick = (event) => {
          event.preventDefault()
          event.stopImmediatePropagation()
          toggleFromNav()
        }
        button.addEventListener('click', onClick, true)
        return () => button.removeEventListener('click', onClick, true)
      }, [])
      return h('span', { ref, 'data-deepsticky-nav': 'true', style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' } }, h(StickyMark, { size: Number(props.size) || 16 }))
    }

    // ------------------------------------------------------------- utilities
    function translate(tr, key, params) {
      let text = tr(key)
      if (params) for (const name of Object.keys(params)) text = text.split('{' + name + '}').join(String(params[name]))
      return text
    }
    let boundTranslate = (key) => ZH[key] || EN[key] || key
    const tr = (key, params) => translate(boundTranslate, key, params)

    async function api(path, body) {
      let response
      try {
        response = await fetch(API + '/' + path, {
          method: 'POST', credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body || {}),
        })
      } catch (error) {
        throw new Error('Host unreachable')
      }
      let data = null
      try { data = await response.json() } catch {}
      if (!response.ok || !data || data.ok !== true) {
        const error = new Error((data && data.error) || ('HTTP ' + response.status))
        error.code = data && data.code
        error.status = response.status
        throw error
      }
      return data
    }

    function pad2(n) { return n < 10 ? '0' + n : String(n) }
    function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate() }
    function formatWhen(ms, now, t) {
      const stamp = Number(ms) || now
      if (now - stamp < 60_000) return t('justNow')
      const d = new Date(stamp)
      const n = new Date(now)
      const hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes())
      if (sameDay(d, n)) return t('today') + ' ' + hm
      const y = new Date(n.getTime()); y.setDate(y.getDate() - 1)
      if (sameDay(d, y)) return t('yesterday') + ' ' + hm
      const locale = t('intlLocale') || 'zh-CN'
      const month = new Intl.DateTimeFormat(locale, { month: 'short' }).format(d)
      const yearKey = d.getFullYear() === n.getFullYear() ? 'monthDay' : 'dateWithYear'
      return t(yearKey, { month, day: d.getDate(), year: d.getFullYear() }) + ' ' + hm
    }

    function themeFor(id) {
      return THEMES.find((theme) => theme.id === id) || THEMES[0]
    }

    /** Keep in lockstep with Host inkForHex(): perceived dark papers carry white text. */
    function inkFor(hex) {
      const value = String(hex || '').replace('#', '')
      if (!/^[0-9a-fA-F]{6}$/.test(value)) return { mode: 'dark-ink', color: '#1F1B16' }
      const channels = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
      const linear = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
      return luminance < 0.28 ? { mode: 'light-ink', color: '#FFFFFF' } : { mode: 'dark-ink', color: '#1F1B16' }
    }

    /** Pinned first in the order they were pinned; the rest newest-created first. */
    function sortNotes(notes) {
      return notes.slice().sort((a, b) => {
        const ap = a.pinnedAt > 0
        const bp = b.pinnedAt > 0
        if (ap && bp) return a.pinnedAt - b.pinnedAt || (b.createdAt || 0) - (a.createdAt || 0)
        if (ap !== bp) return ap ? -1 : 1
        return (b.createdAt || 0) - (a.createdAt || 0) || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0)
      })
    }

    // ------------------------------------------------------- rich text helpers
    function escapeRich(value) {
      return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    }
    function plainToRichHtml(value) {
      const text = String(value || '')
      if (!text) return ''
      return escapeRich(text).replace(/\n/g, '<br>')
    }

    /**
     * Serialise the live contentEditable into the only dialect the Host allows:
     * text, <b>, <mark>, <br>. Also returns the plain text for search/copy.
     */
    function serializeRichEditor(root) {
      let html = ''
      let text = ''
      function walk(node, inBold, inMark) {
        if (node.nodeType === 3) {
          const value = (node.nodeValue || '').replace(/\u200b/g, '')
          if (!value) return
          const parts = value.split('\n')
          for (let i = 0; i < parts.length; i++) {
            if (parts[i]) { html += escapeRich(parts[i]); text += parts[i] }
            if (i < parts.length - 1) { html += '<br>'; text += '\n' }
          }
          return
        }
        if (node.nodeType !== 1) return
        const tag = node.tagName
        if (tag === 'BR') { html += '<br>'; text += '\n'; return }
        if (tag === 'DIV' || tag === 'P') {
          if (html !== '' && !html.endsWith('<br>')) { html += '<br>'; text += '\n' }
          for (const child of Array.from(node.childNodes)) walk(child, inBold, inMark)
          return
        }
        if (tag === 'B' || tag === 'STRONG') {
          if (inBold) { for (const child of Array.from(node.childNodes)) walk(child, true, inMark); return }
          const start = html.length
          html += '<b>'
          for (const child of Array.from(node.childNodes)) walk(child, true, inMark)
          if (html.length === start + 3) html = html.slice(0, start); else html += '</b>'
          return
        }
        if (tag === 'MARK') {
          if (inMark) { for (const child of Array.from(node.childNodes)) walk(child, inBold, true); return }
          const start = html.length
          html += '<mark>'
          for (const child of Array.from(node.childNodes)) walk(child, inBold, true)
          if (html.length === start + 6) html = html.slice(0, start); else html += '</mark>'
          return
        }
        for (const child of Array.from(node.childNodes)) walk(child, inBold, inMark)
      }
      for (const child of Array.from(root.childNodes)) walk(child, false, false)
      return { html, text }
    }

    function unwrapTags(root, tag) {
      let found = root.querySelector(tag)
      while (found) {
        const parent = found.parentNode
        if (!parent) break
        while (found.firstChild) parent.insertBefore(found.firstChild, found)
        parent.removeChild(found)
        found = root.querySelector(tag)
      }
    }

    /** True when every non-whitespace character selected by the live range sits inside `tag`. */
    function rangeFullyWrapped(range, tag, editor) {
      let root = range.commonAncestorContainer
      if (root.nodeType === 3) root = root.parentNode
      if (!root) return false
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node
      let sawText = false
      while ((node = walker.nextNode())) {
        let value = node.nodeValue || ''
        if (!value || !range.intersectsNode(node)) continue
        const start = node === range.startContainer ? range.startOffset : 0
        const end = node === range.endContainer ? range.endOffset : value.length
        if (end <= start) continue
        if (!value.slice(start, end).trim()) continue
        sawText = true
        const parent = node.parentElement
        const wrapper = parent ? parent.closest(tag) : null
        if (!wrapper || !editor.contains(wrapper)) return false
      }
      return sawText
    }

    /** The tag wrappers that own at least one non-whitespace selected character. */
    function selectedWrappers(range, tag, editor) {
      const wrappers = []
      let root = range.commonAncestorContainer
      if (root.nodeType === 3) root = root.parentNode
      if (!root) return wrappers
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node
      while ((node = walker.nextNode())) {
        let value = node.nodeValue || ''
        if (!value || !range.intersectsNode(node)) continue
        const start = node === range.startContainer ? range.startOffset : 0
        const end = node === range.endContainer ? range.endOffset : value.length
        if (end <= start || !value.slice(start, end).trim()) continue
        const wrapper = node.parentElement ? node.parentElement.closest(tag) : null
        if (wrapper && editor.contains(wrapper) && !wrappers.includes(wrapper)) wrappers.push(wrapper)
      }
      return wrappers
    }

    function placeCaretAtEnd(editor) {
      try {
        const range = document.createRange()
        range.selectNodeContents(editor)
        range.collapse(false)
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
      } catch {}
    }

    /** Insert literal text (newlines become <br>) at the editor's caret/selection. */
    function insertPlainText(editor, raw) {
      const text = String(raw || '').replace(/\r\n?/g, '\n')
      editor.focus({ preventScroll: true })
      const selection = window.getSelection()
      let range
      if (selection.rangeCount > 0) {
        const candidate = selection.getRangeAt(0)
        if (editor.contains(candidate.commonAncestorContainer) || candidate.commonAncestorContainer === editor) range = candidate
      }
      if (!range) { range = document.createRange(); range.selectNodeContents(editor); range.collapse(false) }
      range.deleteContents()
      const fragment = document.createDocumentFragment()
      const lines = text.split('\n')
      let last = null
      for (let i = 0; i < lines.length; i++) {
        if (lines[i]) { last = document.createTextNode(lines[i]); fragment.appendChild(last) }
        if (i < lines.length - 1) { last = document.createElement('br'); fragment.appendChild(last) }
      }
      if (!last) return
      range.insertNode(fragment)
      try {
        const after = document.createRange()
        after.setStartAfter(last)
        after.collapse(true)
        selection.removeAllRanges()
        selection.addRange(after)
      } catch {}
    }

    function blobToBase64(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          const value = String(reader.result || '')
          const comma = value.indexOf(',')
          resolve(comma >= 0 ? value.slice(comma + 1) : '')
        }
        reader.onerror = () => reject(new Error('read failed'))
        reader.readAsDataURL(blob)
      })
    }

    /** Downscale huge screenshots and normalise clipboard bitmaps to WebP before upload. */
    async function prepareImage(file) {
      if (!(file instanceof Blob)) throw new Error('not an image')
      if (file.size > 40 * 1024 * 1024) throw new Error('image is larger than 40 MB')
      const bitmap = await createImageBitmap(file)
      try {
        const maxDim = 2560
        const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
        const width = Math.max(1, Math.round(bitmap.width * scale))
        const height = Math.max(1, Math.round(bitmap.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width; canvas.height = height
        const context = canvas.getContext('2d')
        if (!context) throw new Error('canvas unavailable')
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.drawImage(bitmap, 0, 0, width, height)
        const dataUrl = canvas.toDataURL('image/webp', 0.92)
        if (!dataUrl.startsWith('data:image/webp')) throw new Error('WebP encoding unavailable')
        return { mime: 'image/webp', width, height, name: (file.name || 'screenshot').slice(0, 120), dataBase64: dataUrl.slice(dataUrl.indexOf(',') + 1) }
      } finally {
        try { bitmap.close && bitmap.close() } catch {}
      }
    }

    async function copyPlainText(text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try { await navigator.clipboard.writeText(text); return } catch {}
      }
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'; area.style.left = '-9999px'; area.style.top = '0'
      document.body.appendChild(area)
      try {
        area.select()
        const ok = document.execCommand('copy')
        if (!ok) throw new Error('copy was not accepted')
      } finally { area.remove() }
    }

    function dataUrlToPngBlob(dataUrl) {
      return new Promise((resolve, reject) => {
        const image = new Image()
        image.onload = () => {
          try {
            const canvas = document.createElement('canvas')
            canvas.width = image.naturalWidth; canvas.height = image.naturalHeight
            const context = canvas.getContext('2d')
            context.drawImage(image, 0, 0)
            canvas.toBlob((blob) => { if (blob) resolve(blob); else reject(new Error('PNG encode failed')) }, 'image/png')
          } catch (error) { reject(error) }
        }
        image.onerror = () => reject(new Error('image decode failed'))
        image.src = dataUrl
      })
    }

    /** A copied image may carry an incidental URL/path as text/plain; only keep real captions. */
    function clipboardTextIsCaption(text) {
      const value = String(text || '').trim()
      if (!value) return false
      if (/^(?:data:image\/|blob:|file:\/\/)/i.test(value)) return false
      if (/^https?:\/\/\S+$/i.test(value)) return false
      if (/^[A-Za-z]:\\[^\r\n]+\.(?:png|jpe?g|webp|gif)$/i.test(value)) return false
      return true
    }

    // --------------------------------------------------------- settings view
    function SettingsPanel({ t, settings, dirty, saving, onTheme, onShadows, onLanguage, onSave }) {
      return h('div', { className: 'ds-settings-col' },
        h('div', { className: 'ds-settings-head' },
          h('h2', { className: 'ds-settings-heading' }, t('settingsTitle')),
          h('button', {
            type: 'button', className: 'ds-save' + (dirty ? ' ds-dirty' : ''), disabled: saving,
            title: t('saveSettings'), 'aria-label': t('saveSettings'), onClick: onSave,
          }, h(CheckGlyph, { width: 12, height: 12, strokeWidth: 1.9 }), h('span', null, t(saving ? 'saving' : 'saveSettings')))),
        h('section', { className: 'ds-set-card', 'aria-label': t('themeSection') },
          h('div', { className: 'ds-set-caption' }, h('span', null, t('themeSection')), h('span', { className: 'ds-set-hint' }, t('themeHint'))),
          h('div', { className: 'ds-theme-grid', role: 'radiogroup', 'aria-label': t('themeSection') },
            THEMES.map((theme) => {
              const selected = settings.themeId === theme.id
              return h('button', {
                key: theme.id, type: 'button', role: 'radio', 'aria-checked': selected,
                'data-theme-option': theme.id,
                className: 'ds-theme-card' + (selected ? ' ds-sel' : ''),
                onClick: () => onTheme(theme.id),
              },
                h('span', { className: 'ds-theme-name' }, t('theme_' + theme.id)),
                h('span', { className: 'ds-theme-dots', 'aria-hidden': 'true' }, theme.colors.map((color) => h('span', { key: color, className: 'ds-theme-dot', style: { background: color } }))),
                selected && h('span', { className: 'ds-theme-check', 'aria-hidden': 'true' }, h(CheckGlyph, { width: 10, height: 10, strokeWidth: 1.9 })))
            }))),
        h('section', { className: 'ds-set-row', 'aria-label': t('shadowsLabel') },
          h('div', { className: 'ds-set-row-text' },
            h('span', { className: 'ds-set-label' }, t('shadowsLabel')),
            h('span', { className: 'ds-set-sub' }, t('shadowsHint'))),
          h('button', {
            type: 'button', role: 'switch', 'aria-checked': settings.shadows, 'aria-label': t('shadowsLabel'),
            className: 'ds-switch' + (settings.shadows ? ' ds-on' : ''),
            onClick: () => onShadows(!settings.shadows),
          }, h('span', { className: 'ds-switch-knob' }))),
        h('section', { className: 'ds-set-row ds-set-language', 'aria-label': t('languageLabel') },
          h('div', { className: 'ds-set-row-text' },
            h('span', { className: 'ds-set-label' }, t('languageLabel')),
            h('span', { className: 'ds-set-sub' }, t('languageHint'))),
          h('div', { className: 'ds-lang-switch', role: 'radiogroup', 'aria-label': t('languageLabel') },
            [['zh', 'languageZh'], ['en', 'languageEn']].map(([id, key]) => {
              const selected = (settings.language === 'en' ? 'en' : 'zh') === id
              return h('button', {
                key: id, type: 'button', role: 'radio', 'aria-checked': selected, 'data-language-option': id,
                lang: id === 'zh' ? 'zh-CN' : 'en', className: 'ds-lang-btn' + (selected ? ' ds-sel' : ''),
                onClick: () => onLanguage(id),
              }, t(key))
            }))),
        h('section', { className: 'ds-set-card ds-set-coming', 'aria-label': t('comingSection') },
          h('div', { className: 'ds-set-caption' }, h('span', null, t('comingSection'))),
          h('div', { className: 'ds-coming-list', role: 'list' },
            [['comingPaper', 'paper'], ['comingSticker', 'sticker'], ['comingBackground', 'background']].map(([key, id]) => h('div', { key: id, className: 'ds-coming-row', role: 'listitem', 'aria-disabled': 'true', 'data-placeholder': id },
              h('span', { className: 'ds-coming-name' }, t(key)),
              h('span', { className: 'ds-coming-badge' }, t('comingSoon')))))))
    }

    // ------------------------------------------------------------- note card
    function StickyNote(props) {
      const { note, index, active, focusToken, t, now, savingState, theme, minHeight, maxHeight, onActivate, onChangeRich, onChangeColor, onBlurNote, onDelete, onCopy, onTogglePin, onPasteFiles, onOpenImage, onResizeNote, onRetrySave } = props
      const noteRef = useRef(null)
      const sheetRef = useRef(null)
      const editorRef = useRef(null)
      const lastEmittedRef = useRef(null)
      const dragRef = useRef(null)
      const [resizing, setResizing] = useState(false)
      const [liveHeight, setLiveHeight] = useState(null)
      const [fmtState, setFmtState] = useState({ ready: false, bold: false, highlight: false })

      const tone = inkFor(note.color)
      const tilt = TILTS[index % TILTS.length]
      const empty = !note.text && note.images.length === 0
      const pinned = note.pinnedAt > 0
      const shownHeight = resizing && liveHeight !== null ? liveHeight : note.height
      const fixed = resizing || note.height !== null

      function emitEditor() {
        const editor = editorRef.current
        if (!editor) return
        let result = serializeRichEditor(editor)
        if (result.text === '' && editor.innerHTML !== '') {
          editor.innerHTML = ''
          result = { html: '', text: '' }
        }
        lastEmittedRef.current = result.html
        onChangeRich(note.id, result.text, result.html)
      }

      // Seed the uncontrolled editor whenever this note becomes the active editor.
      useEffect(() => {
        if (!active) return
        const editor = editorRef.current
        if (!editor) return
        const incoming = note.html || plainToRichHtml(note.text)
        if (lastEmittedRef.current === null || (incoming !== lastEmittedRef.current && document.activeElement !== editor)) {
          editor.innerHTML = incoming
          lastEmittedRef.current = incoming
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [active, note.id])

      // Focus on activation / newly pulled strip; put the caret at the end.
      useEffect(() => {
        if (!active) { lastEmittedRef.current = null; return }
        const editor = editorRef.current
        if (!editor) return
        if (document.activeElement !== editor) {
          try { editor.focus({ preventScroll: false }) } catch {}
          placeCaretAtEnd(editor)
        }
      }, [active, focusToken, note.id])

      // Toolbar readiness follows the current DOM selection.
      useEffect(() => {
        if (!active) { setFmtState({ ready: false, bold: false, highlight: false }); return undefined }
        const refresh = () => {
          const editor = editorRef.current
          const selection = window.getSelection()
          if (!editor || !selection || selection.rangeCount === 0 || selection.isCollapsed) {
            setFmtState((prev) => (prev.ready || prev.bold || prev.highlight ? { ready: false, bold: false, highlight: false } : prev))
            return
          }
          const range = selection.getRangeAt(0)
          if (!editor.contains(range.commonAncestorContainer) && range.commonAncestorContainer !== editor) return
          const bold = rangeFullyWrapped(range, 'b', editor)
          const highlight = rangeFullyWrapped(range, 'mark', editor)
          setFmtState({ ready: true, bold, highlight })
        }
        document.addEventListener('selectionchange', refresh)
        refresh()
        return () => document.removeEventListener('selectionchange', refresh)
      }, [active, note.id])

      // Never leave the global resize cursor or window pointer listeners behind.
      useEffect(() => () => {
        const drag = dragRef.current
        if (drag) {
          window.removeEventListener('pointermove', drag.move, true)
          window.removeEventListener('pointerup', drag.finish, true)
          window.removeEventListener('pointercancel', drag.finish, true)
          window.removeEventListener('blur', drag.blur, true)
        }
        dragRef.current = null
        document.body.classList.remove('ds-resizing-cursor')
      }, [])

      function toggleInline(tag) {
        const editor = editorRef.current
        if (!editor) return
        const selection = window.getSelection()
        if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return
        const range = selection.getRangeAt(0)
        if (!editor.contains(range.commonAncestorContainer) && range.commonAncestorContainer !== editor) return
        const remove = rangeFullyWrapped(range, tag, editor)
        if (remove) {
          // Toggling off lifts every wrapper run touched by the selection (the whole run, like a normal editor).
          for (const wrapper of selectedWrappers(range, tag, editor)) {
            const parent = wrapper.parentNode
            if (!parent) continue
            while (wrapper.firstChild) parent.insertBefore(wrapper.firstChild, wrapper)
            parent.removeChild(wrapper)
          }
          selection.removeAllRanges()
        } else {
          const extracted = range.extractContents()
          unwrapTags(extracted, tag)
          const wrapper = document.createElement(tag)
          wrapper.appendChild(extracted)
          range.insertNode(wrapper)
          const nextRange = document.createRange()
          nextRange.selectNodeContents(wrapper)
          selection.removeAllRanges()
          selection.addRange(nextRange)
        }
        emitEditor()
      }

      function onKeyDown(event) {
        if ((event.metaKey || event.ctrlKey) && !event.altKey && String(event.key).toLowerCase() === 'b') {
          event.preventDefault()
          toggleInline('b')
          return
        }
        if (event.key === 'Enter' && !event.shiftKey) {
          if (event.nativeEvent && event.nativeEvent.isComposing) return
          event.preventDefault()
          const editor = editorRef.current
          if (!editor) return
          if (!document.execCommand('insertLineBreak')) insertPlainText(editor, '\n')
          emitEditor()
        }
      }

      function onPaste(event) {
        const data = event.clipboardData
        if (!data) return
        const editor = editorRef.current
        if (!editor) return
        const files = []
        if (data.items) {
          for (let i = 0; i < data.items.length; i++) {
            const item = data.items[i]
            if (item.kind === 'file' && item.type && item.type.indexOf('image/') === 0) {
              const file = item.getAsFile()
              if (file) files.push(file)
            }
          }
        }
        if (files.length === 0 && data.files) {
          for (let i = 0; i < data.files.length; i++) {
            const file = data.files[i]
            if (file && file.type && file.type.indexOf('image/') === 0) files.push(file)
          }
        }
        const plainText = data.getData ? String(data.getData('text/plain') || '') : ''
        event.preventDefault()
        if (plainText && (files.length === 0 || clipboardTextIsCaption(plainText))) {
          insertPlainText(editor, plainText)
          emitEditor()
        }
        if (files.length > 0) onPasteFiles(note.id, files)
      }

      function activateFromSheet(event) {
        if (event.target && event.target.closest && event.target.closest('button,.ds-resize,.ds-resize-pill')) return
        if (!active) onActivate(note.id)
        else if (editorRef.current && document.activeElement !== editorRef.current) editorRef.current.focus()
      }

      // ----- pointer resize -----
      function startResize(event) {
        if (event.button !== undefined && event.button !== 0) return
        event.preventDefault()
        event.stopPropagation()
        const sheet = sheetRef.current
        if (!sheet || dragRef.current) return
        const startHeight = sheet.getBoundingClientRect().height
        const handle = event.currentTarget
        const drag = { pointerId: event.pointerId, startY: event.clientY, startHeight, last: Math.round(startHeight) }
        drag.move = (ev) => {
          if (dragRef.current !== drag) return
          if (ev.pointerId !== undefined && drag.pointerId !== undefined && ev.pointerId !== drag.pointerId) return
          if (ev.cancelable) ev.preventDefault()
          const raw = drag.startHeight + (ev.clientY - drag.startY)
          const next = Math.max(minHeight, Math.min(maxHeight, Math.round(raw)))
          drag.last = next
          setLiveHeight(next)
        }
        drag.finish = (ev) => {
          if (dragRef.current !== drag) return
          if (ev && ev.cancelable) ev.preventDefault()
          dragRef.current = null
          try { handle.releasePointerCapture(drag.pointerId) } catch {}
          window.removeEventListener('pointermove', drag.move, true)
          window.removeEventListener('pointerup', drag.finish, true)
          window.removeEventListener('pointercancel', drag.finish, true)
          window.removeEventListener('blur', drag.blur, true)
          document.body.classList.remove('ds-resizing-cursor')
          setResizing(false)
          setLiveHeight(null)
          onResizeNote(note.id, drag.last)
        }
        drag.blur = () => { drag.finish(null) }
        dragRef.current = drag
        window.addEventListener('pointermove', drag.move, true)
        window.addEventListener('pointerup', drag.finish, true)
        window.addEventListener('pointercancel', drag.finish, true)
        window.addEventListener('blur', drag.blur, true)
        setResizing(true)
        setLiveHeight(Math.round(startHeight))
        try { handle.setPointerCapture(event.pointerId) } catch {}
        document.body.classList.add('ds-resizing-cursor')
        onActivate(note.id)
      }
      function resetHeight(event) {
        event.preventDefault()
        event.stopPropagation()
        onResizeNote(note.id, null)
      }

      const classes = ['ds-note', 'ds-c-' + theme.id]
      if (active) classes.push('ds-active')
      if (resizing) classes.push('ds-resizing')
      if (empty) classes.push('ds-empty')
      if (pinned) classes.push('ds-pinned')

      const sheetStyle = { '--ds-note-bg': note.color, '--ds-ink': tone.color }
      if (shownHeight !== null && Number.isFinite(shownHeight)) sheetStyle.height = Math.round(shownHeight) + 'px'

      const editorPlaceholder = note.images.length > 0 ? (active ? t('captionPlaceholder') : '') : t('placeholder')

      return h('div', { ref: noteRef, className: classes.join(' '), 'data-ds-note': note.id, 'data-tone': tone.mode, 'data-pinned': pinned ? 'true' : 'false', style: { '--ds-tilt': tilt } },
        pinned && h('div', { className: 'ds-pin-badge', 'aria-label': t('pinned') }, h(PinGlyph, { size: 12 }), h('span', null, t('pinned'))),
        h('div', { ref: sheetRef, className: 'ds-sheet' + (empty ? ' ds-empty' : '') + (fixed ? ' ds-fixed' : ''), style: sheetStyle, onClick: activateFromSheet },
          h('div', { className: 'ds-meta' },
            h('span', { className: 'ds-time' }, formatWhen(note.updatedAt || note.createdAt, now, t)),
            h('span', { className: 'ds-actions' },
              h('button', {
                type: 'button', className: 'ds-act ds-pin' + (pinned ? ' ds-pin-on' : ''), title: t(pinned ? 'unpin' : 'pin'), 'aria-label': t(pinned ? 'unpin' : 'pin'), 'aria-pressed': pinned,
                onMouseDown: (event) => event.stopPropagation(),
                onClick: (event) => { event.stopPropagation(); onTogglePin(note.id) },
              }, h(PinGlyph, { size: 15, filled: pinned })),
              h('button', {
                type: 'button', className: 'ds-act ds-reveal ds-copy', title: t('copy'), 'aria-label': t('copy'), disabled: empty,
                onClick: (event) => { event.stopPropagation(); if (!empty) onCopy(note) },
              }, h(CopyGlyph)),
              h('button', {
                type: 'button', className: 'ds-act ds-reveal ds-del', title: t('remove'), 'aria-label': t('remove'),
                onClick: (event) => { event.stopPropagation(); onDelete(note.id) },
              }, h(TrashGlyph)))),
          h('div', { className: 'ds-body' },
            note.images.length > 0 && h('div', { className: 'ds-media' },
              note.images.map((image) => image.missing
                ? h('div', { key: image.id, className: 'ds-missing' }, h(WarnGlyph), h('span', null, t('missingImage')))
                : !image.dataUrl
                  ? h('div', { key: image.id, className: 'ds-missing ds-image-loading', role: 'status' }, h('span', { className: 'ds-spin', 'aria-hidden': 'true' }), h('span', null, t('imageLoading')))
                  : h('button', {
                    key: image.id, type: 'button', className: 'ds-thumb', title: t('imagePreview'), 'aria-label': t('imagePreview'), 'data-image': image.id,
                    onClick: (event) => { event.stopPropagation(); onOpenImage(image) },
                  }, h('img', { src: image.dataUrl, alt: t('imageAlt'), draggable: false })))),
            active
              ? h('div', {
                  ref: editorRef, className: 'ds-editor ds-text', contentEditable: true, suppressContentEditableWarning: true,
                  role: 'textbox', 'aria-multiline': 'true', 'aria-label': t('noteAria', { color: note.color }),
                  'data-placeholder': editorPlaceholder, spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off',
                  onInput: emitEditor, onKeyDown, onPaste, onFocus: () => onActivate(note.id), onBlur: () => onBlurNote(note.id),
                })
              : h('div', { className: 'ds-rich-view ds-text', 'aria-label': t('noteAria', { color: note.color }), dangerouslySetInnerHTML: { __html: note.html || plainToRichHtml(note.text) } })),
          h('div', { className: 'ds-foot' },
            h('div', { className: 'ds-swatches', role: 'group', 'aria-label': t('colors') },
              theme.colors.map((color, i) => h('button', {
                key: color, type: 'button', 'data-color': color,
                className: 'ds-sw' + (note.color === color ? ' ds-sel' : ''),
                style: { '--dot': color },
                title: t('useColor', { index: i + 1, hex: color }),
                'aria-label': t('useColor', { index: i + 1, hex: color }),
                'aria-pressed': note.color === color,
                onMouseDown: (event) => event.preventDefault(),
                onClick: (event) => { event.stopPropagation(); onChangeColor(note.id, color) },
              }))),
            h('div', { className: 'ds-foot-tools' },
              active && h('div', { className: 'ds-format', role: 'group', 'aria-label': t('formatBold') + ' / ' + t('formatHighlight') },
                h('button', {
                  type: 'button', className: 'ds-fmt ds-fmt-b' + (fmtState.ready && fmtState.bold ? ' ds-on' : ''), title: t('formatBold'), 'aria-label': t('formatBold'),
                  'aria-pressed': fmtState.ready ? fmtState.bold : undefined, disabled: !fmtState.ready,
                  onMouseDown: (event) => event.preventDefault(), onClick: (event) => { event.stopPropagation(); toggleInline('b') },
                }, 'B'),
                h('button', {
                  type: 'button', className: 'ds-fmt ds-fmt-h' + (fmtState.ready && fmtState.highlight ? ' ds-on' : ''), title: t('formatHighlight'), 'aria-label': t('formatHighlight'),
                  'aria-pressed': fmtState.ready ? fmtState.highlight : undefined, disabled: !fmtState.ready,
                  onMouseDown: (event) => event.preventDefault(), onClick: (event) => { event.stopPropagation(); toggleInline('mark') },
                }, h(MarkerGlyph))),
              active && (savingState === 'error'
                ? h('button', { type: 'button', className: 'ds-saved ds-save-error', title: t('saveFailed'), onClick: (event) => { event.stopPropagation(); onRetrySave() } }, h(WarnGlyph), h('span', null, t('saveFailed')))
                : h('span', { className: 'ds-saved', role: 'status', 'aria-live': 'polite' },
                    savingState === 'saving' ? h('span', { className: 'ds-spin', 'aria-hidden': 'true' }) : h(CheckGlyph),
                    h('span', null, savingState === 'saving' ? t('saving') : t('saved')))))),
          h('div', {
            className: 'ds-resize', role: 'separator', 'aria-orientation': 'horizontal', 'aria-label': t('resizeHandle'), title: t('resizeHandle'), tabIndex: 0,
            onPointerDown: startResize, onDoubleClick: resetHeight,
            onClick: (event) => event.stopPropagation(),
            onKeyDown: (event) => {
              if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
              event.preventDefault(); event.stopPropagation()
              const base = note.height || Math.round((noteRef.current ? noteRef.current.getBoundingClientRect().height : 160))
              onResizeNote(note.id, Math.max(minHeight, Math.min(maxHeight, base + (event.key === 'ArrowDown' ? 16 : -16))))
            },
          }, h(GripGlyph)),
          resizing && liveHeight !== null && h('div', { className: 'ds-resize-pill', 'aria-hidden': 'true' }, liveHeight + ' px')))
    }

    // ------------------------------------------------------------ main board
    function DeepStickyApp(props) {
      const [notes, setNotes] = useState([])
      const [phase, setPhase] = useState('loading')
      const [loadError, setLoadError] = useState('')
      const [activeId, setActiveId] = useState(null)
      const [focusRequest, setFocusRequest] = useState(null)
      const [savingState, setSavingState] = useState('saved')
      const [toast, setToast] = useState(null)
      const [lightbox, setLightbox] = useState(null)
      const [creating, setCreating] = useState(false)
      const [now, setNow] = useState(() => Date.now())
      const [reloadKey, setReloadKey] = useState(0)
      const [settings, setSettings] = useState(DEFAULT_SETTINGS)
      const [settingsOpen, setSettingsOpen] = useState(false)
      const [draftSettings, setDraftSettings] = useState(DEFAULT_SETTINGS)
      const [savingSettings, setSavingSettings] = useState(false)

      // DeepSticky's own language setting overrides the host locale for every
      // string in this pane: settings, notes, tooltips, dialogs and dates.
      // While the settings sheet is open its draft language previews instantly;
      // nothing is persisted until the explicit Save button is pressed.
      const language = (settingsOpen ? draftSettings.language : settings.language) === 'en' ? 'en' : 'zh'
      const settingsDirty = draftSettings.themeId !== settings.themeId || draftSettings.shadows !== settings.shadows || draftSettings.language !== settings.language
      const tt = useCallback((key, params) => {
        const dict = language === 'en' ? EN : ZH
        const lookup = (name) => dict[name] !== undefined ? dict[name] : EN[name] !== undefined ? EN[name] : ZH[name] !== undefined ? ZH[name] : name
        return translate(lookup, key, params)
      }, [language])

      const notesRef = useRef([])
      const settingsRef = useRef(DEFAULT_SETTINGS)
      const revRef = useRef(0)
      const timersRef = useRef(new Map())
      const dirtyRef = useRef(new Set())
      const failedRef = useRef(new Set())
      const pinBusyRef = useRef(new Set())
      const inFlightRef = useRef(0)
      const mountedRef = useRef(true)
      const creatingRef = useRef(false)
      const savingSettingsRef = useRef(false)
      const toastTimerRef = useRef(null)
      const toastRef = useRef(null)
      const activeIdRef = useRef(null)
      const phaseRef = useRef(phase)

      activeIdRef.current = activeId
      phaseRef.current = phase

      const theme = themeFor(settings.themeId)

      const applySettings = useCallback((next) => {
        const merged = {
          themeId: next && typeof next.themeId === 'string' ? next.themeId : DEFAULT_SETTINGS.themeId,
          shadows: !next || typeof next.shadows !== 'boolean' ? DEFAULT_SETTINGS.shadows : next.shadows,
          language: next && next.language === 'en' ? 'en' : 'zh',
        }
        settingsRef.current = merged
        if (mountedRef.current) setSettings(merged)
      }, [])

      const showToast = useCallback((message, undoNote) => {
        const current = toastRef.current
        if (current && current.undo && !undoNote) return
        if (toastTimerRef.current) { clearTimeout(toastTimerRef.current); toastTimerRef.current = null }
        const token = { message, undo: undoNote || null }
        toastRef.current = token
        setToast(token)
        const ms = undoNote ? 6500 : 2600
        toastTimerRef.current = setTimeout(() => {
          toastTimerRef.current = null
          if (toastRef.current === token) toastRef.current = null
          if (mountedRef.current) setToast((shown) => (shown === token ? null : shown))
        }, ms)
      }, [])

      const applyNotes = useCallback((updater) => {
        const next = typeof updater === 'function' ? updater(notesRef.current) : updater
        notesRef.current = next
        if (mountedRef.current) setNotes(next)
      }, [])

      const refreshSaving = useCallback(() => {
        const next = failedRef.current.size > 0 ? 'error' : (dirtyRef.current.size > 0 || inFlightRef.current > 0) ? 'saving' : 'saved'
        if (mountedRef.current) setSavingState(next)
      }, [])

      const flushNote = useCallback(async (id) => {
        const timers = timersRef.current
        if (timers.has(id)) { clearTimeout(timers.get(id)); timers.delete(id) }
        if (!dirtyRef.current.has(id)) return
        const note = notesRef.current.find((n) => n.id === id)
        if (!note) { dirtyRef.current.delete(id); failedRef.current.delete(id); refreshSaving(); return }
        const snapshot = { text: note.text || '', html: note.html || '', color: note.color, height: note.height === undefined ? null : note.height }
        inFlightRef.current += 1
        refreshSaving()
        try {
          const res = await api('update', { id, ...snapshot })
          if (res && Number.isFinite(res.rev)) revRef.current = Math.max(revRef.current, res.rev)
          failedRef.current.delete(id)
          const current = notesRef.current.find((n) => n.id === id)
          if (current && current.text === snapshot.text && current.html === snapshot.html && current.color === snapshot.color && (current.height === undefined ? null : current.height) === snapshot.height) {
            dirtyRef.current.delete(id)
            if (current.updatedAt !== res.updatedAt) applyNotes((list) => list.map((n) => n.id === id ? { ...n, updatedAt: res.updatedAt } : n))
          } else if (current && !timersRef.current.has(id)) {
            timersRef.current.set(id, setTimeout(() => { timersRef.current.delete(id); flushNote(id) }, 420))
          }
        } catch (error) {
          failedRef.current.add(id)
        } finally {
          inFlightRef.current -= 1
          refreshSaving()
        }
      }, [applyNotes, refreshSaving])

      const flushAll = useCallback(() => {
        for (const id of Array.from(dirtyRef.current)) flushNote(id)
      }, [flushNote])

      const scheduleSave = useCallback((id) => {
        const timers = timersRef.current
        if (timers.has(id)) clearTimeout(timers.get(id))
        timers.set(id, setTimeout(() => { timers.delete(id); flushNote(id) }, 460))
      }, [flushNote])

      // ------------------------------------------------ initial load / reload
      useEffect(() => {
        mountedRef.current = true
        let cancelled = false
        setPhase('loading'); setLoadError('')
        ;(async () => {
          try {
            const data = await api('state', {})
            if (cancelled) return
            const loaded = sortNotes(Array.isArray(data.notes) ? data.notes : [])
            notesRef.current = loaded
            revRef.current = Number(data.rev) || 0
            settingsRef.current = data.settings && typeof data.settings === 'object'
              ? { themeId: typeof data.settings.themeId === 'string' ? data.settings.themeId : DEFAULT_SETTINGS.themeId, shadows: data.settings.shadows !== false, language: data.settings.language === 'en' ? 'en' : 'zh' }
              : DEFAULT_SETTINGS
            setNotes(loaded)
            setSettings(settingsRef.current)
            setSavingState('saved')
            setPhase('ready')
          } catch (error) {
            if (cancelled) return
            setLoadError(error && error.message ? error.message : 'unknown error')
            setPhase('error')
          }
        })()
        return () => { cancelled = true }
      }, [reloadKey])

      // clock, overview refresh, flush on hide
      useEffect(() => {
        const clock = setInterval(() => { if (mountedRef.current) setNow(Date.now()) }, 20_000)
        let cancelled = false
        const tick = async () => {
          if (cancelled || document.visibilityState === 'hidden') return
          if (phaseRef.current !== 'ready') return
          if (dirtyRef.current.size > 0 || inFlightRef.current > 0) return
          try {
            const head = await api('rev', {})
            if (cancelled || dirtyRef.current.size > 0 || inFlightRef.current > 0) return
            if (Number(head.rev) === revRef.current) return
            const data = await api('state', {})
            if (cancelled || dirtyRef.current.size > 0 || inFlightRef.current > 0) return
            const incomingRev = Number(data.rev) || 0
            // A poll that started before an image upload / settings commit can
            // resolve after it. Never let that stale, lower-revision snapshot
            // overwrite newer hydrated notes.
            if (incomingRev <= revRef.current) return
            const loaded = sortNotes(Array.isArray(data.notes) ? data.notes : [])
            revRef.current = incomingRev
            applyNotes(loaded)
            if (data.settings) applySettings(data.settings)
            if (activeIdRef.current && !loaded.some((n) => n.id === activeIdRef.current)) setActiveId(null)
          } catch {}
        }
        const poll = setInterval(tick, 3200)
        const onFocus = () => { tick() }
        const onVisibility = () => {
          if (document.visibilityState === 'hidden') flushAll(); else tick()
        }
        window.addEventListener('focus', onFocus)
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
          cancelled = true
          clearInterval(clock); clearInterval(poll)
          window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [applyNotes, applySettings, flushAll])

      // Escape closes lightbox first, then settings.
      useEffect(() => {
        if (!lightbox && !settingsOpen) return undefined
        const onKey = (event) => {
          if (event.key !== 'Escape') return
          if (lightbox) setLightbox(null)
          else if (settingsOpen) setSettingsOpen(false)
        }
        window.addEventListener('keydown', onKey, true)
        return () => window.removeEventListener('keydown', onKey, true)
      }, [lightbox, settingsOpen])

      // Unmount drains pending edits and clears owned timers/listeners.
      useEffect(() => () => {
        mountedRef.current = false
        document.body.classList.remove('ds-resizing-cursor')
        if (toastTimerRef.current) { clearTimeout(toastTimerRef.current); toastTimerRef.current = null }
        toastRef.current = null
        const timers = timersRef.current
        for (const handle of timers.values()) clearTimeout(handle)
        timers.clear()
        for (const id of Array.from(dirtyRef.current)) flushNote(id)
      }, [flushNote])

      // ------------------------------------------------------------- actions
      const focusNote = useCallback((id) => { setActiveId(id) }, [])

      const changeRich = useCallback((id, text, html) => {
        applyNotes((list) => list.map((note) => note.id === id ? { ...note, text, html, updatedAt: Date.now() } : note))
        dirtyRef.current.add(id); failedRef.current.delete(id)
        refreshSaving()
        scheduleSave(id)
        setNow(Date.now())
      }, [applyNotes, refreshSaving, scheduleSave])

      const changeColor = useCallback((id, color) => {
        const current = notesRef.current.find((note) => note.id === id)
        if (!current || current.color === color) return
        const colorIndex = themeFor(settingsRef.current.themeId).colors.indexOf(color)
        applyNotes((list) => list.map((note) => note.id === id ? { ...note, color, colorIndex: colorIndex < 0 ? note.colorIndex : colorIndex, updatedAt: Date.now() } : note))
        dirtyRef.current.add(id); failedRef.current.delete(id)
        refreshSaving()
        scheduleSave(id)
        setNow(Date.now())
      }, [applyNotes, refreshSaving, scheduleSave])

      const blurNote = useCallback((id) => { flushNote(id) }, [flushNote])

      const retrySave = useCallback(() => {
        for (const id of Array.from(failedRef.current)) dirtyRef.current.add(id)
        refreshSaving()
        flushAll()
      }, [flushAll, refreshSaving])

      const resizeNote = useCallback((id, height) => {
        const current = notesRef.current.find((note) => note.id === id)
        if (!current) return
        const nextHeight = height === null ? null : Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.round(height)))
        if ((current.height === undefined ? null : current.height) === nextHeight) return
        applyNotes((list) => list.map((note) => note.id === id ? { ...note, height: nextHeight, updatedAt: Date.now() } : note))
        dirtyRef.current.add(id); failedRef.current.delete(id)
        refreshSaving()
        const timers = timersRef.current
        if (timers.has(id)) { clearTimeout(timers.get(id)); timers.delete(id) }
        flushNote(id)
        setNow(Date.now())
      }, [applyNotes, flushNote, refreshSaving])

      const togglePin = useCallback(async (id) => {
        const note = notesRef.current.find((n) => n.id === id)
        if (!note || pinBusyRef.current.has(id)) return
        const nextPinned = !(note.pinnedAt > 0)
        pinBusyRef.current.add(id)
        try {
          const res = await api('pin', { id, pinned: nextPinned })
          if (Number.isFinite(res.rev)) revRef.current = Math.max(revRef.current, res.rev)
          applyNotes((items) => sortNotes(items.map((n) => n.id === id ? { ...n, pinnedAt: res.pinnedAt } : n)))
          if (mountedRef.current) showToast(tt(nextPinned ? 'pinToast' : 'unpinToast'))
        } catch (error) {
          if (mountedRef.current) showToast(tt(nextPinned ? 'pinFailed' : 'unpinFailed', { error: error && error.message ? error.message : 'error' }))
        } finally {
          pinBusyRef.current.delete(id)
        }
      }, [applyNotes, showToast, tt])

      const updateSettings = useCallback(async (patch) => {
        const prev = settingsRef.current
        const previousNotes = notesRef.current
        const next = { ...prev, ...patch }
        const themeChanged = typeof patch.themeId === 'string' && patch.themeId !== prev.themeId
        settingsRef.current = next
        setSettings(next)
        if (themeChanged) {
          const oldTheme = themeFor(prev.themeId)
          const newTheme = themeFor(next.themeId)
          applyNotes((list) => list.map((note) => {
            let index = oldTheme.colors.indexOf(note.color)
            if (index < 0) index = Number.isInteger(note.colorIndex) && note.colorIndex >= 0 && note.colorIndex < 6 ? note.colorIndex : 0
            return { ...note, color: newTheme.colors[index], colorIndex: index }
          }))
        }
        inFlightRef.current += 1
        refreshSaving()
        try {
          const res = await api('settings', patch)
          if (Number.isFinite(res.rev)) revRef.current = Math.max(revRef.current, res.rev)
          if (res.settings) {
            const merged = { ...settingsRef.current, themeId: res.settings.themeId, shadows: res.settings.shadows, language: res.settings.language === 'en' ? 'en' : 'zh' }
            settingsRef.current = merged
            if (mountedRef.current) setSettings(merged)
          }
          if (Array.isArray(res.notes)) {
            applyNotes((list) => {
              const freshById = new Map(res.notes.map((note) => [note.id, note]))
              const mergedList = list.map((local) => {
                const fresh = freshById.get(local.id)
                if (!fresh) return local
                freshById.delete(local.id)
                const localImages = Array.isArray(local.images) ? local.images : []
                const freshImages = Array.isArray(fresh.images) ? fresh.images : []
                const localReady = localImages.length > 0 && localImages.every((image) => image.dataUrl || image.missing)
                const freshReady = freshImages.every((image) => image.dataUrl || image.missing)
                return {
                  ...local,
                  color: fresh.color,
                  colorIndex: fresh.colorIndex,
                  pinnedAt: fresh.pinnedAt === undefined ? local.pinnedAt : fresh.pinnedAt,
                  images: freshReady ? freshImages : localReady ? localImages : freshImages,
                  updatedAt: Math.max(local.updatedAt || 0, fresh.updatedAt || 0),
                }
              })
              for (const fresh of freshById.values()) mergedList.push(fresh)
              return sortNotes(mergedList)
            })
          }
          return true
        } catch (error) {
          if (settingsRef.current === next) {
            settingsRef.current = prev
            if (mountedRef.current) setSettings(prev)
            if (themeChanged) applyNotes(previousNotes)
          }
          if (mountedRef.current) showToast(tt('settingsFailed', { error: error && error.message ? error.message : 'error' }))
          return false
        } finally {
          inFlightRef.current -= 1
          refreshSaving()
        }
      }, [applyNotes, refreshSaving, showToast, tt])

      const saveSettings = useCallback(async () => {
        if (savingSettingsRef.current) return
        const persisted = settingsRef.current
        const patch = {}
        for (const key of ['themeId', 'shadows', 'language']) if (draftSettings[key] !== persisted[key]) patch[key] = draftSettings[key]
        if (Object.keys(patch).length === 0) { setSettingsOpen(false); return }
        savingSettingsRef.current = true
        if (mountedRef.current) setSavingSettings(true)
        const ok = await updateSettings(patch)
        savingSettingsRef.current = false
        if (!mountedRef.current) return
        setSavingSettings(false)
        if (ok) {
          setSettingsOpen(false)
          showToast(tt('settingsSaved'))
        }
      }, [draftSettings, showToast, tt, updateSettings])

      const toggleSettings = useCallback(() => {
        setSettingsOpen((open) => {
          if (!open) {
            flushAll(); setActiveId(null)
            setDraftSettings({ ...settingsRef.current })
            setSavingSettings(false); savingSettingsRef.current = false
          }
          return !open
        })
      }, [flushAll])

      const createNote = useCallback(async () => {
        if (creatingRef.current) return
        creatingRef.current = true; setCreating(true)
        try {
          const data = await api('create', {})
          if (!mountedRef.current) return
          if (Number.isFinite(data.rev)) revRef.current = Math.max(revRef.current, data.rev)
          if (data.settings) applySettings(data.settings)
          const note = data.note
          applyNotes((list) => sortNotes([note, ...list.filter((n) => n.id !== note.id)]))
          setActiveId(note.id)
          setNow(Date.now())
          setFocusRequest({ id: note.id, token: Date.now() + Math.random() })
        } catch (error) {
          if (mountedRef.current) showToast(tt('createFailed', { error: error && error.message ? error.message : 'error' }))
        } finally {
          creatingRef.current = false
          if (mountedRef.current) setCreating(false)
        }
      }, [applyNotes, applySettings, showToast, tt])

      const deleteNote = useCallback(async (id) => {
        const list = notesRef.current
        const note = list.find((n) => n.id === id)
        if (!note) return
        const wasDirty = dirtyRef.current.has(id)
        const timers = timersRef.current
        if (timers.has(id)) { clearTimeout(timers.get(id)); timers.delete(id) }
        dirtyRef.current.delete(id); failedRef.current.delete(id)
        if (activeIdRef.current === id) setActiveId(null)
        applyNotes((items) => items.filter((n) => n.id !== id))
        refreshSaving()
        try {
          const res = await api('trash', { id })
          if (Number.isFinite(res.rev)) revRef.current = Math.max(revRef.current, res.rev)
          showToast(tt('deleteToast'), { note })
        } catch (error) {
          applyNotes((items) => sortNotes([...items.filter((n) => n.id !== note.id), note]))
          if (wasDirty) { dirtyRef.current.add(id); refreshSaving(); scheduleSave(id) }
          showToast(tt('deleteFailed', { error: error && error.message ? error.message : 'error' }))
        }
      }, [applyNotes, refreshSaving, scheduleSave, showToast, tt])

      const undoDelete = useCallback(async (token) => {
        if (!token || !token.undo) return
        if (toastTimerRef.current) { clearTimeout(toastTimerRef.current); toastTimerRef.current = null }
        toastRef.current = null
        setToast(null)
        const pending = token.undo.note
        try {
          const res = await api('restore', { id: pending.id })
          if (Number.isFinite(res.rev)) revRef.current = Math.max(revRef.current, res.rev)
          const restored = res.note || pending
          applyNotes((items) => sortNotes([...items.filter((n) => n.id !== restored.id), restored]))
          if (mountedRef.current) showToast(tt('restored'))
        } catch (error) {
          if (mountedRef.current) showToast(tt('restoreFailed', { error: error && error.message ? error.message : 'error' }))
        }
      }, [applyNotes, showToast, tt])

      const pasteFiles = useCallback(async (id, files) => {
        if (!files || files.length === 0) return
        if (mountedRef.current) showToast(tt('imagePasting'))
        inFlightRef.current += 1
        refreshSaving()
        try {
          const prepared = []
          for (const file of files) prepared.push(await prepareImage(file))
          const data = await api('addImages', { id, images: prepared })
          if (!mountedRef.current) return
          if (Number.isFinite(data.rev)) revRef.current = Math.max(revRef.current, data.rev)
          const updated = data.note
          applyNotes((items) => items.map((note) => note.id === id ? { ...note, images: updated.images, updatedAt: Math.max(note.updatedAt || 0, updated.updatedAt || 0), createdAt: note.createdAt } : note))
          if (dirtyRef.current.has(id)) scheduleSave(id)
          showToast(tt('imagePasted'))
        } catch (error) {
          if (mountedRef.current) showToast(tt('imagePasteFailed', { error: error && error.message ? error.message : 'error' }))
        } finally {
          inFlightRef.current -= 1
          refreshSaving()
        }
      }, [applyNotes, refreshSaving, scheduleSave, showToast, tt])

      const copyNote = useCallback(async (note) => {
        const text = note.text || ''
        const images = (note.images || []).filter((img) => img.dataUrl)
        try {
          if (images.length === 0) {
            if (!text) { showToast(tt('nothingToCopy')); return }
            await copyPlainText(text)
            showToast(tt('copiedText'))
            return
          }
          if (images.length === 1 && navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof window.ClipboardItem === 'function') {
            try {
              const png = await dataUrlToPngBlob(images[0].dataUrl)
              const payload = { 'image/png': png }
              if (text) payload['text/plain'] = new Blob([text], { type: 'text/plain' })
              await navigator.clipboard.write([new window.ClipboardItem(payload)])
              showToast(tt(text ? 'copiedBoth' : 'copiedImage'))
              return
            } catch (richError) {
              if (!text) throw richError
              await copyPlainText(text)
              showToast(tt('copiedTextOnly'))
              return
            }
          }
          if (text) { await copyPlainText(text); showToast(tt(images.length > 0 ? 'copiedTextOnly' : 'copiedText')); return }
          throw new Error('multiple images cannot share one clipboard item')
        } catch (error) {
          showToast(tt('copyFailed'))
        }
      }, [showToast, tt])

      // --------------------------------------------------------------- render
      const style = h('style', null, CSS)
      const header = h('div', { className: 'ds-header' },
        h('div', { className: 'ds-header-in' },
          h('div', { className: 'ds-titles' },
            h('div', { className: 'ds-title-row' },
              h('span', { className: 'ds-title' }, 'DeepSticky'),
              phase === 'ready' && h('span', { className: 'ds-count' }, tt(notes.length === 1 ? 'countOne' : 'count', { count: notes.length }))),
            h('div', { className: 'ds-subtitle' }, tt('subtitle'))),
          h('div', { className: 'ds-head-actions' },
            h('button', { type: 'button', className: 'ds-gear', 'aria-label': tt(settingsOpen ? 'settingsClose' : 'settingsOpen'), title: tt(settingsOpen ? 'settingsClose' : 'settingsOpen'), 'aria-expanded': settingsOpen, disabled: phase !== 'ready', onClick: toggleSettings }, h(GearGlyph)),
            !settingsOpen && h('button', { type: 'button', className: 'ds-new', 'aria-label': tt('newNoteAria'), disabled: creating || phase !== 'ready', onClick: createNote },
              h(PlusGlyph, { width: 14, height: 14, strokeWidth: 2 }), h('span', null, tt('newNote'))))))

      let body
      if (phase === 'loading') {
        body = h('div', { className: 'ds-state', role: 'status' }, h('span', { className: 'ds-spin-lg', 'aria-hidden': 'true' }), h('span', null, tt('loading')))
      } else if (phase === 'error') {
        body = h('div', { className: 'ds-state', role: 'alert' },
          h('span', { className: 'ds-state-title' }, tt('loadFailed')),
          h('span', { className: 'ds-state-hint' }, tt('loadHint')),
          h('span', { className: 'ds-state-detail' }, loadError),
          h('button', { type: 'button', className: 'ds-new', style: { marginTop: '8px' }, onClick: () => setReloadKey((v) => v + 1) }, h('span', null, tt('retry'))))
      } else if (settingsOpen) {
        body = h('div', { className: 'ds-settings-scroll', 'data-ds-settings': 'true' },
          h(SettingsPanel, {
            t: tt, settings: draftSettings, dirty: settingsDirty, saving: savingSettings,
            onTheme: (themeId) => setDraftSettings((current) => ({ ...current, themeId })),
            onShadows: (shadows) => setDraftSettings((current) => ({ ...current, shadows })),
            onLanguage: (nextLanguage) => setDraftSettings((current) => ({ ...current, language: nextLanguage })),
            onSave: saveSettings,
          }))
      } else if (notes.length === 0) {
        body = h('div', { className: 'ds-empty-state' },
          h('div', { className: 'ds-empty-art', 'aria-hidden': 'true' }, h('div', { className: 'ds-empty-paper' })),
          h('div', { className: 'ds-empty-title' }, tt('emptyTitle')),
          h('button', { type: 'button', className: 'ds-new', disabled: creating, onClick: createNote }, h(PlusGlyph, { width: 14, height: 14, strokeWidth: 2 }), h('span', null, tt('emptyAction'))))
      } else {
        body = h('div', { className: 'ds-scroll' },
          h('div', { className: 'ds-col' },
            notes.map((note, index) => h(StickyNote, {
              key: note.id, note, index,
              active: activeId === note.id,
              focusToken: focusRequest && focusRequest.id === note.id ? focusRequest.token : 0,
              t: tt, now, savingState, theme, minHeight: MIN_HEIGHT, maxHeight: MAX_HEIGHT,
              onActivate: focusNote,
              onChangeRich: changeRich,
              onChangeColor: changeColor,
              onBlurNote: blurNote,
              onDelete: deleteNote,
              onCopy: copyNote,
              onTogglePin: togglePin,
              onPasteFiles: pasteFiles,
              onOpenImage: (image) => setLightbox({ imageId: image.id, src: image.dataUrl }),
              onResizeNote: resizeNote,
              onRetrySave: retrySave,
            }))))
      }

      const toastView = toast && h('div', { className: 'ds-toast', role: toast.undo ? 'alert' : 'status' },
        h('span', null, toast.message),
        toast.undo && h('button', { type: 'button', onClick: () => undoDelete(toast) }, tt('undo')))

      const lightboxView = lightbox && h('div', { className: 'ds-lightbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': tt('imagePreview'),
        onClick: (event) => { if (event.target === event.currentTarget) setLightbox(null) } },
        h('button', { type: 'button', className: 'ds-lightbox-close', 'aria-label': tt('closeImage'), title: tt('closeImage'), autoFocus: true, onClick: () => setLightbox(null) }, h(CloseGlyph, { size: 15, strokeWidth: 1.6 })),
        h('img', { className: 'ds-lightbox-img', src: lightbox.src, alt: tt('imageAlt'), draggable: false }))

      const rootStyle = { '--ds-theme-first': theme.colors[0], '--ds-theme-first-ink': inkFor(theme.colors[0]).color }
      return h('section', { className: 'ds-root', 'data-deepsticky': 'root', 'data-shadows': settings.shadows ? 'on' : 'off', 'data-theme': settings.themeId, 'data-language': language, 'data-settings-open': settingsOpen ? 'true' : 'false', 'data-settings-dirty': settingsDirty ? 'true' : 'false', 'aria-label': 'DeepSticky', style: rootStyle },
        style, header, body, toastView, lightboxView)
    }

    return {
      inject: ['slots', 'locale', 'sidebarRightTabs', 'sidebarRight'],
      apply(ctx) {
        boundTranslate = ctx.locale.bind(NS)
        toggleFromNav = () => {
          try {
            const right = ctx.sidebarRight
            if (!right) return
            const active = right.active()
            if (right.isExpanded() && active && active.kind === KIND) right.toggleExpanded()
            else right.openTab(KIND)
          } catch (error) {
            console.warn('[deepsticky] could not toggle the right sidebar:', error && error.message ? error.message : error)
          }
        }
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'deepsticky: dictionaries')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: TAB_ID,
          kind: KIND,
          title: () => 'DeepSticky',
          guide: [{
            id: 'deepsticky',
            order: 40,
            title: () => 'DeepSticky',
            description: () => boundTranslate('guideDescription'),
            icon: DeepStickyGuideIcon,
          }],
        }), 'deepsticky: right-sidebar tab type')
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab', key: TAB_ID, locale: NS,
        }, DeepStickyApp)), 'deepsticky: right-sidebar tab body')
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab.title', key: TAB_ID,
        }, DeepStickyTabTitle)), 'deepsticky: right-sidebar tab title')
        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: NAV_ID, order: 30, label: () => 'DeepSticky',
        }, DeepStickyNavIcon)), 'deepsticky: left sidebar launcher')
      },
    }
  },
})

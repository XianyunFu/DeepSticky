import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm, readdir, stat, mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  DeepStickyStore, DeepStickyError, THEMES, LEGACY_COLOR_HEX, themeById, inkForHex,
  htmlFromPlain, sanitizeRichHtml, richHtmlToPlain, normalizeThemeColor, MIN_NOTE_HEIGHT, MAX_NOTE_HEIGHT,
  SCHEMA_VERSION, COLOR_SLOT_COUNT, colorSlotForHex, SUPPORTED_LANGUAGES,
} from '../lib/store.js'

const dir = await mkdtemp(path.join(os.tmpdir(), 'deepsticky-v3-'))
let seq = 0
const ids = () => 'id-' + String(++seq).padStart(6, '0')
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
try {
  let clock = 1_800_000_000_000
  const now = () => ++clock
  const store = new DeepStickyStore({ config: { dataDir: dir }, idFactory: ids, now })

  // ---------- theme catalogue & global slots ----------
  assert.equal(SCHEMA_VERSION, 3); assert.equal(COLOR_SLOT_COUNT, 6)
  assert.deepEqual([...SUPPORTED_LANGUAGES], ['zh', 'en'])
  assert.equal(THEMES.length, 8)
  assert.deepEqual(THEMES.map(t => t.name), ['彩虹糖', '深海玻璃', '樱花奶白', '暗夜宫廷', '马卡龙', '秋日枫糖', '冰川薄荷', '高级灰'])
  assert.equal(new Set(THEMES.map(t => t.id)).size, 8)
  for (const t of THEMES) {
    assert.equal(t.colors.length, 6); assert.equal(new Set(t.colors).size, 6)
    for (const c of t.colors) assert.match(c, /^#[0-9A-F]{6}$/)
    t.colors.forEach((c, i) => assert.equal(colorSlotForHex(c, t.id), i, 'palette colour maps to its slot in its own theme'))
  }
  assert.deepEqual(themeById('rainbow').colors, ['#FFE066', '#FFB3C6', '#A8E6CF', '#C5F0A4', '#DCC6F5', '#A9D6F5'])
  assert.deepEqual(themeById('deepsea').colors, ['#1B3A5F', '#2A9D8F', '#89C2D9', '#EAF6FB', '#FFB4A2', '#E9C46A'])
  assert.deepEqual(themeById('sakura').colors, ['#FFD6E0', '#FFF8EE', '#C7D8EA', '#CDEAC0', '#E3D0F5', '#FFD8B8'])
  assert.deepEqual(themeById('court').colors, ['#7B2D43', '#4A306D', '#22304A', '#E8B4B8', '#D9DEE8', '#E9C97E'])
  assert.deepEqual(themeById('macaron').colors, ['#FFC8DD', '#FDFFB6', '#CAFFBF', '#9BF6FF', '#BDB2FF', '#FFD6A5'])
  assert.deepEqual(themeById('maple').colors, ['#D97D54', '#E9B44C', '#C8A88A', '#A3B18A', '#B5654D', '#F2E3C9'])
  assert.deepEqual(themeById('glacier').colors, ['#BDE0FE', '#B9FBC0', '#CDB4DB', '#F8F9FA', '#A2D2FF', '#FFC8DD'])
  assert.deepEqual(themeById('gray').colors, ['#343A40', '#6C757D', '#ADB5BD', '#F1FAEE', '#457B9D', '#9D0208'])
  Object.keys(LEGACY_COLOR_HEX).forEach((name, i) => assert.equal(colorSlotForHex(LEGACY_COLOR_HEX[name]), i))
  assert.equal(colorSlotForHex('#123456'), null); assert.equal(colorSlotForHex(undefined), null)
  assert.equal(colorSlotForHex('#FFC8DD', 'macaron'), 0)
  assert.equal(colorSlotForHex('#FFC8DD', 'glacier'), 5, 'previous active theme disambiguates the shared pink')
  // dark papers → white ink, light papers → dark ink
  for (const hex of ['#1B3A5F', '#2A9D8F', '#7B2D43', '#4A306D', '#22304A', '#B5654D', '#343A40', '#6C757D', '#457B9D', '#9D0208']) assert.equal(inkForHex(hex).color, '#FFFFFF', hex)
  for (const hex of ['#FFE066', '#FFB3C6', '#89C2D9', '#EAF6FB', '#D97D54', '#E9B44C', '#ADB5BD', '#F1FAEE', '#F8F9FA', '#FFC8DD']) assert.equal(inkForHex(hex).color, '#1F1B16', hex)

  // ---------- fresh state ----------
  assert.deepEqual(await store.getSettings(), { themeId: 'rainbow', shadows: true, language: 'zh' })
  let r = await store.list('active')
  assert.equal(r.rev, 0); assert.equal(r.notes.length, 0)

  // ---------- new notes rotate through active theme and own their slot ----------
  const first = []
  for (let i = 0; i < 7; i++) first.push(await store.create({ text: 'rotate ' + i }))
  assert.deepEqual(first.slice(0, 6).map(n => n.color), THEMES[0].colors)
  assert.deepEqual(first.slice(0, 6).map(n => n.colorIndex), [0, 1, 2, 3, 4, 5])
  assert.equal(first[6].color, '#FFE066', 'seventh note wraps to first colour'); assert.equal(first[6].colorIndex, 0)
  assert.ok(first.every(n => n.pinnedAt === 0 && n.height === null))
  assert.equal(first[0].html, 'rotate 0')
  await assert.rejects(() => store.create({ text: 'bad', color: '#1B3A5F' }), /not in the current theme/)
  await assert.rejects(() => store.create({ text: 'bad', color: 'yellow' }), /not a #RRGGBB/)
  const explicit = await store.create({ text: 'explicit', color: '#a9d6f5' })
  assert.equal(explicit.color, '#A9D6F5'); assert.equal(explicit.colorIndex, 5)
  assert.equal(normalizeThemeColor('#ffb3c6', THEMES[0]), '#FFB3C6')

  // ---------- v0.3 global theme: switch recolours every existing note in place ----------
  const originalEditStamp = first[0].updatedAt
  let s = await store.updateSettings({ themeId: 'deepsea' })
  assert.equal(s.themeId, 'deepsea'); assert.equal(s.shadows, true); assert.equal(s.language, 'zh')
  assert.equal(s.recolored, 8, 'all seven rotated notes plus the explicit note adopt Deep Sea colours')
  assert.equal(s.notes.length, 8); assert.deepEqual(s.notes.find(n => n.id === explicit.id).color, '#E9C46A')
  for (const draft of [first[0], first[1], first[2], first[3], first[4], first[5]]) {
    const live = await store.get(draft.id)
    assert.equal(live.color, themeById('deepsea').colors[live.colorIndex])
    assert.equal(live.colorIndex, draft.colorIndex)
  }
  assert.equal((await store.get(first[0].id)).updatedAt, originalEditStamp, 'global recolour does not rewrite content timestamp')
  assert.deepEqual(await store.getSettings(), { themeId: 'deepsea', shadows: true, language: 'zh' })
  const deep1 = await store.create({ text: 'deep 1' })
  const deep2 = await store.create({ text: 'deep 2' })
  assert.equal(deep1.color, '#1B3A5F'); assert.equal(deep2.color, '#2A9D8F')
  assert.deepEqual(inkForHex(deep1.color), { mode: 'light-ink', color: '#FFFFFF' })
  await assert.rejects(() => store.create({ text: 'old theme', color: '#FFE066' }), /not in the current theme/)
  await assert.rejects(() => store.update(deep1.id, { color: '#FFE066' }), /not in the current theme/)
  const recol = await store.update(deep1.id, { color: '#EAF6FB' })
  assert.equal(recol.color, '#EAF6FB'); assert.equal(recol.colorIndex, 3)
  await assert.rejects(() => store.update(deep1.id, { color: 'pink' }), /not a #RRGGBB/)

  // per-theme creation pointers stay independent; switching back remaps by remembered slot
  await store.updateSettings({ themeId: 'rainbow' })
  assert.equal((await store.get(deep1.id)).color, '#C5F0A4', 'manually chosen slot 3 follows Rainbow')
  assert.equal((await store.get(deep2.id)).color, '#FFB3C6', 'auto slot 1 follows Rainbow')
  assert.equal((await store.get(explicit.id)).color, '#A9D6F5', 'slot 5 follows Rainbow')
  const rainbowNext = await store.create({ text: 'rainbow resumes' })
  assert.equal(rainbowNext.color, '#FFB3C6', 'Rainbow consumption pointer resumed at slot 1 after seven auto notes')
  assert.equal(rainbowNext.colorIndex, 1)
  await store.updateSettings({ themeId: 'deepsea' })
  assert.equal((await store.get(deep1.id)).color, '#EAF6FB', 'slot 3 returns to Deep Sea #EAF6FB')
  const deep3 = await store.create({ text: 'deep 3' })
  assert.equal(deep3.color, '#89C2D9', 'Deep Sea pointer resumes at its third colour')
  assert.equal(deep3.colorIndex, 2)

  // shadow + language settings persist; none of them touches note content
  s = await store.updateSettings({ shadows: false })
  assert.equal(s.shadows, false); assert.equal(s.themeId, 'deepsea'); assert.equal(s.recolored, 0)
  s = await store.updateSettings({ language: 'en' })
  assert.equal(s.language, 'en'); assert.equal(s.shadows, false)
  assert.deepEqual(await store.getSettings(), { themeId: 'deepsea', shadows: false, language: 'en' })
  assert.deepEqual(await new DeepStickyStore({ config: { dataDir: dir } }).getSettings(), { themeId: 'deepsea', shadows: false, language: 'en' })
  await assert.rejects(() => store.updateSettings({ themeId: 'nope' }), /unknown theme/)
  await assert.rejects(() => store.updateSettings({ shadows: 'yes' }), /shadows must be true or false/)
  await assert.rejects(() => store.updateSettings({ language: 'fr' }), /unknown language/)
  await assert.rejects(() => store.updateSettings({ language: 'zh-CN' }), /unknown language/)
  await assert.rejects(() => store.updateSettings({ texture: 'paper' }), /unknown setting/)
  await assert.rejects(() => store.updateSettings({}), /nothing to update/)

  // ---------- rich text dialect ----------
  assert.equal(htmlFromPlain('a < b & c\nnext'), 'a &lt; b &amp; c<br>next')
  assert.equal(richHtmlToPlain('a &lt; b &amp; c<br>next'), 'a < b & c\nnext')
  const dirty = 'Hi <strong onclick="x">bold <em>drop</em></strong><mark style="color:red" onmouseover="x">glow</mark><script>alert(1)</script><img src=x onerror=alert(1)><br/><b data-x="1">B</b>'
  const clean = sanitizeRichHtml(dirty)
  assert.equal(clean, 'Hi <b>bold drop</b><mark>glow</mark>alert(1)<br><b>B</b>')
  assert.equal(richHtmlToPlain(clean), 'Hi bold dropglowalert(1)\nB')
  assert.equal(sanitizeRichHtml('&#60;img src=x onerror=alert(1)&#62;'), '&#60;img src=x onerror=alert(1)&#62;')
  const rich = await store.update(first[0].id, { html: 'Hello <b>bold</b> and <mark>glow</mark><br>line two', text: 'ignored plain mismatch' })
  assert.equal(rich.html, 'Hello <b>bold</b> and <mark>glow</mark><br>line two')
  assert.equal(rich.text, 'Hello bold and glow\nline two')
  assert.ok(rich.updatedAt > first[0].updatedAt)
  const plainAgain = await store.update(first[0].id, { text: 'plain <text> only\nsecond' })
  assert.equal(plainAgain.html, 'plain &lt;text&gt; only<br>second')
  assert.equal(plainAgain.text, 'plain <text> only\nsecond')
  const huge = 'x'.repeat(210_000)
  const capped = await store.update(first[1].id, { text: huge })
  assert.equal(capped.text.length, 200_000)
  await assert.rejects(() => store.update(first[1].id, {}), /nothing to update/)
  await assert.rejects(() => store.update('missing', { text: 'x' }), /was not found/)

  // ---------- pin ordering ----------
  const pinDir = await mkdtemp(path.join(os.tmpdir(), 'deepsticky-pin-'))
  const pinStore = new DeepStickyStore({ config: { dataDir: pinDir }, idFactory: ids, now })
  const a = await pinStore.create({ text: 'a' }); const b = await pinStore.create({ text: 'b' }); const c = await pinStore.create({ text: 'c' })
  assert.deepEqual((await pinStore.list()).notes.map(n => n.text), ['c', 'b', 'a'])
  const pa = await pinStore.setPinned(a.id, true)
  const pc = await pinStore.setPinned(c.id, true)
  assert.ok(pa.pinnedAt > 0 && pc.pinnedAt > pa.pinnedAt)
  assert.deepEqual((await pinStore.list()).notes.map(n => n.text), ['a', 'c', 'b'], 'pinned ascending by pin time first')
  const d = await pinStore.create({ text: 'd' })
  assert.deepEqual((await pinStore.list()).notes.map(n => n.text), ['a', 'c', 'd', 'b'], 'new unpinned sits newest-first below pins')
  const again = await pinStore.setPinned(a.id, true); assert.equal(again.pinnedAt, pa.pinnedAt)
  await pinStore.setPinned(a.id, false)
  assert.deepEqual((await pinStore.list()).notes.map(n => n.text), ['c', 'd', 'b', 'a'])
  const reA = await pinStore.setPinned(a.id, true); assert.ok(reA.pinnedAt > pc.pinnedAt)
  assert.deepEqual((await pinStore.list()).notes.map(n => n.text), ['c', 'a', 'd', 'b'])
  const pinReload = new DeepStickyStore({ config: { dataDir: pinDir } })
  assert.deepEqual((await pinReload.list()).notes.map(n => n.text), ['c', 'a', 'd', 'b'])
  assert.deepEqual((await pinReload.list()).notes.map(n => n.pinnedAt > 0), [true, true, false, false])
  await pinReload.updateSettings({ themeId: 'gray' })
  assert.ok((await pinReload.list()).notes.every(n => n.color === themeById('gray').colors[n.colorIndex]), 'pinned notes recolour too')
  await pinReload.trash(c.id)
  await assert.rejects(() => pinReload.setPinned(c.id, false), /in Trash/)
  await pinReload.restore(c.id)
  assert.deepEqual((await pinReload.list()).notes.map(n => n.text), ['c', 'a', 'd', 'b'])
  await assert.rejects(() => pinReload.setPinned(a.id, 'yes'), /true or false/)
  await rm(pinDir, { recursive: true, force: true })

  // ---------- height ----------
  const h1 = await store.update(first[2].id, { height: 187.6 })
  assert.equal(h1.height, 188)
  assert.equal((await store.update(first[2].id, { height: 10 })).height, MIN_NOTE_HEIGHT)
  assert.equal((await store.update(first[2].id, { height: 99999 })).height, MAX_NOTE_HEIGHT)
  assert.equal((await store.update(first[2].id, { height: null })).height, null)
  assert.equal((await store.update(first[2].id, { height: 222 })).height, 222)
  await assert.rejects(() => store.update(first[2].id, { height: 'tall' }), /number of pixels/)
  assert.equal((await store.get(first[2].id)).height, 222)

  // ---------- images ----------
  const imgNote = await store.addImages(first[3].id, [{ mime: 'image/png', width: 1, height: 1, name: 'pixel.png', dataUrl: 'data:image/png;base64,' + png }])
  assert.equal(imgNote.images.length, 1)
  const hydrated = await store.hydrate((await store.list('active', 100)).notes.find(n => n.id === first[3].id))
  assert.ok(hydrated.images[0].dataUrl.startsWith('data:image/png;base64,'))
  const imgFile = store.fileForImage(imgNote.images[0])
  assert.ok((await readFile(imgFile)).length > 10)
  if (process.platform !== 'win32') assert.equal((await stat(imgFile)).mode & 0o777, 0o600)
  await assert.rejects(() => store.addImages(first[3].id, [{ mime: 'image/png', dataBase64: Buffer.from('not an image').toString('base64') }]), /unsupported or damaged image/)
  await assert.rejects(() => store.addImages(first[3].id, [{ mime: 'image/jpeg', dataBase64: png }]), /image content is image\/png/)
  await assert.rejects(() => store.addImages(first[3].id, []), /one or more/)

  // ---------- trash / restore preserves rich state & slot ----------
  const richTrashed = await store.trash(first[0].id)
  assert.equal(richTrashed.status, 'trash')
  await assert.rejects(() => store.update(first[0].id, { text: 'nope' }), /in Trash/)
  const richRestored = await store.restore(first[0].id)
  assert.equal(richRestored.status, 'active')
  assert.equal(richRestored.text, 'plain <text> only\nsecond')
  await store.updateSettings({ themeId: 'maple' })
  assert.equal((await store.get(first[0].id)).color, themeById('maple').colors[0], 'restored note follows the new global theme')
  await store.archive(first[1].id)
  assert.ok((await store.list('archive')).notes.some(n => n.id === first[1].id))
  const archivedEdit = await store.update(first[1].id, { text: 'archived edit allowed' })
  assert.equal(archivedEdit.text, 'archived edit allowed')
  await store.unarchive(first[1].id)

  // ---------- reload from disk ----------
  const beforeReload = await store.list('active', 100)
  const revBefore = await store.getRev()
  const raw = JSON.parse(await readFile(path.join(dir, 'notes.json'), 'utf8'))
  assert.equal(raw.version, SCHEMA_VERSION); assert.equal(raw.rev, revBefore)
  assert.ok(raw.notes.every(n => Number.isInteger(n.colorIndex) && n.color === themeById('maple').colors[n.colorIndex]))
  assert.equal(raw.settings.language, 'en'); assert.equal(raw.settings.shadows, false)
  assert.equal(raw.notes.some(n => n.images && n.images[0] && n.images[0].dataUrl), false)
  const second = new DeepStickyStore({ config: { dataDir: dir } })
  const afterReload = await second.list('active', 100)
  assert.equal(afterReload.rev, revBefore)
  assert.deepEqual(afterReload.notes, beforeReload.notes)
  assert.deepEqual(await second.getSettings(), await store.getSettings())
  const persistedNote = afterReload.notes.find(n => n.id === first[2].id)
  assert.equal(persistedNote.height, 222)
  const persistedRich = afterReload.notes.find(n => n.id === first[0].id)
  assert.equal(persistedRich.html, 'plain &lt;text&gt; only<br>second')

  // ---------- concurrent creates serialise after a global theme switch ----------
  await second.updateSettings({ themeId: 'macaron' })
  const raced = await Promise.all(Array.from({ length: 12 }, (_, i) => second.create({ text: 'race ' + i })))
  assert.equal(new Set(raced.map(n => n.id)).size, 12)
  for (const color of THEMES.find(t => t.id === 'macaron').colors) assert.equal(raced.filter(n => n.color === color).length, 2)
  const racedRaw = JSON.parse(await readFile(path.join(dir, 'notes.json'), 'utf8'))
  assert.deepEqual(racedRaw.rotation.macaron, 0)

  // ---------- v0.1 migration adopts the default global theme ----------
  const migDir = await mkdtemp(path.join(os.tmpdir(), 'deepsticky-mig-'))
  await mkdir(path.join(migDir, 'attachments'), { recursive: true })
  await writeFile(path.join(migDir, 'notes.json'), JSON.stringify({
    version: 1, rev: 9, notes: [
      { id: 'legacy-1', text: 'old line 1\nold line 2', color: 'yellow', images: [], status: 'active', createdAt: 1000, updatedAt: 2000 },
      { id: 'legacy-2', text: 'pink old', color: 'pink', images: [], status: 'active', createdAt: 1500, updatedAt: 1600 },
    ],
  }))
  const migrated = new DeepStickyStore({ config: { dataDir: migDir } })
  const mres = await migrated.list('active', 100)
  assert.equal(mres.rev, 9); assert.equal(mres.total, 2)
  const l1 = mres.notes.find(n => n.id === 'legacy-1')
  assert.equal(l1.color, themeById('rainbow').colors[0]); assert.equal(l1.colorIndex, 0)
  assert.equal(l1.html, 'old line 1<br>old line 2'); assert.equal(l1.height, null); assert.equal(l1.pinnedAt, 0)
  assert.equal(mres.notes.find(n => n.id === 'legacy-2').color, themeById('rainbow').colors[1])
  assert.deepEqual(await migrated.getSettings(), { themeId: 'rainbow', shadows: true, language: 'zh' })
  await migrated.updateSettings({ themeId: 'gray' })
  assert.equal((await migrated.get(l1.id)).color, themeById('gray').colors[0])
  assert.equal((await migrated.get(mres.notes.find(n => n.id === 'legacy-2').id)).color, themeById('gray').colors[1])
  assert.equal((await migrated.create({ text: 'after global switch' })).color, themeById('gray').colors[0])
  await rm(migDir, { recursive: true, force: true })

  // ---------- v0.2 upgrade: mixed old palettes become one global palette ----------
  const upDir = await mkdtemp(path.join(os.tmpdir(), 'deepsticky-upgrade-'))
  await mkdir(path.join(upDir, 'attachments'), { recursive: true })
  await writeFile(path.join(upDir, 'notes.json'), JSON.stringify({
    version: 2, rev: 42, pinSeq: 1,
    settings: { themeId: 'deepsea', shadows: false },
    rotation: { deepsea: 2 },
    notes: [
      { id: 'mixed-1', text: 'old rainbow yellow', html: 'old rainbow yellow', color: '#FFE066', images: [], height: 240, pinnedAt: 0, status: 'active', createdAt: 3000, updatedAt: 3000 },
      { id: 'mixed-2', text: 'deep sea teal', html: 'deep sea teal', color: '#2A9D8F', images: [], height: null, pinnedAt: 1, status: 'active', createdAt: 2000, updatedAt: 2000 },
      { id: 'mixed-3', text: 'old maple red', html: 'old maple red', color: '#B5654D', images: [], height: null, pinnedAt: 0, status: 'archived', createdAt: 1000, updatedAt: 1000 },
    ],
  }))
  const upgraded = new DeepStickyStore({ config: { dataDir: upDir } })
  const upActive = await upgraded.list('active', 100)
  assert.equal(upActive.rev, 42)
  assert.deepEqual(await upgraded.getSettings(), { themeId: 'deepsea', shadows: false, language: 'zh' })
  assert.deepEqual(upActive.notes.map(n => [n.id, n.color, n.colorIndex]), [
    ['mixed-2', '#2A9D8F', 1], ['mixed-1', '#1B3A5F', 0],
  ])
  assert.equal((await upgraded.get('mixed-3')).color, '#FFB4A2', 'archived notes follow slot 4 into Deep Sea as well')
  const upSwitch = await upgraded.updateSettings({ themeId: 'gray' })
  assert.equal(upSwitch.recolored, 3)
  assert.equal((await upgraded.get('mixed-1')).color, '#343A40')
  assert.equal((await upgraded.get('mixed-2')).color, '#6C757D')
  assert.equal((await upgraded.get('mixed-3')).color, '#457B9D')
  const upRaw = JSON.parse(await readFile(path.join(upDir, 'notes.json'), 'utf8'))
  assert.equal(upRaw.version, 3); assert.ok(upRaw.notes.every(n => Number.isInteger(n.colorIndex)))
  await rm(upDir, { recursive: true, force: true })

  // ---------- corrupt notebook is preserved, not overwritten ----------
  const dir2 = await mkdtemp(path.join(os.tmpdir(), 'deepsticky-corrupt-'))
  await writeFile(path.join(dir2, 'notes.json'), '{not json')
  const third = new DeepStickyStore({ config: { dataDir: dir2 } })
  assert.equal((await third.list('active')).notes.length, 0)
  assert.ok((await readdir(dir2)).some(n => n.startsWith('notes.json.corrupt-')))
  await rm(dir2, { recursive: true, force: true })

  console.log('DeepSticky v3 store tests passed')
} finally {
  await rm(dir, { recursive: true, force: true })
}

/**
 * DeepSticky v0.3 durable store.
 *
 * One global notebook per DSH profile. The Host owns the only mutable copy;
 * the right-sidebar UI and the agent tools both go through this class.
 *
 * v0.2 added: hex paper colours from eight themes, theme + shadow settings,
 * pinned ordering, per-note heights, and a small sanitised rich-text dialect
 * (<b>, <mark>, <br>) alongside plain text.
 *
 * v0.3 makes the theme global: every note owns a colour slot (0–5) and is
 * recoloured into that slot whenever the active theme changes. It also adds
 * the persisted UI language setting. v0.1 and v0.2 notebooks migrate on read.
 */
import { promises as fsp } from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { randomUUID } from 'node:crypto'
import { DEFAULT_THEME_ID, LEGACY_COLOR_HEX, THEMES, THEME_BY_ID, COLOR_SLOT_COUNT, colorSlotForHex, themeById, inkForHex } from './themes.js'

export const MIN_NOTE_HEIGHT = 96
export const MAX_NOTE_HEIGHT = 900
export { THEMES, THEME_BY_ID, DEFAULT_THEME_ID, LEGACY_COLOR_HEX, COLOR_SLOT_COUNT, colorSlotForHex, themeById, inkForHex }
export const SCHEMA_VERSION = 3
export const SUPPORTED_LANGUAGES = Object.freeze(['zh', 'en'])
export const COLOR_NAMES_ZH = Object.freeze({}) // v0.1 compatibility export; colours are hex values now

const MAX_TEXT = 200_000
const MAX_RICH_HTML = 4_000_000
const MAX_IMAGES_PER_NOTE = 12
const MAX_IMAGE_BYTES = 16 * 1024 * 1024
const MAX_NAME = 160
const MIME_EXT = Object.freeze({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' })
const MIME_ALIASES = Object.freeze({ 'image/jpg': 'image/jpeg', 'image/pjpeg': 'image/jpeg' })
const SORTS = Object.freeze({ active: 'active', archive: 'archived', archived: 'archived', trash: 'trash' })
const HEX_COLOR = /^#[0-9A-F]{6}$/

export class DeepStickyError extends Error {
  constructor(message, { code = 'bad_request', status = 400 } = {}) {
    super(message)
    this.name = 'DeepStickyError'
    this.code = code
    this.status = status
  }
}

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key)
}

function resolveBaseDir(config = {}) {
  if (typeof config.dataDir === 'string' && config.dataDir.trim() !== '') return path.resolve(config.dataDir.trim())
  if (typeof process.env.DEEPSTICKY_DATA_DIR === 'string' && process.env.DEEPSTICKY_DATA_DIR.trim() !== '') return path.resolve(process.env.DEEPSTICKY_DATA_DIR.trim())
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, 'storages', 'deepsticky')
}

function normalizeStatus(raw) {
  if (raw === 'archived' || raw === 'archive') return 'archived'
  if (raw === 'trash' || raw === 'trashed') return 'trash'
  return 'active'
}

function clampInt(value, fallback = 0, min = 0, max = 20000) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

export function normalizeText(value) {
  if (typeof value !== 'string') return ''
  return value.replace(/\r\n/g, '\n').replace(/\r/g, '\n').slice(0, MAX_TEXT)
}

function cleanName(value) {
  if (typeof value !== 'string') return ''
  return value.replace(/[\u0000-\u001f]/g, '').trim().slice(0, MAX_NAME)
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Plain text → the minimal rich dialect. Newlines become <br>. */
export function htmlFromPlain(value) {
  const text = normalizeText(value)
  if (text === '') return ''
  return escapeHtml(text).replace(/\n/g, '<br>')
}

/**
 * Host-side allowlist sanitizer. Only <b>, <mark>, <br> (and </b>, </mark>)
 * survive; every attribute, style, event handler and other tag is stripped.
 * `<strong>` is canonicalised to `<b>`.
 */
export function sanitizeRichHtml(value) {
  if (typeof value !== 'string' || value === '') return ''
  let html = value.slice(0, MAX_RICH_HTML).replace(/\u0000/g, '')
  html = html.replace(/<!--[\s\S]*?-->/g, '')
  html = html.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '').replace(/<[!?][^>]*>/g, '')
  html = html.replace(/<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g, (_match, slash, rawName) => {
    const name = rawName.toLowerCase()
    if (name === 'br') return slash ? '' : '<br>'
    if (name !== 'b' && name !== 'strong' && name !== 'mark') return ''
    const canonical = name === 'strong' ? 'b' : name
    return slash ? `</${canonical}>` : `<${canonical}>`
  })
  return html
}

function decodeEntity(entity) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }
  if (entity[1] === '#') {
    const hex = entity[2] === 'x' || entity[2] === 'X'
    const code = Number.parseInt(entity.slice(hex ? 3 : 2, -1), hex ? 16 : 10)
    if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return entity
    try { return String.fromCodePoint(code) } catch { return entity }
  }
  const hit = named[entity.slice(1, -1).toLowerCase()]
  return hit === undefined ? entity : hit
}

/** Rich dialect → plain text for search, copy and agent tools. */
export function richHtmlToPlain(value) {
  const html = sanitizeRichHtml(value)
  let out = ''
  let i = 0
  while (i < html.length) {
    if (html.startsWith('<br>', i)) { out += '\n'; i += 4; continue }
    const ch = html[i]
    if (ch === '<') {
      const end = html.indexOf('>', i + 1)
      if (end < 0) { out += html.slice(i); break }
      i = end + 1
      continue
    }
    if (ch === '&') {
      const semi = html.indexOf(';', i + 1)
      if (semi > i + 1 && semi - i <= 12) {
        out += decodeEntity(html.slice(i, semi + 1))
        i = semi + 1
        continue
      }
    }
    out += ch
    i += 1
  }
  return normalizeText(out)
}

/** Parse a paper colour for a new/edit action; must belong to the active theme. */
export function normalizeThemeColor(input, theme) {
  if (typeof input !== 'string') throw new DeepStickyError('color must be a hex value from the current theme, e.g. #FFE066')
  const raw = input.trim().toUpperCase()
  const hex = raw.startsWith('#') ? raw : `#${raw}`
  if (!HEX_COLOR.test(hex)) throw new DeepStickyError(`color "${input}" is not a #RRGGBB value`)
  const active = theme || themeById(DEFAULT_THEME_ID)
  if (!active.colors.includes(hex)) {
    throw new DeepStickyError(`color ${hex} is not in the current theme "${active.id}". Choose one of ${active.colors.join(', ')}`, { code: 'wrong_theme_color', status: 422 })
  }
  return hex
}

function normalizeStoredColor(raw) {
  if (typeof raw === 'string') {
    const value = raw.trim()
    if (LEGACY_COLOR_HEX[value]) return LEGACY_COLOR_HEX[value]
    const upper = value.toUpperCase()
    if (HEX_COLOR.test(upper)) return upper
  }
  return LEGACY_COLOR_HEX.yellow
}

function normalizeSettings(raw) {
  const themeId = raw && typeof raw === 'object' && typeof raw.themeId === 'string' && THEME_BY_ID.has(raw.themeId) ? raw.themeId : DEFAULT_THEME_ID
  const shadows = raw && typeof raw === 'object' && typeof raw.shadows === 'boolean' ? raw.shadows : true
  const language = raw && typeof raw === 'object' && SUPPORTED_LANGUAGES.includes(raw.language) ? raw.language : 'zh'
  return { themeId, shadows, language }
}

function normalizeColorSlot(rawSlot, color, preferredThemeId) {
  const n = Number(rawSlot)
  if (Number.isInteger(n) && n >= 0 && n < COLOR_SLOT_COUNT) return n
  const inferred = colorSlotForHex(color, preferredThemeId)
  return inferred === null ? 0 : inferred
}

function normalizeRotation(raw) {
  const out = {}
  for (const theme of THEMES) {
    const n = raw && typeof raw === 'object' ? Number(raw[theme.id]) : NaN
    out[theme.id] = Number.isFinite(n) ? ((Math.trunc(n) % theme.colors.length) + theme.colors.length) % theme.colors.length : 0
  }
  return out
}

function extensionForImage(image) {
  return typeof image.file === 'string' && /^[A-Za-z0-9_-]{8,90}$/.test(image.file) ? image.file.split('.').pop() : MIME_EXT[image.mime]
}

function sniffImageMime(buf) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return 'image/png'
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg'
  if (buf.length >= 12 && buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp'
  if (buf.length >= 6 && (buf.subarray(0, 6).toString('latin1') === 'GIF87a' || buf.subarray(0, 6).toString('latin1') === 'GIF89a')) return 'image/gif'
  return undefined
}

/** Notes depend only on fields this normalizer understands. Unknown/corrupt rows are dropped. */
function normalizeStoredNote(raw, preferredThemeId) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || raw.id.trim() === '') return null
  const status = normalizeStatus(raw.status)
  const images = []
  for (const img of Array.isArray(raw.images) ? raw.images : []) {
    if (!img || typeof img !== 'object') continue
    if (typeof img.id !== 'string' || !/^[A-Za-z0-9_-]{6,90}$/.test(img.id)) continue
    const mime = MIME_EXT[img.mime] ? img.mime : undefined
    if (!mime) continue
    const ext = MIME_EXT[mime]
    images.push({
      id: img.id,
      mime,
      width: clampInt(img.width, 0, 0, 20000),
      height: clampInt(img.height, 0, 0, 20000),
      bytes: clampInt(img.bytes, 0, 0, MAX_IMAGE_BYTES),
      name: cleanName(img.name),
      file: `${img.id}.${ext}`,
    })
  }
  const createdAt = Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now()
  const updatedAt = Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : createdAt
  const hasRich = typeof raw.html === 'string' && raw.html !== ''
  const html = hasRich ? sanitizeRichHtml(raw.html) : htmlFromPlain(typeof raw.text === 'string' ? raw.text : '')
  const text = typeof raw.text === 'string' ? normalizeText(raw.text) : richHtmlToPlain(html)
  const rawHeight = raw.height
  const height = rawHeight !== null && rawHeight !== undefined && Number.isFinite(Number(rawHeight)) && Number(rawHeight) > 0
    ? clampInt(rawHeight, 0, MIN_NOTE_HEIGHT, MAX_NOTE_HEIGHT)
    : null
  const color = normalizeStoredColor(raw.color)
  return {
    id: raw.id,
    text,
    html,
    color,
    colorIndex: normalizeColorSlot(raw.colorSlot, color, preferredThemeId),
    images: images.slice(0, MAX_IMAGES_PER_NOTE),
    height,
    pinnedAt: clampInt(raw.pinnedAt, 0, 0, Number.MAX_SAFE_INTEGER),
    status,
    trashedFrom: status === 'trash' && (raw.trashedFrom === 'active' || raw.trashedFrom === 'archived') ? raw.trashedFrom : null,
    trashedAt: status === 'trash' ? clampInt(raw.trashedAt, 0, 0, Number.MAX_SAFE_INTEGER) : 0,
    createdAt,
    updatedAt,
  }
}

export class DeepStickyStore {
  constructor(options = {}) {
    this.dataDir = resolveBaseDir(options.config || {})
    this.notesFile = path.join(this.dataDir, 'notes.json')
    this.attachmentsDir = path.join(this.dataDir, 'attachments')
    this.now = typeof options.now === 'function' ? options.now : () => Date.now()
    this.idFactory = typeof options.idFactory === 'function' ? options.idFactory : () => randomUUID()
    this.state = null
    this._loading = null
    this._queue = Promise.resolve()
  }

  async load() {
    if (this.state) return this.state
    if (this._loading) return this._loading
    this._loading = (async () => {
      await fsp.mkdir(this.attachmentsDir, { recursive: true, mode: 0o700 })
      let raw = null
      try {
        raw = JSON.parse(await fsp.readFile(this.notesFile, 'utf8'))
      } catch (error) {
        if (error && error.code === 'ENOENT') {
          this.state = { version: SCHEMA_VERSION, rev: 0, settings: normalizeSettings(null), rotation: normalizeRotation(null), pinSeq: 0, notes: [] }
          return this.state
        }
        const backup = `${this.notesFile}.corrupt-${Date.now()}`
        try { await fsp.rename(this.notesFile, backup) } catch {}
        console.warn(`[deepsticky] could not read notes.json (${error && error.message ? error.message : error}); backed up to ${backup}`)
        this.state = { version: SCHEMA_VERSION, rev: 0, settings: normalizeSettings(null), rotation: normalizeRotation(null), pinSeq: 0, notes: [] }
        return this.state
      }
      const notes = []
      const seen = new Set()
      const previousThemeId = raw && raw.settings && typeof raw.settings.themeId === 'string' ? raw.settings.themeId : undefined
      for (const row of Array.isArray(raw && raw.notes) ? raw.notes : []) {
        const note = normalizeStoredNote(row, previousThemeId)
        if (!note || seen.has(note.id)) continue
        seen.add(note.id)
        notes.push(note)
      }
      const rev = Number.isFinite(Number(raw && raw.rev)) ? Number(raw.rev) : notes.length
      const maxPin = notes.reduce((max, note) => Math.max(max, note.pinnedAt || 0), 0)
      const pinSeq = Math.max(clampInt(raw && raw.pinSeq, 0, 0, Number.MAX_SAFE_INTEGER), maxPin)
      const settings = normalizeSettings(raw && raw.settings)
      const theme = themeById(settings.themeId)
      // v0.2 could leave notes in several palettes. v0.3 is global: adopt the
      // active theme at load, preserving each note's slot within the six.
      for (const note of notes) note.color = theme.colors[note.colorIndex]
      this.state = {
        version: SCHEMA_VERSION,
        rev,
        settings,
        rotation: normalizeRotation(raw && raw.rotation),
        pinSeq,
        notes,
      }
      return this.state
    })()
    try { return await this._loading } finally { this._loading = null }
  }

  _enqueue(task) {
    const next = this._queue.then(task)
    this._queue = next.then(() => undefined, () => undefined)
    return next
  }

  async _persist() {
    await fsp.mkdir(this.dataDir, { recursive: true, mode: 0o700 })
    await fsp.mkdir(this.attachmentsDir, { recursive: true, mode: 0o700 })
    const tmp = `${this.notesFile}.tmp-${process.pid}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    await fsp.writeFile(tmp, JSON.stringify(this.state, null, 2), { encoding: 'utf8', mode: 0o600 })
    await fsp.rename(tmp, this.notesFile)
  }

  async _mutate(fn) {
    return this._enqueue(async () => {
      const state = await this.load()
      const backup = structuredClone(state)
      try {
        const result = await fn(state)
        state.rev += 1
        await this._persist()
        return result
      } catch (error) {
        this.state = backup
        throw error
      }
    })
  }

  async _read() {
    await this._queue
    return this.load()
  }

  _noteIn(state, id) {
    if (typeof id !== 'string' || id.trim() === '') throw new DeepStickyError('note id is required')
    const note = state.notes.find((n) => n.id === id.trim())
    if (!note) throw new DeepStickyError(`note "${id}" was not found`, { code: 'not_found', status: 404 })
    return note
  }

  _plain(note) {
    const { trashedFrom, ...rest } = note
    return { ...rest, images: note.images.map((img) => ({ ...img })) }
  }

  _activeTheme(state) {
    return themeById(state.settings && state.settings.themeId)
  }

  /** Pinned first in the order they were pinned; unpinned newest-created first. */
  _sorted(state, view = 'active') {
    const wanted = SORTS[view] || 'active'
    return state.notes
      .filter((note) => note.status === wanted)
      .slice()
      .sort((a, b) => {
        const ap = a.pinnedAt > 0
        const bp = b.pinnedAt > 0
        if (ap && bp) return a.pinnedAt - b.pinnedAt || (b.createdAt - a.createdAt)
        if (ap !== bp) return ap ? -1 : 1
        return b.createdAt - a.createdAt || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0)
      })
  }

  /** Plain records in display order. No attachment bytes. */
  async list(view = 'active', limit = 20) {
    const state = await this._read()
    const cap = Math.max(1, Math.min(200, Number(limit) || 20))
    const sorted = this._sorted(state, view)
    return { rev: state.rev, total: sorted.length, notes: sorted.slice(0, cap).map((n) => this._plain(n)) }
  }

  async getRev() {
    return (await this._read()).rev
  }

  async get(id) {
    const state = await this._read()
    return this._plain(this._noteIn(state, id))
  }

  async getSettings() {
    const state = await this._read()
    return { ...state.settings }
  }

  fileForImage(image) {
    return path.join(this.attachmentsDir, image.file || `${image.id}.${MIME_EXT[image.mime]}`)
  }

  /** Add inline data URLs for the Web UI; never part of the JSON file on disk. */
  async hydrate(note) {
    const plain = this._plain(note)
    const images = []
    for (const img of plain.images) {
      try {
        const buf = await fsp.readFile(this.fileForImage(img))
        images.push({ ...img, dataUrl: `data:${img.mime};base64,${buf.toString('base64')}` })
      } catch {
        images.push({ ...img, missing: true })
      }
    }
    return { ...plain, images }
  }

  async listHydrated(view = 'active') {
    const state = await this._read()
    const notes = []
    for (const note of this._sorted(state, view)) notes.push(await this.hydrate(note))
    return { rev: state.rev, notes, settings: { ...state.settings } }
  }

  async create(input = {}) {
    const text = normalizeText(input.text ?? '')
    const html = htmlFromPlain(text)
    return this._mutate((state) => {
      const theme = this._activeTheme(state)
      let color
      let colorIndex
      if (input.color === undefined || input.color === null || input.color === '') {
        const index = state.rotation[theme.id] || 0
        color = theme.colors[index % theme.colors.length]
        colorIndex = index % theme.colors.length
        state.rotation[theme.id] = (index + 1) % theme.colors.length
      } else {
        color = normalizeThemeColor(input.color, theme)
        colorIndex = theme.colors.indexOf(color)
      }
      const now = this.now()
      const note = {
        id: this.idFactory(),
        text,
        html,
        color,
        colorIndex,
        images: [],
        height: null,
        pinnedAt: 0,
        status: 'active',
        trashedFrom: null,
        trashedAt: 0,
        createdAt: now,
        updatedAt: now,
      }
      state.notes.push(note)
      return this._plain(note)
    })
  }

  async update(id, patch = {}) {
    if (!patch || typeof patch !== 'object') throw new DeepStickyError('update payload must be an object')
    const hasText = hasOwn(patch, 'text')
    const hasHtml = hasOwn(patch, 'html')
    const hasColor = hasOwn(patch, 'color') && patch.color !== undefined
    const hasHeight = hasOwn(patch, 'height')
    let nextText
    let nextHtml
    if (hasHtml) {
      if (typeof patch.html !== 'string') throw new DeepStickyError('html must be a string')
      nextHtml = sanitizeRichHtml(patch.html)
      nextText = richHtmlToPlain(nextHtml)
    } else if (hasText) {
      if (typeof patch.text !== 'string') throw new DeepStickyError('text must be a string')
      nextText = normalizeText(patch.text)
      nextHtml = htmlFromPlain(nextText)
    }
    if (hasText && !hasHtml && nextText === undefined) throw new DeepStickyError('text must be a string')
    let rawColor
    if (hasColor) rawColor = patch.color
    let height
    if (hasHeight) {
      if (patch.height === null) height = null
      else {
        const n = Number(patch.height)
        if (!Number.isFinite(n)) throw new DeepStickyError('height must be a number of pixels or null')
        height = Math.max(MIN_NOTE_HEIGHT, Math.min(MAX_NOTE_HEIGHT, Math.round(n)))
      }
    }
    if (nextText === undefined && rawColor === undefined && !hasHeight) throw new DeepStickyError('nothing to update: provide text/html, color and/or height')
    return this._mutate((state) => {
      const note = this._noteIn(state, id)
      if (note.status === 'trash') throw new DeepStickyError('note is in Trash; restore it before editing', { code: 'in_trash', status: 409 })
      let changed = false
      if (nextText !== undefined && note.text !== nextText) { note.text = nextText; changed = true }
      if (nextHtml !== undefined && note.html !== nextHtml) { note.html = nextHtml; changed = true }
      if (rawColor !== undefined) {
        const color = normalizeThemeColor(rawColor, this._activeTheme(state))
        const colorIndex = this._activeTheme(state).colors.indexOf(color)
        if (note.color !== color || note.colorIndex !== colorIndex) { note.color = color; note.colorIndex = colorIndex; changed = true }
      }
      if (hasHeight && note.height !== height) { note.height = height; changed = true }
      if (changed) note.updatedAt = this.now()
      return this._plain(note)
    })
  }

  async updateSettings(patch = {}) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new DeepStickyError('settings payload must be an object')
    for (const key of Object.keys(patch)) {
      if (key !== 'themeId' && key !== 'shadows' && key !== 'language') throw new DeepStickyError(`unknown setting "${key}"`)
    }
    if (hasOwn(patch, 'themeId')) {
      if (typeof patch.themeId !== 'string' || !THEME_BY_ID.has(patch.themeId)) {
        throw new DeepStickyError(`unknown theme "${String(patch.themeId)}"; use one of ${THEMES.map((theme) => theme.id).join(', ')}`)
      }
    }
    if (hasOwn(patch, 'shadows') && typeof patch.shadows !== 'boolean') throw new DeepStickyError('shadows must be true or false')
    if (hasOwn(patch, 'language') && !SUPPORTED_LANGUAGES.includes(patch.language)) {
      throw new DeepStickyError(`unknown language "${String(patch.language)}"; use one of ${SUPPORTED_LANGUAGES.join(', ')}`)
    }
    if (!hasOwn(patch, 'themeId') && !hasOwn(patch, 'shadows') && !hasOwn(patch, 'language')) throw new DeepStickyError('nothing to update: provide themeId, shadows and/or language')
    return this._mutate((state) => {
      const next = { ...state.settings }
      if (hasOwn(patch, 'themeId')) next.themeId = patch.themeId
      if (hasOwn(patch, 'shadows')) next.shadows = patch.shadows
      if (hasOwn(patch, 'language')) next.language = patch.language
      state.settings = next
      let recolored = 0
      if (hasOwn(patch, 'themeId')) {
        const theme = themeById(next.themeId)
        for (const note of state.notes) {
          const color = theme.colors[note.colorIndex]
          if (note.color !== color) { note.color = color; recolored += 1 }
        }
      }
      return {
        ...next,
        rotation: { ...state.rotation },
        recolored,
        notes: this._sorted(state, 'active').map((note) => this._plain(note)),
      }
    })
  }

  async setPinned(id, pinned) {
    if (typeof pinned !== 'boolean') throw new DeepStickyError('pinned must be true or false')
    return this._mutate((state) => {
      const note = this._noteIn(state, id)
      if (note.status === 'trash') throw new DeepStickyError('note is in Trash; restore it before pinning', { code: 'in_trash', status: 409 })
      if (pinned) {
        if (!(note.pinnedAt > 0)) {
          state.pinSeq = (state.pinSeq || 0) + 1
          note.pinnedAt = state.pinSeq
        }
      } else if (note.pinnedAt > 0) {
        note.pinnedAt = 0
      }
      return this._plain(note)
    })
  }

  _decodeImage(input) {
    if (!input || typeof input !== 'object') throw new DeepStickyError('each image must be an object')
    let data = typeof input.dataBase64 === 'string' ? input.dataBase64 : typeof input.dataUrl === 'string' ? input.dataUrl : ''
    if (!data) throw new DeepStickyError('image data is missing')
    const comma = data.indexOf(',')
    if (comma >= 0) data = data.slice(comma + 1)
    data = data.replace(/\s+/g, '')
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new DeepStickyError('image data is not valid base64')
    const buf = Buffer.from(data, 'base64')
    if (buf.length === 0) throw new DeepStickyError('image data is empty')
    if (buf.length > MAX_IMAGE_BYTES) throw new DeepStickyError(`image is too large (${buf.length} bytes; limit ${MAX_IMAGE_BYTES})`, { code: 'too_large', status: 413 })
    const sniffed = sniffImageMime(buf)
    if (!sniffed) throw new DeepStickyError('unsupported or damaged image; use PNG, JPEG, WebP or GIF')
    let declared = typeof input.mime === 'string' ? input.mime.toLowerCase() : sniffed
    declared = MIME_ALIASES[declared] || declared
    if (declared !== sniffed) throw new DeepStickyError(`image content is ${sniffed}, not ${declared}`)
    const id = this.idFactory()
    return {
      ref: {
        id,
        mime: sniffed,
        width: clampInt(input.width, 0, 0, 20000),
        height: clampInt(input.height, 0, 0, 20000),
        bytes: buf.length,
        name: cleanName(input.name),
        file: `${id}.${MIME_EXT[sniffed]}`,
      },
      buf,
    }
  }

  async addImages(id, inputs = []) {
    if (!Array.isArray(inputs) || inputs.length === 0) throw new DeepStickyError('provide one or more pasted images')
    if (inputs.length > MAX_IMAGES_PER_NOTE) throw new DeepStickyError(`too many images at once (limit ${MAX_IMAGES_PER_NOTE})`, { code: 'too_large', status: 413 })
    const written = []
    try {
      return await this._mutate(async (state) => {
        const note = this._noteIn(state, id)
        if (note.status === 'trash') throw new DeepStickyError('note is in Trash; restore it before adding images', { code: 'in_trash', status: 409 })
        if (note.images.length + inputs.length > MAX_IMAGES_PER_NOTE) throw new DeepStickyError(`a note holds at most ${MAX_IMAGES_PER_NOTE} images`, { code: 'too_large', status: 413 })
        const decoded = inputs.map((input) => this._decodeImage(input))
        await fsp.mkdir(this.attachmentsDir, { recursive: true, mode: 0o700 })
        for (const item of decoded) {
          const file = path.join(this.attachmentsDir, item.ref.file)
          await fsp.writeFile(file, item.buf, { mode: 0o600 })
          written.push(file)
          note.images.push(item.ref)
        }
        note.updatedAt = this.now()
        return this._plain(note)
      })
    } catch (error) {
      for (const file of written) fsp.unlink(file).catch(() => {})
      throw error
    }
  }

  async trash(id) {
    return this._mutate((state) => {
      const note = this._noteIn(state, id)
      if (note.status === 'trash') throw new DeepStickyError('note is already in Trash', { code: 'conflict', status: 409 })
      note.trashedFrom = note.status
      note.status = 'trash'
      note.trashedAt = this.now()
      return this._plain(note)
    })
  }

  async restore(id) {
    return this._mutate((state) => {
      const note = this._noteIn(state, id)
      if (note.status !== 'trash') throw new DeepStickyError('note is not in Trash', { code: 'conflict', status: 409 })
      note.status = note.trashedFrom === 'archived' ? 'archived' : 'active'
      note.trashedFrom = null
      note.trashedAt = 0
      return this._plain(note)
    })
  }

  async archive(id) {
    return this._mutate((state) => {
      const note = this._noteIn(state, id)
      if (note.status !== 'active') throw new DeepStickyError('only an active note can be archived', { code: 'conflict', status: 409 })
      note.status = 'archived'
      return this._plain(note)
    })
  }

  async unarchive(id) {
    return this._mutate((state) => {
      const note = this._noteIn(state, id)
      if (note.status !== 'archived') throw new DeepStickyError('only an archived note can be unarchived', { code: 'conflict', status: 409 })
      note.status = 'active'
      return this._plain(note)
    })
  }
}

export function createStore(config = {}) {
  return new DeepStickyStore({ config })
}

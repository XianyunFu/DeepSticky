/**
 * DeepSticky Host half.
 *
 * Owns the global notebook on disk and exposes one set of operations to two
 * callers: the right-sidebar Web UI through authenticated `/api/deepsticky/*`
 * fetch routes, and the model through `deepsticky_*` tools.
 */
import { THEMES, DeepStickyError, createStore, themeById } from './lib/store.js'

export const name = 'deepsticky'
export const inject = ['connection', 'tools']

const API = '/api/deepsticky'

function json(value, status = 200) {
  return Response.json(value, { status, headers: { 'cache-control': 'no-store' } })
}

function failure(error) {
  if (error instanceof DeepStickyError) return json({ ok: false, code: error.code, error: error.message }, error.status)
  console.warn('[deepsticky] request failed:', error && error.message ? error.message : error)
  return json({ ok: false, code: 'internal', error: 'DeepSticky could not complete that operation.' }, 500)
}

async function readBody(request) {
  try {
    const body = await request.json()
    if (body && typeof body === 'object' && !Array.isArray(body)) return body
  } catch {}
  return {}
}

function route(path, fetch) {
  return { path: `${API}/${path}`, methods: ['POST'], requestBody: 'buffered', fetch }
}

function stamp(ms) {
  try { return new Date(ms).toISOString() } catch { return String(ms) }
}

function preview(text, max = 90) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim()
  if (!flat) return '(no text)'
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

function toolNoteLine(note, index) {
  const imgs = note.images.length > 0 ? ` · ${note.images.length} image${note.images.length === 1 ? '' : 's'}` : ''
  const pinned = note.pinnedAt > 0 ? '[pinned] ' : ''
  return `${index + 1}. ${pinned}[${note.id}] ${note.color} · ${stamp(note.updatedAt)}${imgs}\n   ${preview(note.text)}`
}

function renderList(view, result) {
  if (result.notes.length === 0) return `DeepSticky · ${view}: no notes${view === 'active' ? '. The sticky board is empty.' : '.'}`
  const head = `DeepSticky · ${view}: ${result.notes.length} of ${result.total} note${result.total === 1 ? '' : 's'} (pinned first in pin order, then newest created)`
  return `${head}\n${result.notes.map(toolNoteLine).join('\n')}`
}

function renderNote(note, store, settings) {
  const theme = themeById(settings && settings.themeId)
  const styles = []
  if (/<b>/.test(note.html)) styles.push('bold')
  if (/<mark>/.test(note.html)) styles.push('highlight')
  const lines = [
    `DeepSticky note ${note.id}`,
    `status: ${note.status}${note.pinnedAt > 0 ? ` · pinned (#${note.pinnedAt})` : ''}`,
    `color: ${note.color} · current theme: ${theme.name} (${theme.id})`,
    `height: ${note.height === null ? 'auto' : `${note.height}px`}`,
    `formatting: ${styles.length ? styles.join(', ') : 'plain'}`,
    `created: ${stamp(note.createdAt)}`,
    `updated: ${stamp(note.updatedAt)}`,
    `images: ${note.images.length}`,
  ]
  for (const img of note.images) {
    lines.push(`  - ${store.fileForImage(img)}  [${img.mime}, ${img.width}×${img.height}, ${img.bytes} bytes]${img.name ? `  name: ${img.name}` : ''}`)
  }
  lines.push('text:', '<<<', note.text === '' ? '(empty)' : note.text, '>>>')
  return lines.join('\n')
}

export function apply(ctx, config = {}) {
  const store = createStore(config)

  ctx.effect(() => {
    const disposers = []
    const track = (fn, label) => {
      try {
        const d = fn()
        if (typeof d === 'function') disposers.push(d)
      } catch (error) {
        console.warn(`[deepsticky] ${label} rejected: ${error && error.message ? error.message : error}`)
      }
    }

    // ----- Web UI transport -------------------------------------------------
    const registerRoute = (spec) => track(() => ctx.connection.fetch.register(spec), `route ${spec.path}`)

    registerRoute(route('state', async () => {
      try {
        const { rev, notes, settings } = await store.listHydrated('active')
        return json({ ok: true, rev, settings, notes })
      } catch (error) { return failure(error) }
    }))

    registerRoute(route('rev', async () => {
      try { return json({ ok: true, rev: await store.getRev() }) } catch (error) { return failure(error) }
    }))

    registerRoute(route('create', async (request) => {
      try {
        const body = await readBody(request)
        const note = await store.create({ text: typeof body.text === 'string' ? body.text : '', color: body.color })
        return json({ ok: true, rev: await store.getRev(), note: await store.hydrate(note), settings: await store.getSettings() })
      } catch (error) { return failure(error) }
    }))

    registerRoute(route('update', async (request) => {
      try {
        const body = await readBody(request)
        const patch = {}
        for (const key of ['text', 'html', 'color', 'height']) if (Object.prototype.hasOwnProperty.call(body, key)) patch[key] = body[key]
        const note = await store.update(body.id, patch)
        return json({
          ok: true, rev: await store.getRev(), updatedAt: note.updatedAt, text: note.text, html: note.html,
          color: note.color, colorIndex: note.colorIndex, height: note.height, pinnedAt: note.pinnedAt,
        })
      } catch (error) { return failure(error) }
    }))

    registerRoute(route('settings', async (request) => {
      try {
        const body = await readBody(request)
        const patch = {}
        if (Object.prototype.hasOwnProperty.call(body, 'themeId')) patch.themeId = body.themeId
        if (Object.prototype.hasOwnProperty.call(body, 'shadows')) patch.shadows = body.shadows
        if (Object.prototype.hasOwnProperty.call(body, 'language')) patch.language = body.language
        const result = await store.updateSettings(patch)
        // Settings can recolour notes that carry pasted images. Return the same
        // hydrated shape as /state so the panel never replaces live data URLs
        // with metadata-only image refs (which would flash "image missing").
        const hydratedNotes = await Promise.all(result.notes.map((note) => store.hydrate(note)))
        return json({
          ok: true, rev: await store.getRev(),
          settings: { themeId: result.themeId, shadows: result.shadows, language: result.language },
          recolored: result.recolored,
          notes: hydratedNotes,
        })
      } catch (error) { return failure(error) }
    }))

    registerRoute(route('pin', async (request) => {
      try {
        const body = await readBody(request)
        const note = await store.setPinned(body.id, body.pinned)
        return json({ ok: true, rev: await store.getRev(), pinnedAt: note.pinnedAt, updatedAt: note.updatedAt, color: note.color })
      } catch (error) { return failure(error) }
    }))

    registerRoute(route('addImages', async (request) => {
      try {
        const body = await readBody(request)
        const note = await store.addImages(body.id, body.images)
        return json({ ok: true, rev: await store.getRev(), note: await store.hydrate(note) })
      } catch (error) { return failure(error) }
    }))

    registerRoute(route('trash', async (request) => {
      try {
        const body = await readBody(request)
        const note = await store.trash(body.id)
        return json({ ok: true, rev: await store.getRev(), note })
      } catch (error) { return failure(error) }
    }))

    registerRoute(route('restore', async (request) => {
      try {
        const body = await readBody(request)
        const note = await store.restore(body.id)
        return json({ ok: true, rev: await store.getRev(), note: await store.hydrate(note) })
      } catch (error) { return failure(error) }
    }))

    // ----- Agent tools ------------------------------------------------------
    const output = { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] }
    const registerTool = (definition) => track(() => ctx.tools.register({ ...definition, output }), `tool ${definition.name}`)
    const location = { type: 'string', description: 'Exact DeepSticky note id (get it from deepsticky_list or deepsticky_search).', required: true }
    const colorParam = { type: 'string', description: 'Optional paper colour as a #RRGGBB hex from the current theme (e.g. #FFE066). Omit to rotate to the next theme colour.' }
    const viewParam = { type: 'string', enum: ['active', 'archive', 'trash'], description: 'Which notebook view to list. Defaults to active.' }
    const limitParam = { type: 'number', description: 'Maximum rows to return (1–100, default 20).' }

    registerTool({
      name: 'deepsticky_list',
      description: 'List DeepSticky notes from the global notebook shown in the DSH right sidebar. Notes persist across conversations. Pinned notes come first in pin order, then newest created. Returns ids, colours, update times and text previews.',
      parameters: { view: viewParam, limit: limitParam },
      async execute(args = {}) {
        try {
          const view = ['active', 'archive', 'trash'].includes(args.view) ? args.view : 'active'
          const res = await store.list(view, args.limit ?? 20)
          return renderList(view, res)
        } catch (error) { return `DeepSticky error: ${error.message}` }
      },
    })

    registerTool({
      name: 'deepsticky_read',
      description: 'Read one DeepSticky note in full: plain text, colour, pinned/height state, formatting flags, timestamps, and local paths of pasted images.',
      parameters: { id: location },
      async execute(args = {}) {
        try { return renderNote(await store.get(args.id), store, await store.getSettings()) } catch (error) { return `DeepSticky error: ${error.message}` }
      },
    })

    registerTool({
      name: 'deepsticky_search',
      description: 'Search DeepSticky note plain text for a word or phrase (case-insensitive). Returns matching ids with previews; follow up with deepsticky_read for the full text.',
      parameters: {
        query: { type: 'string', required: true, description: 'Text to find inside note bodies.' },
        view: viewParam,
        limit: limitParam,
      },
      async execute(args = {}) {
        try {
          const query = String(args.query ?? '').trim()
          if (!query) return 'DeepSticky error: query is required.'
          const view = ['active', 'archive', 'trash'].includes(args.view) ? args.view : 'active'
          const cap = Math.max(1, Math.min(100, Number(args.limit) || 20))
          const res = await store.list(view, 10_000)
          const needle = query.toLowerCase()
          const hits = res.notes.filter((note) => note.text.toLowerCase().includes(needle))
          const shown = hits.slice(0, cap)
          if (shown.length === 0) return `DeepSticky · ${view}: no notes matched “${query}”.`
          return `DeepSticky · ${view}: ${shown.length} of ${hits.length} match(es) for “${query}”\n${shown.map(toolNoteLine).join('\n')}`
        } catch (error) { return `DeepSticky error: ${error.message}` }
      },
    })

    registerTool({
      name: 'deepsticky_add',
      description: 'Add a new text note to the DSH right-sidebar DeepSticky board. Without a colour it takes the next colour in the current theme rotation. Returns the new note id.',
      parameters: {
        text: { type: 'string', required: true, description: 'Note body. Line breaks are preserved. Plain text only; emphasis is added in the panel.' },
        color: colorParam,
      },
      async execute(args = {}) {
        try {
          const text = typeof args.text === 'string' ? args.text : ''
          if (text.trim() === '') return 'DeepSticky error: text is required.'
          const note = await store.create({ text, color: args.color })
          return `Created DeepSticky note ${note.id} (${note.color}).\n${renderNote(note, store, await store.getSettings())}`
        } catch (error) { return `DeepSticky error: ${error.message}` }
      },
    })

    registerTool({
      name: 'deepsticky_update',
      description: 'Edit the text and/or paper colour of an existing DeepSticky note. Supplying text replaces the body as plain text (clears bold/highlight); omit text to keep formatting. Omitted fields stay unchanged.',
      parameters: { id: location, text: { type: 'string', description: 'Replacement plain-text body (full replacement, not append).' }, color: colorParam },
      async execute(args = {}) {
        try {
          const patch = {}
          if (Object.prototype.hasOwnProperty.call(args, 'text')) patch.text = args.text
          if (Object.prototype.hasOwnProperty.call(args, 'color')) patch.color = args.color
          if (Object.keys(patch).length === 0) return 'DeepSticky error: provide text and/or color to update.'
          const note = await store.update(args.id, patch)
          return `Updated DeepSticky note ${note.id} (${note.color}).\n${renderNote(note, store, await store.getSettings())}`
        } catch (error) { return `DeepSticky error: ${error.message}` }
      },
    })

    registerTool({
      name: 'deepsticky_pin',
      description: 'Pin a DeepSticky note to the top of the active board. Multiple pins stay in the order they were pinned; pinning an already-pinned note keeps its place.',
      parameters: { id: location },
      async execute(args = {}) {
        try {
          const note = await store.setPinned(args.id, true)
          return `Pinned DeepSticky note ${note.id} (#${note.pinnedAt}).\n${renderNote(note, store, await store.getSettings())}`
        } catch (error) { return `DeepSticky error: ${error.message}` }
      },
    })
    registerTool({
      name: 'deepsticky_unpin',
      description: 'Unpin a DeepSticky note so it returns to the ordinary newest-created order below the pinned notes.',
      parameters: { id: location },
      async execute(args = {}) {
        try {
          const note = await store.setPinned(args.id, false)
          return `Unpinned DeepSticky note ${note.id}.\n${renderNote(note, store, await store.getSettings())}`
        } catch (error) { return `DeepSticky error: ${error.message}` }
      },
    })

    const simpleOp = (op, description, success) => registerTool({
      name: `deepsticky_${op}`,
      description,
      parameters: { id: location },
      async execute(args = {}) {
        try {
          const note = await store[op](args.id)
          return `${success} ${note.id}.\n${renderNote(note, store, await store.getSettings())}`
        } catch (error) { return `DeepSticky error: ${error.message}` }
      },
    })
    simpleOp('archive', 'Archive an active DeepSticky note. It leaves the sticky board but stays readable and restorable with deepsticky_unarchive.', 'Archived DeepSticky note')
    simpleOp('unarchive', 'Move an archived DeepSticky note back to the active sticky board.', 'Unarchived DeepSticky note')
    simpleOp('trash', 'Move a DeepSticky note to Trash (soft delete). It leaves the sticky board and can be restored with deepsticky_restore.', 'Moved DeepSticky note to Trash:')
    simpleOp('restore', 'Restore a DeepSticky note from Trash back to where it was.', 'Restored DeepSticky note')

    return () => {
      for (const d of disposers.reverse()) { try { d() } catch {} }
    }
  }, 'deepsticky: routes and tools')
}

export { THEMES }

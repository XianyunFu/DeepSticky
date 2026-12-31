import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { apply } from '../index.js'

const dir = await mkdtemp(path.join(os.tmpdir(), 'deepsticky-host-'))
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
try {
  const routes = new Map()
  const tools = new Map()
  const ctx = {
    effect(fn) { fn() },
    connection: { fetch: { register(spec) { routes.set(spec.path, spec); return () => routes.delete(spec.path) } } },
    tools: { register(def) { tools.set(def.name, def); return () => tools.delete(def.name) } },
  }
  apply(ctx, { dataDir: dir })
  const call = async (name, body = {}) => {
    const route = routes.get('/api/deepsticky/' + name)
    assert.ok(route, 'route registered: ' + name)
    const request = new Request('http://deepsticky.local/api/deepsticky/' + name, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    })
    const response = await route.fetch(request)
    return { status: response.status, data: await response.json() }
  }

  const created = await call('create', { text: 'photo note' })
  assert.equal(created.status, 200)
  const id = created.data.note.id
  const added = await call('addImages', { id, images: [{ mime: 'image/png', width: 1, height: 1, name: 'pixel.png', dataUrl: 'data:image/png;base64,' + png }] })
  assert.equal(added.status, 200)
  assert.equal(added.data.note.images.length, 1)
  const originalDataUrl = added.data.note.images[0].dataUrl
  assert.ok(originalDataUrl.startsWith('data:image/png;base64,'))

  // Regression: settings used to return metadata-only notes. The client
  // replaced live image data URLs with those refs, flashing "image missing"
  // until a later revision poll restored hydration. Every settings response
  // that carries notes must keep embedded image data intact.
  for (const patch of [{ themeId: 'deepsea' }, { themeId: 'sakura', language: 'en' }, { shadows: false }, { themeId: 'gray', shadows: true, language: 'zh' }]) {
    const changed = await call('settings', patch)
    assert.equal(changed.status, 200)
    assert.equal(changed.data.ok, true)
    const note = changed.data.notes.find((row) => row.id === id)
    assert.ok(note, 'note present in settings response')
    assert.equal(note.images.length, 1)
    assert.equal(note.images[0].dataUrl, originalDataUrl, 'settings response keeps hydrated image data')
    assert.equal(note.images[0].missing, undefined)
    assert.equal(note.color, changed.data.settings.themeId === 'deepsea' ? '#1B3A5F'
      : changed.data.settings.themeId === 'sakura' ? '#FFD6E0'
        : changed.data.settings.themeId === 'gray' ? '#343A40' : '#FFE066')
    assert.equal(note.colorIndex, 0)
    assert.equal(note.text, 'photo note')
  }

  const state = await call('state')
  assert.equal(state.data.notes.find((row) => row.id === id).images[0].dataUrl, originalDataUrl)
  const read = await tools.get('deepsticky_read').execute({ id })
  assert.match(read, /images: 1/)
  assert.match(read, /image\/png/)
  console.log('DeepSticky host route tests passed')
} finally {
  await rm(dir, { recursive: true, force: true })
}

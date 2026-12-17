import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { Vector3, Quaternion, Euler } from 'three'
import { unpack, pack, motions } from '../retarget/glb.js'
import { adapter, resolve, matrices } from '../retarget/adapter.js'
const glb = (p) => unpack(fs.readFileSync(p))
const source = glb('library/hands.glb'),
  neutral = glb('library/neutral.glb')
const list = JSON.parse(fs.readFileSync('library/catalog.json')).takes
const all = motions(source),
  q = () => new Quaternion()
const same = (a, b) => assert.ok(a.clone().normalize().angleTo(b.clone().normalize()) < 1.5e-6)
test('64 actions, both sides, independent wrist layers and aligned event times', () => {
  assert.equal(list.length, 64)
  assert.equal(all.size, list.length * 4)
  assert.equal(new Set(list.map((x) => x.id)).size, list.length)
  for (const m of list) {
    assert.ok(m.events.length && m.events.every((e) => e.frame >= 0 && e.frame < m.frames))
    assert.ok(m.contacts.every((w) => w.first >= 0 && w.first <= w.last && w.last < m.frames))
    if (m.partner) {
      const p = list.find((k) => k.id === m.partner)
      assert.equal(p.partner, m.id)
      assert.equal(p.frames, m.frames)
    }
    for (const layer of [m.handClips, m.wristClips]) {
      const n = layer === m.handClips ? 15 : 1
      const a = all.get(layer.l).keys,
        b = all.get(layer.r).keys
      assert.equal(a.length, n)
      assert.equal(b.length, n)
      assert.equal(new Set(a.map((x) => x.node)).size, n)
      for (const [k, t] of a.entries()) {
        const name = source.doc.nodes[t.node].name
        assert.equal(name.startsWith('hand_'), n === 1)
        assert.equal(name.slice(0, -1) + 'r', source.doc.nodes[b[k].node].name)
        assert.equal(t.times.length, m.frames)
        const l = q(),
          r = q(),
          prev = q()
        for (let i = 0; i < m.frames; i++) {
          assert.ok(Math.abs(t.times[i] - i / 60) < 0.000001)
          assert.equal(t.times[i], b[k].times[i])
          l.fromArray(t.values, i * 4)
          r.fromArray(b[k].values, i * 4)
          assert.ok(Math.abs(l.length() - 1) < 1e-6 && Math.abs(r.length() - 1) < 1e-6)
          if (i) assert.ok(l.dot(prev) > 0)
          prev.copy(l)
          same(l.set(-l.x, -l.y, l.z, l.w), r)
        }
        if (m.loop) same(q().fromArray(t.values), q().fromArray(t.values, t.values.length - 4))
      }
    }
  }
})
test('round-trip extraction preserves the reference skin, native channels and wrist', () => {
  for (const s of 'lr') {
    const dst = adapter(source, neutral, s)
    const takes = list.map((m) => dst.track(m.handClips[s], true))
    const read = unpack(pack(source, takes))
    assert.deepEqual(read.doc.skins, neutral.doc.skins)
    assert.deepEqual(read.doc.nodes, JSON.parse(JSON.stringify(neutral.doc.nodes)))
    for (const [k, t] of motions(read)) {
      const n = k.replace(/_with_wrist$/, '')
      const inputs = all.get(n).keys.concat(all.get(n + '_wrist').keys)
      assert.equal(t.keys.length, 16)
      for (const { node, values } of t.keys) {
        const orig = inputs.find((x) => x.node === node).values
        for (let i = 0; i < values.length; i += 4) same(q().fromArray(orig, i), q().fromArray(values, i))
      }
    }
  }
  assert.ok(pack(source, []).length < 2400000)
})
test('joint roll, arbitrary names and a static intermediate joint survive mapping', () => {
  const dest = { doc: structuredClone(neutral.doc), bin: neutral.bin }
  const nodes = dest.doc.nodes,
    map = {},
    offset = {}
  for (const j of resolve(neutral, 'r').map) {
    const node = nodes[j],
      angle = 0.041 * j
    const turn = q().setFromEuler(new Euler(angle, -angle * 0.59, angle * 0.25))
    offset[j] = turn
    map[node.name] = node.name = 'Joint ' + j
    node.rotation = q().fromArray(node.rotation).multiply(turn).toArray()
    for (const i of node.children || []) {
      const child = nodes[i],
        undo = turn.clone().invert()
      child.rotation = undo.clone().multiply(q().fromArray(child.rotation)).toArray()
      child.translation = new Vector3().fromArray(child.translation).applyQuaternion(undo).toArray()
    }
  }
  const ref = resolve(neutral, 'r').map
  const root = nodes[ref[0]],
    first = ref[1]
  root.children = root.children.map((i) =>
    i === first ? nodes.push({ name: 'Spacer', children: [i] }) - 1 : i
  )
  assert.throws(() => resolve(dest, 'r'), /Unmapped/)
  const fit = adapter(source, dest, 'r', { map, fit: false })
  const clip = fit.track('TwistCap_r', true)
  const base = { doc: structuredClone(neutral.doc) }
  for (const t of [0, 63, 122, 180]) {
    for (const k of clip.keys)
      nodes[k.node].rotation = q()
        .fromArray(k.values, 4 * t)
        .toArray()
    for (const key of ['TwistCap_r', 'TwistCap_r_wrist'])
      for (const k of all.get(key).keys)
        base.doc.nodes[k.node].rotation = q()
          .fromArray(k.values, 4 * t)
          .toArray()
    const a = matrices(base),
      b = matrices(dest)
    for (const j of ref) {
      assert.ok(a[j].position.distanceTo(b[j].position) < 2e-6)
      same(a[j].rotation.multiply(offset[j]), b[j].rotation)
    }
  }
})
test('a sequence places Close at 108 and retargets the full schedule', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'handcraft-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const file = path.join(tmp, 'linked.glb'),
    out = path.join(tmp, 'mapped.glb')
  const compose = (plan) =>
    execFileSync('python3', ['-B', 'tools/compose.py', plan, '--out', file], { stdio: 'pipe' })
  compose('examples/recover.json')
  execFileSync(process.execPath, [
    'tools/retarget.mjs',
    '--sequence',
    file,
    '--target',
    'library/neutral.glb',
    '--out',
    out
  ])
  for (const p of [file, out]) {
    const [c] = [...motions(glb(p)).values()]
    assert.equal(c.keys.length, 15)
    assert.equal(c.keys[0].times.length, 505)
    const m = c.extra,
      evt = m.events.find((e) => e.label === 'Close' && e.part === 0)
    assert.equal(m.startOnHost, 46)
    assert.equal(evt.frame, 62)
    assert.equal(m.startOnHost + evt.frame, 108)
    assert.deepEqual(
      m.parts.map((z) => z.start),
      [0, 90, 234, 300, 399]
    )
  }
  const bad = path.join(tmp, 'bad.json')
  fs.writeFileSync(bad, JSON.stringify({ name: 'Bad', side: 'l', sequence: ['TakeHold', 'Tap'] }))
  assert.throws(() => compose(bad), /Expected/)
})
test('unsafe or incompatible inputs fail with an explicit message', () => {
  const d = { doc: structuredClone(neutral.doc), bin: neutral.bin }
  const map = resolve(d, 'l').map
  assert.throws(() => resolve(d, 'l', { thumb_01_l: map[1] }), /twice/)
  d.doc.nodes[map[2]].scale = [1, 0.5, 1]
  assert.throws(() => resolve(d, 'l'), /scale/)
  d.doc.images = [{ uri: 'remote-image.jpg' }]
  assert.throws(() => unpack(pack(d, [])), /Embed/)
  assert.throws(() => unpack(new Uint8Array(14)), /binary/)
})

test('browser and Python compose the same 505-frame hand motion and contact schedule', async (t) => {
  const { sequence } = await import('../preview/sequence.js')
  const props = JSON.parse(fs.readFileSync('library/objects.json'))
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'handcraft-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const candidate = path.join(tmp, 'catch.glb')
  execFileSync('python3', ['-B', 'tools/compose.py', 'examples/recover.json', '--out', candidate], {
    stdio: 'pipe'
  })
  const solo = [...motions(glb(candidate)).values()][0]
  const { item, bank, prop } = sequence(source, { takes: list, rate: 60 }, props)
  const combined = motions(bank).get(item.handClips.r)
  assert.equal(prop.path.length, 505)
  assert.deepEqual(item.events, solo.extra.events)
  assert.deepEqual(item.contacts, solo.extra.contacts)
  assert.equal(item.startOnHost, solo.extra.startOnHost)
  for (const track of combined.keys) {
    const c = solo.keys.find((t) => t.node === track.node)
    assert.deepEqual(track.values, c.values)
    assert.deepEqual(track.times, c.times)
  }
})

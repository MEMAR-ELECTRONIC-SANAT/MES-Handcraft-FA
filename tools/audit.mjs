import assert from 'node:assert/strict'
import { player, takes, props, sample } from './runtime.mjs'
import { contactWindows, gaps, shape, nearestTips, fingertip } from './contacts.mjs'
const { min, max } = Math
let tests = 0,
  frames = 0,
  subframes = 0,
  count = 0,
  largest = 0,
  deepest = 0,
  pinches = 0,
  ropeGap = 0
for (const { m, hand, name } of takes(process.argv.slice(2))) {
  const { id } = m,
    a = player.actors[hand],
    def = props[id]
  let low = [Infinity],
    high = [-Infinity],
    angle = 0
  const last = new Map()
  count++
  const contacts = contactWindows(m, def)
  const step = ['rope', 'line'].includes(def?.style) ? 0.25 : 1
  for (let f = 0; f <= m.frames - 1; f += step) {
    sample(f)
    if (Number.isInteger(f)) frames++
    else subframes++
    for (const actor of Object.values(player.actors)) {
      if (!actor.shell.visible) continue
      actor.fore.traverse((b) => {
        if (!b.isBone) return
        assert(b.matrixWorld.elements.every(Number.isFinite), name + ' ' + f + ' ' + b.name)
        if (!Number.isInteger(f)) return
        if (last.has(b)) angle = max(angle, b.quaternion.angleTo(last.get(b)))
        else last.set(b, b.quaternion.clone())
        last.get(b).copy(b.quaternion)
      })
    }
    if (!def) {
      const key = fingertip(id, f)
      if (key != null) {
        const { gap } = nearestTips(a.tips[4], a.tips[key])
        if (gap > high[0]) high = [gap, f, key]
        if (gap < low[0]) low = [gap, f, key]
        pinches++
      }
      continue
    }
    function check(node, object, contacts) {
      const g = gaps(hand, shape(node, object, (hand === 'r' ? 1 : -1) * (id === 'FollowLine' ? -1 : 1)))
      for (const [key, n] of Object.entries(g)) if (n < low[0]) low = [n, f, key]
      for (const { digit, first, last } of contacts ?? []) {
        if (f < first || f > last) continue
        assert(Number.isFinite(g[digit]), name + ' ' + digit)
        tests++
        if (g[digit] > high[0]) high = [g[digit], f, digit]
      }
      if (process.env.DETAIL && hand === 'r' && f % Number(process.env.DETAIL) === 0)
        console.log(
          id,
          f,
          ...['index', 'middle', 'ring', 'pinky', 'thumb', 'hand'].map((k) => g[k].toFixed(2))
        )
    }
    const o = a.extras.get(id)
    const node =
      o.holder.visible || def.style === 'line'
        ? o.node
        : player.actors[hand === 'r' ? 'l' : 'r'].extras.get(m.partner).node
    check(node, def, contacts)
    if (m.prop.partContacts) check(o.holder.children[1], def.parts[0], m.prop.partContacts)
  }
  const format = ([n, f, d]) => n.toFixed(3) + '@' + f + '-' + d
  largest = max(largest, high[0])
  deepest = min(deepest, low[0])
  if (['line', 'rope'].includes(def?.style)) ropeGap = max(ropeGap, high[0])
  if (hand === 'r' || process.env.BOTH)
    console.log(
      name,
      high[0] > -Infinity ? format(low) + ' / ' + format(high) : '-',
      ((angle * 180) / Math.PI).toFixed(1) + '°'
    )
}
console.log({ count, frames, subframes, tests, pinches, largest, deepest, ropeGap })
assert(largest < 0.4 && deepest > -0.15 && ropeGap < 0.12)

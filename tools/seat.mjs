import fs from 'node:fs'
import { player, takes, props, sample } from './runtime.mjs'
import { samples, shape, fingertip, nearestTips } from './contacts.mjs'
import { T, v } from '../preview/studio.js'
import { load } from '../preview/contact.js'

const result = {},
  digits = ['index', 'middle', 'ring', 'pinky', 'thumb']
const temp = v(),
  spot = v(),
  world = v(),
  axis = v(),
  grad = v(),
  point = v()
const matrix = new T.Matrix4()
const inv = new T.Quaternion(),
  q = new T.Quaternion()
function solve(bone, chunks, [view, distance], blend, target) {
  const base = bone.quaternion.clone()
  const pivot = bone.getWorldPosition(v())
  const value = (p) => distance(temp.copy(p).applyMatrix4(view))
  let wanted
  for (let i = 0; i < 6; i++) {
    let best = Infinity
    for (const { bone: b, pts } of chunks) {
      matrix.multiplyMatrices(view, b.matrixWorld)
      for (const p of pts) {
        const n = distance(temp.copy(p).applyMatrix4(matrix))
        if (n < best) {
          best = n
          world.copy(p).applyMatrix4(b.matrixWorld)
        }
      }
    }
    if (!i) wanted = Math.min(best + (target - best) * blend, Math.max(target, best))
    if (best < 0.015) wanted = Math.max(wanted, 0.035)
    if (Math.abs(best - wanted) < 0.002) break
    const epsilon = 1e-6
    for (const dir of ['x', 'y', 'z']) {
      spot.copy(world)
      spot[dir] += epsilon
      const plus = value(spot)
      spot[dir] -= 2 * epsilon
      grad[dir] = (plus - value(spot)) / (2 * epsilon)
    }
    axis.crossVectors(point.copy(world).sub(pivot), grad)
    const scale = axis.length()
    if (scale < 4) break
    bone.getWorldQuaternion(inv).invert()
    axis.normalize().applyQuaternion(inv)
    bone.quaternion.multiply(
      q.setFromAxisAngle(axis, T.MathUtils.clamp((wanted - best) / scale, -0.03, 0.03))
    )
    bone.updateMatrixWorld(true)
  }
  const diff = base.clone().invert().multiply(bone.quaternion).normalize()
  bone.quaternion.copy(base)
  bone.updateMatrixWorld(true)
  return diff.toArray().slice(0, 3)
}
function oppose(thumb, other) {
  const bases = [thumb, other].map((t) => t.parent.parent)
  const original = bases.map((b) => b.quaternion.clone())
  const pivots = bases.map((b) => b.getWorldPosition(v()))
  for (let i = 0; i < 6; i++) {
    const { a, b, gap } = nearestTips(thumb, other)
    if (gap < 0.12) break
    const direction = b.clone().sub(a).normalize()
    const swings = [a.sub(pivots[0]).cross(direction), b.sub(pivots[1]).cross(direction).negate()]
    const denominator = swings[0].lengthSq() + swings[1].lengthSq()
    if (denominator < 1e-6) break
    for (const [j, base] of bases.entries()) {
      const turn = swings[j]
      const radians = Math.min(0.038, ((gap - 0.092) * 0.0007 * turn.length()) / denominator)
      base.getWorldQuaternion(inv).invert()
      base.quaternion.multiply(q.setFromAxisAngle(turn.normalize().applyQuaternion(inv), radians))
      base.updateMatrixWorld(true)
    }
  }
  return bases.map((base, i) => {
    const diff = original[i].clone().invert().multiply(base.quaternion).normalize()
    base.quaternion.copy(original[i])
    base.updateMatrixWorld(true)
    return diff.toArray().slice(0, 3)
  })
}
player.state.seat = false
for (const { m, hand } of takes()) {
  const id = m.id,
    def = props[id]
  if (!def && !m.events.some((e) => fingertip(id, e.frame) != null)) continue
  const a = player.actors[hand]
  const groups = digits.map((d) => samples[hand].filter((g) => g.digit === d))
  const windows = [...m.contacts, ...(m.prop?.partContacts ?? [])]
  if (id === 'Line')
    windows.push({ digit: 'pinky', first: 45, last: 114 }, { digit: 'ring', first: 49, last: 111 })
  if (id === 'Feed') windows.push({ digit: 'pinky', first: 61, last: 146 })
  if (def?.style === 'line') windows.push({ digit: 'pinky', first: 0, last: m.frames - 1 })
  const curves = digits.map(() => [])
  for (let f = 0; f < m.frames; f++) {
    sample(f)
    if (!def) {
      const k = fingertip(id, f)
      const turns = k == null ? {} : oppose(a.tips[4], a.tips[k])
      for (let i = 0; i < 5; i++) curves[i].push((i === 4 ? turns[0] : i === k ? turns[1] : null) ?? null)
      continue
    }
    const o = a.extras.get(id)
    const node =
      o.holder.visible || def.style === 'line'
        ? o.node
        : player.actors[hand === 'r' ? 'l' : 'r'].extras.get(m.partner).node
    const main = shape(node, def, (hand === 'r' ? 1 : -1) * (id === 'FollowLine' ? -1 : 1))
    for (const [index, digit] of digits.entries()) {
      const relevant = windows.filter((w) => w.digit === digit)
      const w = Math.max(0, ...relevant.map((c) => load(f, c.first - 1, c.first, c.last, c.last + 1)))
      const lever = relevant.some((c) => c.part)
      const surface = lever ? shape(o.holder.children[1], def.parts[0]) : main
      const amount =
        w || def.style === 'line' || def.style === 'rope'
          ? solve(
              a.tips[index].parent.parent,
              groups[index],
              surface,
              w,
              id === 'Token' ? 0.082 : m.group === 'Touch' ? 0.07 : 0.04
            )
          : [0, 0, 0]
      curves[index].push(w || amount.some((x) => x !== 0) ? amount : null)
    }
  }
  result[id + '_' + hand] = curves.map((rows) => {
    rows = rows.map((row, i) => {
      if (row) return row
      for (let t = 1; t < 6; t++) {
        const near = rows[i - t] || rows[i + t]
        if (near) return near.map((x) => x * load(t, -1, 0, 0, 6))
      }
      return [0, 0, 0]
    })
    const values = rows.map((row, i) =>
      row.map((x, k) =>
        Math.round(
          (0.84 * x + 0.08 * (rows[Math.max(0, i - 1)][k] + rows[Math.min(rows.length - 1, i + 1)][k])) * 1e5
        )
      )
    )
    const any = (row) => row.some(Boolean)
    const first = values.findIndex(any),
      last = values.findLastIndex(any)
    if (first < 0) return null
    const start = Math.max(first - 1, 0)
    return [start, values.slice(start, last + 2).flat()]
  })
}
fs.writeFileSync('library/seat.json', JSON.stringify(result) + '\n')

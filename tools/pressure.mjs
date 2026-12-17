import fs from 'node:fs'
import { player, props, takes, sample } from './runtime.mjs'
import { contactWindows, samples, shape } from './contacts.mjs'
import { effort, compress, applyPressure } from '../preview/pressure.js'
import { T, v } from '../preview/studio.js'
import { load, s } from '../preview/contact.js'

const path = 'library/pressure.json'
const partial = process.argv.slice(2)
const curves = partial.length ? JSON.parse(fs.readFileSync(path)) : {}
player.state.fitting = true
const point = v(),
  world = v(),
  test = v(),
  mat = new T.Matrix4(),
  delta = new T.Quaternion()
const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
const digits = ['index', 'middle', 'ring', 'pinky', 'thumb']
const segments = new Map()
for (const parts of Object.values(samples))
  for (const { bone, pts } of parts) {
    if (!segments.has(bone)) segments.set(bone, [])
    segments.get(bone).push(...pts)
  }

function probe(chain, view, distance) {
  function closest(n) {
    const bone = chain[n]
    mat.multiplyMatrices(view, bone.matrixWorld)
    let min = Infinity,
      near
    for (const pt of segments.get(bone)) {
      const gap = distance(point.copy(pt).applyMatrix4(mat))
      if (gap < min) {
        min = gap
        near = pt
      }
    }
    world.copy(near).applyMatrix4(bone.matrixWorld)
    return min
  }
  const grad = v()
  function derivative() {
    for (const k of ['x', 'y', 'z']) {
      test.copy(world)
      test[k] += 0.000001
      const hi = distance(point.copy(test).applyMatrix4(view))
      test[k] -= 0.000002
      const lo = distance(point.copy(test).applyMatrix4(view))
      grad[k] = (hi - lo) * 0.5e6
    }
  }
  return { closest, derivative, grad }
}
function tuneRope(actor, m, def, ranges) {
  const mirror = (actor.side === 'r' ? 1 : -1) * (m.id === 'FollowLine' ? -1 : 1)
  const adjust = new T.Quaternion()
  const tracks = curves[m.id + '_' + actor.side]
  for (let f = 0.25; f < m.frames - 1; f += 0.25) {
    if (Number.isInteger(f)) continue
    sample(f)
    const [view, distance] = shape(actor.extras.get(m.id).node, def, mirror)
    applyPressure(actor, m.id, f, true, curves)
    for (const [i, tip] of actor.tips.entries()) {
      if (!tracks[i] || !ranges[i].some((c) => f >= c.first && f <= c.last)) continue
      const root = tip.parent.parent
      root.updateMatrixWorld(true)
      const { closest, derivative, grad } = probe([root, tip.parent, tip], view, distance)
      const gaps = [closest(0), closest(1), closest(2)]
      const gap = Math.min(...gaps)
      const error = clamp(gap, -0.021, 0.079) - gap
      if (!error) continue
      const segment = gaps.indexOf(gap)
      closest(segment)
      derivative()
      const axis = world.clone().sub(root.getWorldPosition(test)).cross(grad)
      const bend = (joint) =>
        world
          .clone()
          .sub(joint.getWorldPosition(test))
          .cross(grad)
          .dot(v(0, 1, 0).applyQuaternion(joint.getWorldQuaternion(delta)))
      const pip = segment >= 1 ? bend(tip.parent) : 0,
        dip = segment >= 2 ? bend(tip) : 0
      const norm = axis.lengthSq() + pip * pip + dip * dip
      if (norm < 25) continue
      const lever = axis.length()
      axis.normalize().applyQuaternion(root.getWorldQuaternion(delta).invert())
      const [start, values] = tracks[i],
        t = f % 1
      for (const [frame, portion] of [
        [Math.floor(f), 1 - t],
        [Math.ceil(f), t]
      ]) {
        const k = (frame - start) * 6
        if (k < 0 || k >= values.length) continue
        const x = values[k] / 1e5,
          y = values[k + 1] / 1e5,
          z = values[k + 2] / 1e5
        delta.set(x, y, z, Math.sqrt(1 - x * x - y * y - z * z))
        const step = (portion * error) / (norm * (t * t + (1 - t) ** 2))
        delta.multiply(adjust.setFromAxisAngle(axis, step * lever))
        values[k] = Math.round(delta.x * 1e5)
        values[k + 1] = Math.round(delta.y * 1e5)
        values[k + 2] = Math.round(delta.z * 1e5)
        values[k + 3] += Math.round(step * pip * 1e5)
        values[k + 4] += Math.round(step * dip * 1e5)
      }
    }
  }
}
function fit(tip, surface, pressure, wrap, side, contact, cord) {
  const root = tip.parent.parent
  const original = root.quaternion.clone()
  const [view, distance] = surface
  const chain = [root, tip.parent, tip]
  const sign = side === 'r' ? 1 : -1
  const yaw = v(0, 1, 0)
  const pivots = chain.map((b) => yaw.clone().applyQuaternion(b.getWorldQuaternion(new T.Quaternion())))
  const { closest, derivative, grad } = probe(chain, view, distance)
  let force = pressure
  let dip = 0,
    pip = 0
  const initial = [closest(0), closest(1), closest(2)]
  const atStart = Math.min(...initial)
  if (!contact && initial[2] > 1.75 && atStart > 0.025) return null
  if (!contact) force *= 1 - s(initial[2], 0.45, 1.75)
  const target = contact ? (cord ? 0.034 : 0.043) : Math.max(0.037, atStart)
  let amount = force * wrap
  compress(tip, force)
  const direction = v(),
    lever = v()
  const gradient = (k) => lever.copy(world).sub(chain[k].getWorldPosition(test)).cross(grad).dot(pivots[k])
  const swing = (error, part) => {
    direction.copy(world).sub(root.getWorldPosition(test)).cross(grad)
    const len = direction.length()
    if (len < 1) return
    root.getWorldQuaternion(delta).invert()
    direction.normalize().applyQuaternion(delta)
    root.quaternion.multiply(delta.setFromAxisAngle(direction, clamp((error * part) / len, -0.034, 0.034)))
  }
  root.rotateY(amount * sign)
  for (let step = 0; step < 5; step++) {
    root.updateMatrixWorld(true)
    const d = closest(0)
    if (d >= (cord ? 0.047 : 0.092)) break
    derivative()
    const j = gradient(0)
    if (Math.abs(j) > 3) {
      const correction = clamp(((cord ? 0.052 : 0.102) - d) / j, -0.068, 0.068)
      root.rotateY(correction)
      amount += correction * sign
    } else swing((cord ? 0.052 : 0.102) - d, 1)
  }
  pip = -amount * 0.34 * sign
  dip = -amount * 0.88 * sign
  tip.parent.rotateY(pip)
  tip.rotateY(dip)
  const distalTarget = initial[2] < 1.8 ? target : Math.max(target, initial[2])
  if (initial[2] > 1.8 && initial[0] < initial[1]) {
    const q = original.invert().multiply(root.quaternion).normalize()
    return [q.x, q.y, q.z, pip, dip, force]
  }
  for (let step = 0; step < 7; step++) {
    root.updateMatrixWorld(true)
    const d1 = closest(1)
    const second = world.clone()
    const d2 = closest(2)
    const onSide = d1 < 0.026 || (initial[2] > 1.8 && d1 <= d2)
    const difference = onSide ? target - d1 : distalTarget - d2
    if (Math.abs(difference) < 0.004) break
    if (onSide) world.copy(second)
    derivative()
    const j = gradient(1)
    const k = onSide ? 0 : gradient(2)
    const gain = wrap > 0 ? 2 : 1
    const den = j * j + gain * k * k
    if (den < 55 || !wrap) {
      swing(difference, 1)
    } else {
      const a = clamp((difference * j) / den, -0.064, 0.064)
      const b = clamp((difference * k * gain) / den, -0.08, 0.08)
      tip.parent.rotateY(a)
      pip += a
      tip.rotateY(b)
      dip += b
    }
  }
  if (wrap > 0.1 && force > 0.001) {
    root.updateMatrixWorld(true)
    const middle = closest(1)
    derivative()
    const slope = gradient(1) * sign
    const pad = closest(2)
    derivative()
    const proximal = gradient(1) * sign,
      distal = gradient(2) * sign
    if (slope < -3 && proximal < -5 && distal < -2 && middle > 0.13 && Math.abs(pad - target) < 0.02) {
      const room = Math.min(tip.rotation.y * sign - 0.37, 0.275)
      const release = Math.min(
        Math.max(0, room) * force,
        ((middle - 0.11) * 0.97 * -proximal) / (slope * distal)
      )
      const fold = -release * sign
      tip.rotateY(fold)
      dip += fold
      for (let step = 0; step < 5; step++) {
        root.updateMatrixWorld(true)
        const d = closest(2)
        if (Math.abs(d - target) < 0.002) break
        derivative()
        const rate = gradient(1)
        if (Math.abs(rate) < 3) break
        const correction = clamp((target - d) / rate, -0.1, 0.1)
        tip.parent.rotateY(correction)
        pip += correction
      }
    }
  }
  for (let step = 0; step < 3; step++) {
    root.updateMatrixWorld(true)
    const gap = [closest(0), closest(1), closest(2)]
    if (Math.min(...gap) >= 0.015) break
    const idx = gap.indexOf(Math.min(...gap))
    closest(idx)
    derivative()
    swing(0.036 - gap[idx], 1)
  }
  const q = original.invert().multiply(root.quaternion).normalize()
  return [q.x, q.y, q.z, pip, dip, force]
}
const wrapByStyle = {
  ball: 0.26,
  rail: 0.264,
  rope: 0.28,
  grip: 0.222,
  line: 0.235,
  rim: 0.19,
  jug: 0.14,
  case: 0.14,
  tube: 0.19,
  cap: 0.18,
  knob: 0.13,
  crimp: 0.041,
  pocket: 0.013,
  slab: 0.022
}
for (const { m, hand: side, name } of takes(partial)) {
  const { id } = m,
    def = props[id],
    actor = player.actors[side]
  if (!def || id === 'Toss' || id === 'Catch') continue
  const tracks = digits.map(() => [])
  const windows = [...contactWindows(m, def), ...(m.prop?.partContacts ?? [])]
  const ranges = digits.map((digit) => {
    const spans = []
    for (const c of windows.filter((w) => w.digit === digit).sort((a, b) => a.first - b.first)) {
      const end = spans.at(-1)
      if (end && c.first <= end.last + 1 && end.part === c.part) end.last = Math.max(end.last, c.last)
      else spans.push({ ...c })
    }
    return spans
  })
  for (let f = 0; f < m.frames; f++) {
    sample(f)
    const o = actor.extras.get(id)
    const node =
      o.holder.visible || def.style === 'line'
        ? o.node
        : player.actors[side === 'r' ? 'l' : 'r'].extras.get(m.partner).node
    const main = shape(node, def, (side === 'r' ? 1 : -1) * (id === 'FollowLine' ? -1 : 1))
    const force = effort(m, f)
    for (const [i, times] of ranges.entries()) {
      const held = times.some((c) => f >= c.first && f <= c.last)
      const lever = times.some((c) => c.part)
      const moving = times.some((c) => f >= c.first - 7 && f <= c.last + 7)
      const obj = lever ? shape(o.holder.children[1], def.parts[0]) : main
      const blend = Math.max(
        0,
        ...times.map((c) =>
          load(
            f,
            c.first - 4,
            c.first === 0 ? -1 : Math.min(c.first + 6, (c.first + c.last) / 2),
            c.last === m.frames - 1 ? c.last + 1 : Math.max(c.last - 6, (c.first + c.last) / 2),
            c.last + 4
          )
        )
      )
      const pressure = force * blend * [0.89, 1, 0.97, 0.79, 0.93][i]
      const wrap = i === 4 ? 0.028 : lever ? 0 : (wrapByStyle[def.style] ?? 0)
      const row =
        force > 0 && moving
          ? fit(actor.tips[i], obj, pressure, wrap, side, held, def.style === 'line' || def.style === 'rope')
          : null
      tracks[i].push(row)
    }
  }
  curves[id + '_' + side] = tracks.map((rows) => {
    const first = rows.findIndex(Boolean),
      last = rows.findLastIndex(Boolean)
    if (first < 0) return null
    const start = Math.max(0, first - 1)
    const fill = rows.map((row, i) => {
      if (row) return row
      for (let j = 1; j <= 4; j++) {
        const nearest = rows[i - j] || rows[i + j]
        if (nearest) return nearest.map((x) => x * (1 - s(j, 0, 5)))
      }
      return [0, 0, 0, 0, 0, 0]
    })
    const values = fill.map((row, i) =>
      row.map((x, k) =>
        Math.round((0.88 * x + 0.06 * ((fill[i - 1] || row)[k] + (fill[i + 1] || row)[k])) * 1e5)
      )
    )
    const lo = Math.max(0, start - 5)
    return [lo, values.slice(lo, last + 7).flat()]
  })
  if (def.style === 'line' || def.style === 'rope') tuneRope(actor, m, def, ranges)
  console.log(name)
}
fs.writeFileSync(path, JSON.stringify(curves) + '\n')

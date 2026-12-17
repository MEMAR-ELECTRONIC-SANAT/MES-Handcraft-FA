import { T, v } from './studio.js'
import { add, s, sin, cos, PI, handSign } from './contact.js'

function sample(line, t) {
  const pressure =
    (0.64 + 0.26 * sin(PI * (t * 4 - 0.06)) + 0.074 * cos(9 * t)) * s(t, 0, 0.14) * s(t, 1, 0.81)
  const a = 2 * PI * t
  const x = line ? -0.02 + 0.045 * t : -0.029 + 0.053 * t + 0.008 * sin(2.2 * a)
  const y = line ? -0.011 + 0.005 * sin(0.79 * PI * t) : 0.003 + 0.008 * sin(2.2 * a - 0.6) + t * 0.004
  return { x, y, pressure }
}
function stroke(parent, line) {
  const count = 128
  const geometry = new T.BufferGeometry()
  const attr = () => new T.BufferAttribute(new Float32Array((count + 1) * 6), 3)
  const pos = attr(),
    color = attr(),
    index = []
  for (let i = 0; i < count * 2; i += 2) index.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  geometry.setIndex(index)
  geometry.setAttribute('position', pos)
  geometry.setAttribute('color', color)
  const ink = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    })
  )
  ink.frustumCulled = false
  ink.userData.marking = true
  parent.add(ink)
  let last = -1
  return (t) => {
    if (t === last) return
    last = t
    const n = Math.ceil(t * count)
    geometry.setDrawRange(0, n * 6)
    for (let i = 0; i <= n; i++) {
      const u = Math.min(i / count, t)
      const { x, y, pressure } = sample(line, u)
      const from = sample(line, u - 0.001),
        to = sample(line, u + 0.001)
      const dx = to.x - from.x,
        dy = to.y - from.y
      const width = (0.000135 + 0.00052 * pressure) / Math.hypot(dx, dy)
      const value = 0.021 + 0.135 * (1 - pressure) ** 2
      for (let k = 0; k < 2; k++) {
        const r = k ? width : -width
        pos.setXYZ(i * 2 + k, x - dy * r, y + dx * r, 0.000017)
        color.setXYZ(i * 2 + k, value * 0.76, value, value * 1.16)
      }
    }
    pos.needsUpdate = color.needsUpdate = true
  }
}
export function writing(root) {
  const book = new T.Group()
  root.add(book)
  const n = v(-0.34, -0.77, -0.54).normalize()
  const u = n
    .clone()
    .cross(v(0.37, -0.25, -0.91))
    .normalize()
  book.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u, n.clone().cross(u), n))
  book.position.set(0.148, 0.096, -0.058)
  function layer(x, y, z, w, h, d, hex) {
    const plane = add(book, new T.BoxGeometry(w, h, d), hex, 0.04, 0.79)
    plane.position.set(x, y, z)
    return plane
  }
  layer(0, 0, -0.007, 0.154, 0.115, 0.007, 0x754331).material.name = 'Leather'
  layer(0, 0, -0.002, 0.148, 0.108, 0.003, 0xb4a080)
  const paper = layer(0, 0, -0.0003, 0.146, 0.105, 0.0006, 0xe7decb)
  paper.material.name = 'Paper'
  paper.material.emissive.setRGB(0.084, 0.071, 0.059)
  const nib = (paper.material.userData.nib = v())

  const seat = v(0.05, 0.011, 0.004)
  const axis = v(0.21, 0.295, 0.94).normalize()
  const holder = new T.Group()
  holder.position.copy(seat)
  holder.quaternion.setFromUnitVectors(v(0, 1, 0), axis)
  book.add(holder)
  const stand = add(book, new T.CylinderGeometry(0.011, 0.013, 0.004, 48), 0x262b31, 0.64, 0.36)
  stand.position.set(seat.x, seat.y, 0.002)
  stand.rotation.x = PI / 2
  const profile = [
    [0, 0],
    [0.0083, -0.003],
    [0.0091, 0.001],
    [0.0078, 0.011],
    [0.0073, 0.012],
    [0.0057, 0.012],
    [0.0053, 0.0115],
    [0.0011, 0.0001],
    [0, 0.0001]
  ]
  const cup = add(
    holder,
    new T.LatheGeometry(
      profile.map((pt) => new T.Vector2(...pt)),
      48
    ),
    0x514338,
    0.67,
    0.41
  )
  cup.material.side = T.DoubleSide
  const rim = add(holder, new T.TorusGeometry(0.00655, 0.00087, 12, 48), 0xc08b57, 0.73, 0.28)
  rim.position.y = 0.01187
  rim.rotation.x = PI / 2
  const draws = [stroke(book, 0), stroke(book, 1)]
  return (actor, prop, f) => {
    root.scale.y = handSign(actor.side)
    const steps = [
      [86, 102],
      [128, 143]
    ]
    const index = f < 115 ? 0 : 1
    const time = steps.map(([start, end]) => s(f, start, end))
    draws.forEach((draw, i) => draw(time[i]))
    const a = sample(0, time[0]),
      b = sample(1, time[1])
    const t = s(f, 103, 126)
    const pressure = index ? b.pressure : a.pressure
    const lift = 0.0054 * s(f, 102, 110) * s(f, 128, 118)
    const pt = v(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, lift + 0.00003 - pressure * 0.000025)
    nib.set(pt.x, pt.y, pressure)
    const carried = s(f, 75, 86) * s(f, 152, 143)
    const extraction = s(f, 71, 76) * s(f, 156, 151)
    pt.lerp(seat.clone().addScaledVector(axis, 0.024 * extraction), 1 - carried)
    pt.z += 0.008 * carried * (1 - carried)
    const tip = prop.localToWorld(v(0, 71.5, 0))
    const pen = prop.getWorldPosition(v()).sub(tip).normalize()
    const aim = axis.clone().applyQuaternion(book.quaternion)
    aim.y *= handSign(actor.side)
    const orient = new T.Quaternion().setFromUnitVectors(pen, aim).slerp(new T.Quaternion(), carried)
    actor.fore.position.sub(tip).applyQuaternion(orient).add(book.localToWorld(pt))
    actor.fore.quaternion.premultiply(orient)
  }
}

import { writing } from './stylus.js'
import { T, v } from './studio.js'
import { sin, cos, PI, add, Y } from './contact.js'
import { doubleRope } from './rope.js'
function spindle(g, y, r, h, col, rr = r) {
  const o = add(g, new T.CylinderGeometry(rr, r, h, 48), col, 0.67, 0.35)
  o.position.y = y
  return o
}
const dark = 0x252e36,
  copper = 0xbd6340,
  steel = 0x7c878c
export function fixtures(root) {
  const groups = {}
  for (let key of ['AdvanceLine', 'Pinch', 'TwistCap', 'Cover', 'Drum', 'Stylus']) {
    const g = new T.Group()
    g.name = 'fixture_' + key
    root.add(g)
    g.visible = false
    groups[key] = g
  }
  const braid = doubleRope(groups.AdvanceLine)
  const base = groups.Pinch
  base.quaternion.setFromUnitVectors(Y, v(-0.2, 1, 1).normalize())
  base.position.set(0.117, 0.03, -0.048)
  spindle(base, -0.104, 0.0095, 0.136, dark)
  spindle(base, -0.04, 0.0098, 0.004, steel)
  spindle(base, -0.032, 0.0058, 0.012, dark, 0.0041)
  spindle(base, -0.026, 0.0046, 0.0011, copper)
  spindle(base, -0.018, 0.00335, 0.016, dark, 0.0029)
  spindle(base, -0.0093, 0.00295, 0.0036, steel, 0.0038)
  const lip = add(base, new T.TorusGeometry(0.0033, 0.00038, 9, 56), copper, 0.57)
  lip.rotation.x = PI / 2
  lip.position.y = -0.00716
  const mount = groups.Cover
  mount.position.set(0.097, 0, -0.03613)
  spindle(mount, 0.145, 0.013, 0.123, dark)
  spindle(mount, 0.088, 0.018, 0.011, steel)
  spindle(mount, 0.105, 0.0183, 0.017, dark)
  spindle(mount, 0.117, 0.0165, 0.003, copper)
  spindle(mount, 0.198, 0.014, 0.166, steel)
  const cord = new T.CatmullRomCurve3([
    v(0.026, 0.077, 0),
    v(0.036, 0.117, 0.007),
    v(0.023, 0.16, -0.041),
    v(0.009, 0.207, -0.06)
  ])
  add(mount, new T.TubeGeometry(cord, 44, 0.003, 14, false), dark)
  const neck = groups.TwistCap
  neck.position.set(0.1, 0.0002, -0.042)
  spindle(neck, -0.007, 0.0137, 0.0158, dark)
  spindle(neck, -0.014, 0.0138, 0.0023, copper)
  spindle(neck, -0.0154, 0.0108, 0.0013, 0x0c0d0f)
  const thread = []
  for (let i = 0; i <= 120; i++) {
    let a = (PI * 6 * i) / 120
    thread.push(v(0.01374 * cos(a), -0.002 - (0.009 * i) / 120, 0.01374 * sin(a)))
  }
  add(neck, new T.TubeGeometry(new T.CatmullRomCurve3(thread), 119, 0.00068, 8, false), steel)
  const pad = groups.Drum
  const plinth = add(pad, new T.BoxGeometry(0.164, 0.149, 0.009), dark, 0.72)
  plinth.position.set(0.123, 0, -0.072)
  const rail = add(pad, new T.BoxGeometry(0.029, 0.597, 0.014), dark, 0.67)
  rail.position.set(0.112, 0, -0.082)
  const keys = [0.035, 0.01, -0.016, -0.037].map((y, i) => {
    const led = add(pad, new T.BoxGeometry(0.0036, 0.014, 0.00066), dark)
    led.position.set(0.193, y, -0.0564)
    return led
  })

  return { groups, braid, base, mount, pad, neck, keys, write: writing(groups.Stylus) }
}

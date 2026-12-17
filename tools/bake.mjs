import fs from 'node:fs'
import { weave, graphite } from '../preview/deform.js'
import { recorder } from '../preview/record.js'
import { player, takes, props } from './runtime.mjs'
const dir = '.work/interactions/'
fs.mkdirSync(dir + 'fbx', { recursive: true })
const write = (file, data) =>
  fs.writeFileSync(
    dir + file,
    JSON.stringify(data, (_, x) => (typeof x === 'number' ? Math.round(x * 1e8) / 1e8 : x))
  )
const clips = []
const { capture, bones, meshes, sections, strokes } = recorder(player, props)
for (const { m, hand: side, name } of takes()) {
  const data = capture(m, side, name)
  write(name + '.json', data)
  clips.push({
    name,
    side,
    id: m.id,
    label: m.label,
    group: m.group,
    loop: m.loop,
    frames: m.frames,
    events: m.events,
    partner: m.partner,
    tracks: Object.keys(data.tracks)
  })
}
write('meshes.json', meshes)
write('deform.json', { Braid: weave(sections), Graphite: graphite(strokes, bones) })
write('index.json', {
  clips,
  bones,
  sections,
  strokes,
  rest: Object.fromEntries(player.source.doc.nodes.map((n) => [n.name, n.rotation || [0, 0, 0, 1]]))
})
console.log(
  clips.length,
  'clips',
  Object.keys(bones).length,
  'prop bones',
  Object.values(meshes)
    .flat()
    .reduce((s, c) => s + c.pos.length / 3, 0),
  'rigid vertices'
)

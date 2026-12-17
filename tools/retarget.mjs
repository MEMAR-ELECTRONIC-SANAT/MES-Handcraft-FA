import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { unpack, pack } from '../retarget/glb.js'
import { adapter } from '../retarget/adapter.js'
const { values: args } = parseArgs({
  options: {
    target: { type: 'string' },
    out: { type: 'string' },
    side: { type: 'string', default: 'r' },
    sequence: { type: 'string' },
    id: { type: 'string' },
    map: { type: 'string' },
    wrist: { type: 'boolean' },
    'keep-rest': { type: 'boolean' },
    raw: { type: 'boolean' }
  }
})
if (!args.target || !args.out || !['l', 'r', 'both'].includes(args.side))
  throw Error(
    'Expected --target input.glb --out motion.glb [--side l|r|both] [--id Rail | --sequence composed.glb] [--wrist] [--map mapping.json]'
  )
if (!args.out.endsWith('.glb') || path.resolve(args.out) === path.resolve(args.target))
  throw Error('Choose a new GLB for the result.')
const base = fileURLToPath(new URL('../library/', import.meta.url))
const data = unpack(fs.readFileSync(args.target))
const catalog = JSON.parse(fs.readFileSync(path.join(base, 'catalog.json')))
if (args.id && args.sequence) throw Error('Choose one catalog action or a composed take.')
const bank = unpack(fs.readFileSync(args.sequence || path.join(base, catalog.bank)))
const mapping = args.map ? JSON.parse(fs.readFileSync(args.map)) : {}
let takes = catalog.takes.filter((m) => !args.id || m.id === args.id)
if (args.sequence) {
  const [item] = bank.doc.animations || []
  if (!item || bank.doc.animations.length !== 1 || !item.extras?.parts?.length)
    throw Error('Expected an action exported by compose.py.')
  const { hand, wrist } = item.extras
  if (hand !== args.side) throw Error('Use --side ' + hand + ' for this sequence.')
  if (wrist) {
    const w = item.channels.filter((c) => bank.doc.nodes[c.target.node].name === 'hand_' + hand)
    if (w.length !== 1) throw Error('Expected exactly one wrist curve.')
    item.channels = item.channels.filter((c) => c !== w[0])
    bank.doc.animations.push({ ...item, name: item.name + '_wrist', channels: w })
  }
  if (!wrist && args.wrist) throw Error('The source plan must enable the wrist layer before retargeting it.')
  takes = [{ handClips: { [hand]: item.name } }]
}
if (!takes.length) throw Error('Unknown action. Choose an ID from library/catalog.json.')
const clips = []
for (const side of args.side === 'both' ? 'lr' : args.side) {
  const destination = adapter(bank, data, side, { map: mapping, keepRest: args['keep-rest'], fit: !args.raw })
  for (const m of takes) clips.push(destination.track(m.handClips[side], args.wrist))
}
fs.writeFileSync(args.out, pack(data, clips), { flag: 'wx' })
console.log(clips.length, 'actions on the target skeleton. Output', args.out)

[![Handcraft — 64 hand animations for both hands at 60 fps](preview/cover.jpg)](https://kevintngo.github.io/handcraft/)

**[Open the 3D demo](https://kevintngo.github.io/handcraft/)** · [Unreal Engine 5.9](unreal) · [Blender](blender/Handcraft.blend) · [glTF](library/hands.glb)

Handcraft gives you 64 reusable actions for each hand. Each take has 15 finger tracks and a separate wrist layer. Keep your character’s reach and body motion, then add the grip.

Try [hooking a ring](https://kevintngo.github.io/handcraft/#Loop), [passing it between hands](https://kevintngo.github.io/handcraft/#OfferRing), or [catching a ledge after a slip](https://kevintngo.github.io/handcraft/#CatchAndRecover). Step through the contact frames, hide the object, or fit a skinned GLB. Your character stays in your browser.

### Use the library

| Target | Start here |
| --- | --- |
| Unreal Engine 5.9 | Copy the [Handcraft plugin](unreal/Plugins/Handcraft) into your project’s Plugins folder. [Setup and layering](unreal/README.md) |
| Blender 5.2 | Open [Handcraft.blend](blender/Handcraft.blend) and choose `Loop_r` in the Action Editor. Add `Loop_r_wrist` on a second NLA track for wrist motion. |
| Other engines | Export one hand from the demo or use [hands.glb](library/hands.glb). [Joint masks](library/bindings.json), [events](library/catalog.json) and [prop paths](library/objects.json) are included. |

Match the wrist to your prop and check the fingertips after retargeting. The library leaves arm placement and object physics to your game.

### Build locally

Use Node.js 22.12 or newer and Python 3. Run `npm ci`, `npm test`, then `npm run build`. Open `dist/index.html` in a WebGL 2 browser.

[MIT license](LICENSE) · [Third-party notices](NOTICE)

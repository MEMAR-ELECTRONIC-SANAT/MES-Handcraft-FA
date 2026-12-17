# Full interactions

The reference rig plays the forearms, wrists, fingers and scene objects together at 60 fps. It includes 64 motions with each hand leading, plus two versions of the five-part climbing recovery. The last letter in `HC_Line_r` identifies the lead hand.

## Start with one clip

1. Open [Take a rope](https://kevintngo.github.io/handcraft/#Line). Scrub to frame 49 to see the lower fingers catch, 60 for closure and 75 for the loaded wrist.
2. Choose **Export clip → Reference hands → Full interaction**. This exports the full performance, including the partner in two-hand scenes, regardless of which preview layers you hid.
3. For Blender, set the scene to 60 fps before importing the GLB. To switch among all actions on the same armature, open [Interactions.blend](../blender/Interactions.blend), select **Armature** and use the Action Editor. Set the playback range to the action. Each action starts at 0.
4. In [Unreal Engine 5.9](../unreal/README.md), open **Handcraft Content → Interactions → Grips → HC_Line_r**. The supplied Anim Sequences already use the interaction skeleton.

The original **Finger layer** export, the optional wrist layer and the custom character fitter keep your character's arm placement. Use those layers when you want to drive the reach yourself.

## Reuse the motion

Keep one clock for the hands and their props. Position the interaction root in your level. To replace a prop, follow its bone in world space or bind your mesh to it at the same local origin. The numbered rope joints share a parent. Treat them as a row of cross sections.

| Example | Control | What it carries |
| --- | --- | --- |
| All actions | `lowerarm_l`, `lowerarm_r`, `hand_l`, `hand_r` | Reach, recoil and wrist orientation |
| `HC_Line_r`, `HC_Feed_r`, `HC_AdvanceLine_r` | `rope_000` through `rope_096` | Travel, bending and radial compression of the braid |
| `HC_Toss_r`, `HC_Catch_r` | `prop_ball` | Release, ballistic flight, catch and follow-through |
| `HC_Cup_r`, `HC_Case_r` | `prop_ball`, `prop_case` | Grip, lift, settling and release on a fixed support |
| `HC_Stylus_r` | `prop_stylus`, `stroke_0_*`, `stroke_1_*` | Tripod grip, nib lift between strokes and variable line width |
| `HC_Cover_r` | `prop_grip`, `prop_lever` | Fixed grip and independent brake travel |
| `HC_CarryBar_r` | `prop_crossbar` | Two hands sharing one load |
| `HC_CatchAndRecover_r` | `prop_jug` | Hold, slip, recovery and release |

The full native rigs park inactive props at small scales. For a single prop or a different skeleton, the per-clip GLB includes only the relevant meshes. Use the sampled hand transforms as wrist targets for your arm IK and map the finger chains by name. Match the original [prop dimensions](objects.json) in millimeters. Check fingertip placement again after changing hand proportions, prop thickness or grip orientation.

The load response is baked animation. Keep the local scale keys on the last finger bones, such as `index_03_r`. They approximate fingertip compression. If you retarget to a rig with different bone axes, remap the compression axis or drive a corrective shape. The [catalog](catalog.json) stores the full interaction’s contact windows and event markers under `interaction` when they differ from the original layer.

For the stylus, the thumb and index finger guide the barrel against the middle finger from frames 64 through 162. The tip writes on frames 83–105 and 124–144. Scrub frame 111 to see the tip clear the page while all three fingers stay seated.

For a live throw, release your simulated ball at the end of the held phase. Use the last two world positions to estimate velocity as `60 × (current − previous)` in scene units per second. Turn off the ball's animation driver when physics takes over. For a live rope, use the held sections as moving targets and let the rest of the rope simulate. Keep the baked scale tracks if you want the tightening under the fingers.

## Rebuild

From the repository root, use Node.js 22.12 or newer. Run `npm ci`, `npm test` and `npm run build` to create the browser demo in `dist`. After changing the contact solver, poses or prop dimensions, run `node tools/seat.mjs` followed by `node tools/pressure.mjs` to rebuild the [initial fit](seat.json) and [loaded grip curves](pressure.json). The stylus uses [five tripod poses](tripod.json) with angles in degrees and nib offsets in hand-local millimeters. The original [finger and wrist library](hands.glb) stays independent.

Run `npm run audit` to sample both sides at every frame and at quarter-frame intervals on the ropes. It checks joint transforms, distances from the posed hand surface to the contact shapes and designated fingertip pairs. Gaps are in millimeters. These are reference-rig checks against the main contact surfaces. They do not cover every decorative detail, render shader or third-party rig.

Run `npm run bake` and then `blender -b --factory-startup --python-exit-code 1 --python tools/interactions.py -- --fbx` with Blender 5.2. The script rebuilds the native action file, checks joint and prop positions and writes intermediate FBXs to `.work/interactions/fbx`.

Run [import_interactions.py](../unreal/Scripts/import_interactions.py) through the Unreal Python commandlet in the supplied project to create missing assets. Use `-HandcraftRefresh` when replacing generated assets. Add `-HandcraftOnly=Line,Feed` to limit the update to named actions. Run [verify_interactions.py](../unreal/Scripts/verify_interactions.py) to check sync markers, positions and scales in both raw and compressed sequences.

The materials and lighting depend on the renderer. The native files use vertex colors for surface detail, including a woven pattern on the rope. Browser-specific lighting and contact shaders stay in the viewer.

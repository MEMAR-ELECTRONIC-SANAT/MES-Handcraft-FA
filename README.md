[![Handcraft — 64 hand animations for both hands at 60 fps](preview/cover.jpg)](https://kevintngo.github.io/handcraft/)

**[Open the 3D demo](https://kevintngo.github.io/handcraft/)** · [Unreal Engine 5.9](unreal) · [Blender](blender/Interactions.blend) · [glTF](library/hands.glb)

Handcraft gives you 64 hand motions at 60 fps. Each works on the left or right. Try [catching a rope](https://kevintngo.github.io/handcraft/#Line), [drawing with a stylus](https://kevintngo.github.io/handcraft/#Stylus), or [passing a ball](https://kevintngo.github.io/handcraft/#Toss).

### Keep the weight and contact

Choose **Export clip → Full interaction** for a self-contained GLB of the reference hands. The fingers tighten before a lift, the wrist yields under load and the pads flatten against the prop. The [case](https://kevintngo.github.io/handcraft/#Case) and [weighted bar](https://kevintngo.github.io/handcraft/#CarryBar) show the timing. Two-hand clips include both hands.

| Target | Start here |
| --- | --- |
| Blender 5.2 | Open [Interactions.blend](blender/Interactions.blend) and press Play. Choose `HC_AdvanceLine_r` in the Action Editor for a two-hand pull. |
| Unreal Engine 5.9 | Copy the [Handcraft plugin](unreal/Plugins/Handcraft) into your project. Preview **Interactions → Grips → HC_Line_r**. [Setup](unreal/README.md) |

The [interaction rig](library/interactions.md) includes 128 sided actions and the combined climbing recovery for both sides. Weight and prop response are baked into editable tracks. Fit them to your own character and prop dimensions before adding live physics.

### Layer a grip

Keep your character’s reach and use the finger tracks with an optional wrist layer. Choose **Finger layer** in the demo, open [Handcraft.blend](blender/Handcraft.blend), or use [hands.glb](library/hands.glb). Rig fitting runs locally in your browser.

[Joint masks](library/bindings.json) · [Events](library/catalog.json) · [Object paths](library/objects.json) · [Build and verify](library/interactions.md#rebuild) · [MIT license](LICENSE) · [Notices](NOTICE)

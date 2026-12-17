# Handcraft for Unreal Engine 5.9

Open [Handcraft.uproject](Handcraft.uproject) in Unreal Editor 5.9. In the Content Browser, enable **Settings → Show Plugin Content**, then open **Handcraft Content**. Double-click **Interactions → Grips → HC_Line_r** to preview a loaded rope catch. Drag through the **Grip** markers to inspect the contact timing.

For an existing project, copy [Plugins/Handcraft](Plugins/Handcraft) into its Plugins folder. Enable Handcraft under **Edit → Plugins** and restart the editor. The content plugin includes its own skeleton, reference mesh, materials and animation sequences. You can use the saved assets without Python or a C++ build.

## Play an interaction

Use `InteractionHands` as the Skeletal Mesh and set **Animation Mode** to **Use Animation Asset**. Pick a sequence from **Interactions** for **Anim to Play**. Start with `HC_AdvanceLine_r` in **Exchange** or `HC_Stylus_r` in **Manipulation**. Open a sequence to see the active props. The mesh's reference pose contains every prop.

The `HC_` sequences use their own skeleton. They include synchronized forearms, fingers, object motion and deformation. Keep the reference component on one clock and drive a replacement prop from its matching bone. See the [control names and retargeting steps](../library/interactions.md). The **Grip** markers give you timing for switching to gameplay physics.

## Layer a grip

1. Choose a side. The suffix `_l` means left and `_r` means right. **Fingers** and **Wrist** each contain 128 sequences at 60 fps.
2. In an Animation Blueprint, use your character pose as the base. For the optional wrist motion, apply `Loop_r_wrist` through **Layered Blend per Bone** at `hand_r`. For the finger pass, use `Loop_r` with a branch filter at each finger base, from `index_01_r` through `thumb_01_r`. Include the descendants of each base. Use normal pose blending and keep both sequences on the same clock.
3. Use your game’s arm IK to place the wrist. The reference object in the [browser demo](https://kevintngo.github.io/handcraft/#Loop) is a guide. The [catalog](../library/catalog.json) gives the local contact frames and [objects.json](../library/objects.json) gives dimensions in millimeters.

For a different skeleton, map each finger chain in an IK Retargeter or fit a skinned GLB in the demo. Align the rest palms and thumb bases, then check the grip against your prop. The supplied skeleton covers two hands and short forearms.

## Source and verification

The [original layer FBX sources](Plugins/Handcraft/SourceArt) preserve a stationary root and forearm on wrist exports for compatibility with the animation importer. The moving channels remain separate. Keep this folder beside Content for reimport.

[import_library.py](Scripts/import_library.py) creates missing assets from the FBX sources. [verify_library.py](Scripts/verify_library.py) checks the saved rig, sequence lengths, markers and sampled poses against the glTF library. Run these scripts from the full repository using the Python tools in the included editor project.

The interaction sequences are packaged as native assets. [Rebuild the interaction FBXs](../library/interactions.md#rebuild) before running [import_interactions.py](Scripts/import_interactions.py). [verify_interactions.py](Scripts/verify_interactions.py) compares the imported and compressed animation data to browser samples.

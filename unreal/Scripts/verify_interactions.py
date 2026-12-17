from pathlib import Path
import json
import math
import unreal as ue

base = Path(__file__).resolve().parents[2]
folder = base / '.work/interactions'
index = json.loads((folder / 'index.json').read_text())
root = '/Handcraft/Interactions'
lib = ue.EditorAssetLibrary
ue.AssetRegistryHelpers.get_asset_registry().scan_paths_synchronous([root], True)
mesh = lib.load_asset(root + '/InteractionHands')
skeleton = mesh.get_editor_property('skeleton')
assert all(slot.get_editor_property('material_interface') for slot in mesh.get_editor_property('materials'))
ext = ue.AnimPoseExtensions
modes = (ue.AnimDataEvalType.RAW, ue.AnimDataEvalType.COMPRESSED)
options = [ue.AnimPoseEvaluationOptions() for _ in modes]
for opt, mode in zip(options, modes):
    opt.set_editor_property('evaluation_type', mode)
peaks = [0, 0]
scale_errors = [0, 0]
records = [None, None]
total = 0
for clip in index['clips']:
    name = clip['name']
    asset = lib.load_asset(root + '/' + clip['group'] + '/' + name)
    assert asset.get_editor_property('skeleton') == skeleton, name
    assert abs(asset.get_play_length() - (clip['frames'] - 1) / 60) < .001, name
    markers = ue.AnimationLibrary.get_animation_sync_markers_for_track(asset, 'Grip')
    assert len(markers) == len(clip['events']), name
    data = json.loads((folder / (name + '.json')).read_text())
    for t, targets in data['check'].items():
        f = int(t)
        for key, rows in data['tracks'].items():
            if key in index['bones']:
                targets[key] = rows[f][:3]
        for i, opt in enumerate(options):
            pose = ext.get_anim_pose_at_time(asset, min(f / 60, asset.get_play_length()), opt)
            for key, (x, y, z) in targets.items():
                joint = ext.get_bone_pose(pose, key, ue.AnimPoseSpaces.WORLD)
                p = joint.translation
                error = math.dist((100*x, 100*z, 100*y), (p.x, p.y, p.z)) * 10
                total += 1
                if error > peaks[i]:
                    peaks[i] = error
                    records[i] = (name, key, f, (x, y, z), (p.x, p.y, p.z))
                if key in index['bones']:
                    sx, sy, sz = data['tracks'][key][f][7:]
                    scale = joint.scale3d
                    delta = math.dist((sx, sz, sy), (scale.x, scale.y, scale.z))
                    scale_errors[i] = max(delta, scale_errors[i])
                elif '_03_' in key:
                    sx, sy, sz = data['tracks'][key][f][4:]
                    scale = joint.scale3d
                    delta = math.dist((sy, sx, sz), (scale.x, scale.y, scale.z))
                    assert delta < .005, (name, key, f, (sy, sx, sz), scale, delta)
                    scale_errors[i] = max(delta, scale_errors[i])
            if not f:
                for key in index['bones'].keys() - targets.keys():
                    scale = ext.get_bone_pose(pose, key, ue.AnimPoseSpaces.WORLD).scale3d
                    assert max(abs(scale.x), abs(scale.y), abs(scale.z)) < .001, (name, key, scale)
ue.log(f'Handcraft | {len(index["clips"])} interactions, {total} position samples, peak errors in mm {peaks}, scale errors {scale_errors}')
ue.log(f'Handcraft | Worst samples {records}')
assert peaks[0] < .1 and peaks[1] < .5 and max(scale_errors) < .005
ue.log('Handcraft | PASS')

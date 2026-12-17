from pathlib import Path
import json
import sys
import unreal as ue

base = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fbx_assets import importer, lib, say

folder = base / '.work/interactions'
source = folder / 'fbx'
index = json.loads((folder / 'index.json').read_text())
destination = '/Handcraft/Interactions'
args = ue.SystemLibrary.get_command_line().split()
refresh = '-HandcraftRefresh' in args
selection = next((arg.split('=', 1)[1].split(',') for arg in args if arg.startswith('-HandcraftOnly=')), [])
mesh = importer(source / 'InteractionHands.fbx', destination, replace=refresh and not selection)
skeleton = mesh.get_editor_property('skeleton')
slots = list(mesh.get_editor_property('materials'))
for i, slot in enumerate(slots):
    label = str(slot.get_editor_property('material_slot_name')).split('.')[0]
    material = lib.load_asset('/Handcraft/Materials/' + label)
    assert material, label
    slot.set_editor_property('material_interface', material)
    slots[i] = slot
mesh.set_editor_property('materials', slots)
lib.save_loaded_asset(mesh, False)
lib.save_loaded_asset(skeleton, False)

anim = ue.AnimationLibrary
clips = [clip for clip in index['clips'] if not selection or clip['id'] in selection]
assert clips
for clip in clips:
    name = clip['name']
    sequence = importer(source / (name + '.fbx'), destination + '/' + clip['group'], skeleton, refresh)
    assert sequence.get_editor_property('skeleton') == skeleton, name
    assert abs(sequence.get_play_length() - (clip['frames']-1)/60) < .001, name
    for field in ('id', 'side', 'label', 'group', 'loop'):
        lib.set_metadata_tag(sequence, 'Handcraft_' + field, str(clip[field]))
    lib.set_metadata_tag(sequence, 'Handcraft_layer', 'Interactions')
    track = 'Grip'
    if not anim.is_valid_anim_notify_track_name(sequence, track):
        anim.add_animation_notify_track(sequence, track, ue.LinearColor(.92, .32, .12, 1.))
    anim.remove_animation_sync_markers_by_track(sequence, track)
    for event in clip['events']:
        time = min(sequence.get_play_length(), event['frame']/60)
        anim.add_animation_sync_marker(sequence, event['label'], time, track)
    lib.save_loaded_asset(sequence, False)
lib.save_loaded_asset(skeleton, False)
say('Imported', len(clips), 'interactions')

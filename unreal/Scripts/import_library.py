from pathlib import Path
import json
import unreal as ue

base = Path(__file__).resolve().parents[2]
catalog = json.loads((base / "library/catalog.json").read_text())
src = base / 'unreal/Plugins/Handcraft/SourceArt'
prefix = '/Handcraft'
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fbx_assets import tools, lib, say, importer

mesh=importer(src/'ReferenceHands.fbx',prefix+'/Rig')
skel=mesh.get_editor_property('skeleton')
assert skel is not None
lib.save_loaded_asset(skel,False)
lib.save_loaded_asset(mesh,False)
say('SK',mesh.get_name(),skel.get_path_name(),'bounds',mesh.get_bounds())
say('slots',[str(m.get_editor_property('material_slot_name')) for m in mesh.get_editor_property('materials')])
def material(slot,roughness,metal):
    path=prefix+'/Materials'
    dest=path+'/'+slot
    if lib.does_asset_exist(dest):return lib.load_asset(dest)
    mat=tools.create_asset(slot,path,ue.Material,ue.MaterialFactoryNew())
    graph=ue.MaterialEditingLibrary
    color=graph.create_material_expression(mat,ue.MaterialExpressionVertexColor,-430,-180)
    ok=graph.connect_material_property(color,'',ue.MaterialProperty.MP_BASE_COLOR)
    assert ok,slot
    for i,(channel,value) in enumerate(((ue.MaterialProperty.MP_ROUGHNESS,roughness),(ue.MaterialProperty.MP_METALLIC,metal))):
        v=graph.create_material_expression(mat,ue.MaterialExpressionConstant,-380,103+i*146)
        v.set_editor_property('r',value)
        assert graph.connect_material_property(v,'',channel)
    graph.layout_material_expressions(mat)
    graph.set_material_usage(mat,ue.MaterialUsage.MATUSAGE_SKELETAL_MESH)

    lib.save_loaded_asset(mat,False)
    return mat
params={'Lining':(.52,.07),'Porcelain':(.34,.15),'Sole':(.58,.03),'Titanium':(.29,.72),'Signal':(.27,.32),'Crease':(.58,.07),'Bronze':(.3,.7),'Frost':(.25,.18)}
slots=list(mesh.get_editor_property('materials'))
for i,s in enumerate(slots):
    slot=str(s.get_editor_property('material_slot_name'))
    mat=material(slot,*params[slot])
    ue.MaterialEditingLibrary.set_material_usage(mat,ue.MaterialUsage.MATUSAGE_SKELETAL_MESH)
    lib.save_loaded_asset(mat,False)
    s.set_editor_property('material_interface',mat)
    slots[i]=s
mesh.set_editor_property('materials',slots)
for slot in mesh.get_editor_property('materials'):
    say('applied',slot.get_editor_property('material_interface'))
    assert slot.get_editor_property('material_interface')
lib.save_loaded_asset(mesh,False)
al=ue.AnimationLibrary
count=0
for take in catalog['takes']:
    for layer,key in (('Fingers','handClips'),('Wrist','wristClips')):
        for side,name in take[key].items():
            a=importer(src/layer/(name+'.fbx'),prefix+'/'+layer,skel)
            if a.get_editor_property('skeleton')!=skel or abs(a.get_play_length()-take['duration'])>.001:
                raise RuntimeError((name,a.get_play_length(),take['duration']))
            for field in ('id','label','group','entry','exit','loop'):
                lib.set_metadata_tag(a,'Handcraft_'+field,str(take[field]))
            lib.set_metadata_tag(a,'Handcraft_side',side)
            lib.set_metadata_tag(a,'Handcraft_layer',layer)
            track='Grip'
            if not al.is_valid_anim_notify_track_name(a,track):
                al.add_animation_notify_track(a,track,ue.LinearColor(.92,.32,.12,1.))
            al.remove_animation_sync_markers_by_track(a,track)
            for event in take['events']:
                al.add_animation_sync_marker(a,event['label'],min(a.get_play_length(),event['frame']/60),track)
            lib.save_loaded_asset(a,False)
            count+=1
lib.save_loaded_asset(skel,False)
say('Imported',count,'layers')

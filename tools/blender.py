from pathlib import Path
from math import pi
import argparse,sys,struct,json,uuid
import bpy
from mathutils import Vector,Matrix,Quaternion
import numpy as np
sys.path.insert(0,str(Path(__file__).parent))
from compose import unpack,LIB
def options():
    p=argparse.ArgumentParser()
    p.add_argument('--out',type=Path,default=LIB.parent/'blender')
    p.add_argument('--fbx',action='store_true')
    p.add_argument('--only',nargs='+',help='Restrict the optional FBX exports to selected action names')
    return p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
args=options()
dest=args.out.resolve()
dest.mkdir(exist_ok=True,parents=True)
doc,buf=unpack(LIB/'hands.glb')
catalog_items={m['id']:m for m in json.loads((LIB/'catalog.json').read_text())['takes']}
for clip in doc['animations']:
    spec=clip['extras']
    clip['extras']={**catalog_items[spec['id']],**spec}
def data(i):
    a=doc['accessors'][i]
    v=doc['bufferViews'][a['bufferView']]
    kind={5126:'<f4',5123:'<u2',5121:'u1'}[a['componentType']]
    width=dict(SCALAR=1,VEC3=3,VEC4=4,MAT4=16)[a['type']]
    off=a.get('byteOffset',0)+v.get('byteOffset',0)
    return np.frombuffer(buf,dtype=kind,count=a['count']*width,offset=off).reshape((-1,width))
def xyzw(t):
    x,y,z,w=t
    return Quaternion((w,x,y,z)).normalized()
nodes=doc['nodes']
parents={j:i for i,x in enumerate(nodes) for j in x.get('children',[])}
names=[x['name'] for x in nodes]
C=Matrix.Rotation(pi/2,4,'X')

F=Matrix.Rotation(-pi/2,4,'Z')
L=F.to_quaternion()
shortcuts=[xyzw(n.get('rotation',(0.,0.,0.,1.))) for n in nodes]
def kinematics(rots):
    glob={}
    for i,x in enumerate(nodes):
        if 'mesh' in x:continue
        base=glob[parents[i]] if i else Matrix.Identity(4)
        loc=Vector(x.get('translation',[0]*3))*100.
        glob[i]=base@Matrix.Translation(loc)@rots.get(i,shortcuts[i]).to_matrix().to_4x4()
    return glob
bind=kinematics({})
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=60
sc.render.fps_base=1.
sc.frame_start=0
sc.unit_settings.system='METRIC'
sc.unit_settings.scale_length=.01
sc.unit_settings.length_unit='CENTIMETERS'
arm=bpy.data.objects.new('Armature',bpy.data.armatures.new('Reference hands'))
sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm
arm.select_set(True)
arm.data.display_type='STICK'
bpy.ops.object.mode_set(mode='EDIT')
edit={}
for i,m in bind.items():
    bone=arm.data.edit_bones.new(names[i])
    edit[i]=bone
    if i:bone.parent=edit[parents[i]]

    length=nodes[i].get('extras',{}).get('lengthM',.128 if i else .032)*100
    bone.tail=(0,length,0)
    b=C@m@F
    if names[i].startswith('lowerarm'):
        b.translation-=b.col[1].to_3d()*length
    bone.matrix=b
    bone.length=length
    bone.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT')
for s in 'lr':
    for title,prefix in [('Wrist','hand_'),('Forearm','lowerarm_'),('Fingers','')]:
        col=arm.data.collections.new(('Left' if s=='l' else 'Right')+' · '+title)
        for b in arm.data.bones:
            if b.name.endswith('_'+s) and (b.name.startswith(prefix) if prefix else '_0' in b.name):col.assign(b)
for b in arm.pose.bones:b.rotation_mode='QUATERNION'
mats=[]
for m in doc['materials']:
    a=m['pbrMetallicRoughness']
    mat=bpy.data.materials.new(m['name'])
    mat.diffuse_color=a['baseColorFactor']
    mat.metallic=a['metallicFactor']
    mat.roughness=a['roughnessFactor']
    if not mat.node_tree:mat.use_nodes=True
    tree=mat.node_tree
    shader=next(x for x in tree.nodes if x.type=='BSDF_PRINCIPLED')
    shader.inputs['Roughness'].default_value=mat.roughness
    shader.inputs['Metallic'].default_value=mat.metallic
    v=tree.nodes.new('ShaderNodeVertexColor')
    v.layer_name='Shell color'
    v.location=(-590,290)
    tree.links.new(v.outputs[0],shader.inputs['Base Color'])
    mats.append(mat)
meshes=[]
for node in nodes:
    if 'mesh' not in node:continue
    prim=doc['meshes'][node['mesh']]['primitives']
    joints=doc['skins'][node['skin']]['joints']
    vertices=[];faces=[];normals=[];colors=[];groups=[[] for _ in joints];face_mats=[]
    for p in prim:
        attrs={k:data(i) for k,i in p['attributes'].items()}
        offset=len(vertices)
        v=attrs['POSITION']
        vertices.extend((v[:,[0,2,1]]*[100,-100,100]).tolist())
        normals.extend((attrs['NORMAL'][:,[0,2,1]]*[1,-1,1]).tolist())
        rgb=attrs['COLOR_0']*np.array(mats[p['material']].diffuse_color[:3])
        colors.extend(np.column_stack([rgb,np.ones(len(v))]).tolist())
        assert np.all(attrs['WEIGHTS_0'][:,0]==1)
        for idx,k in enumerate(attrs['JOINTS_0'][:,0]):groups[k].append(offset+idx)
        tris=data(p['indices']).astype(np.int32).reshape((-1,3))
        faces.extend((tris+offset).tolist())
        face_mats.extend([p['material']]*len(tris))
    mesh=bpy.data.meshes.new(node['name'])
    mesh.from_pydata(vertices,[],faces)
    for mat in mats:mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index',face_mats)
    mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
    rgb=mesh.color_attributes.new(name='Shell color',domain='POINT',type='FLOAT_COLOR')
    rgb.data.foreach_set('color',np.array(colors,np.float32).ravel())
    mesh.color_attributes.active_color=rgb
    mesh.update()
    mesh.normals_split_custom_set_from_vertices(normals)
    ob=bpy.data.objects.new(node['name'],mesh)
    sc.collection.objects.link(ob)
    meshes.append(ob)
    ob.parent=arm
    for i,indices in zip(joints,groups):
        group=ob.vertex_groups.new(name=names[i])
        if indices:group.add(indices,1.0,'REPLACE')
    ob.modifiers.new('Hand deformation','ARMATURE').object=arm
arm.animation_data_create()
def select(a):
    arm.animation_data.action=None

    for b in arm.pose.bones:b.matrix_basis=Matrix.Identity(4)
    if a:
        arm.animation_data.action=a
        arm.animation_data.action_slot=a.slots[0]
        sc.frame_end=int(a.frame_end)
    sc.frame_set(0)
def layers(clip):
    return {c['target']['node']:data(clip['samplers'][c['sampler']]['output']) for c in clip['channels']}
cats={}
def catalog(group,part):
    path='Handcraft/'+group+'/'+part
    key=str(uuid.uuid5(uuid.NAMESPACE_URL,'handcraft/'+path))
    cats[path]=key
    return key
for clip in doc['animations']:
    meta=clip['extras'];span=meta['lastFrame'];action=bpy.data.actions.new(clip['name'])
    slot=action.slots.new(id_type='OBJECT',name=arm.name)
    bag=action.layers.new('Handcraft').strips.new(type='KEYFRAME').channelbags.new(slot)
    kind=meta['mask'].capitalize()
    side='Left' if meta['side']=='l' else 'Right'
    for idx,key in layers(clip).items():
        path=arm.pose.bones[names[idx]].path_from_id('rotation_quaternion')

        A=L.inverted()@shortcuts[idx].inverted()
        seq=[]
        for t,row in enumerate(key):
            value=(A@xyzw(row)@L).normalized()
            if seq and seq[-1].dot(value)<0:value.negate()
            seq.append(value)
        values=np.asarray(seq,dtype='f')
        for j in range(4):
            curve=bag.fcurves.new(path,index=j,group_name=names[idx])
            curve.keyframe_points.add(count=len(seq))
            coords=np.column_stack([np.arange(len(seq)),values[:,j]]).astype('f')
            curve.keyframe_points.foreach_set('co',coords.ravel())
            linear=bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value
            curve.keyframe_points.foreach_set('interpolation',np.full(len(seq),linear,np.int32))
            curve.update()
    action.use_fake_user=True
    action.use_frame_range=True
    action.frame_start=0
    action.frame_end=span
    action.use_cyclic=bool(meta['loop'])
    action['group']=meta['group']
    action['side']=meta['side']
    action['mask']=meta['mask']
    action['sourceRate']=60
    action['entry']=meta.get('entry','')
    action['exit']=meta.get('exit','')
    action['contacts']=json.dumps(meta.get('contacts',[]))
    for e in meta['events']:action.pose_markers.new(e['label']).frame=e['frame']
    action.asset_mark()
    action.asset_data.catalog_id=catalog(meta['group'],kind)
    action.asset_data.description=meta['label']+' · '+side+' · '+kind+'. '+meta['description']
    for tag in [side,kind,meta['group']]:action.asset_data.tags.new(tag)

maximum=0.
for clip in doc['animations']:
    a=bpy.data.actions[clip['name']]
    select(a)
    original=layers(clip)
    for t in {0,int(a.frame_end),int(.41*a.frame_end),*[e['frame'] for e in clip['extras']['events']]}:
        sc.frame_set(t)
        fk=kinematics({i:xyzw(values[t]) for i,values in original.items()})
        for j,m in fk.items():
            if j==0 or names[j].startswith('lowerarm'):continue
            actual=arm.pose.bones[names[j]]
            expected=C@m@F
            err=max((actual.head-expected.translation).length,(actual.tail-(expected@Vector((0,actual.length,0)))).length)/100.
            maximum=max(err,maximum)
            if err>1e-5:raise RuntimeError((a.name,t,names[j],err))
print('Evaluated',len(doc['animations']),'actions. Max endpoint error in meters',maximum,flush=True)
text=bpy.data.texts.new('Start here')
text.write("""Handcraft library
60 frames per second, starting at zero. Length unit is one centimeter.

Select the armature. Use the Action Editor to audition a finger action.
The suffix l or r chooses the hand. A second action ending in _wrist
holds the optional wrist layer. Use a second NLA track with Replace
at influence 1 for that layer. The sets of bones are disjoint.
The pose markers record performance events in local frames.

Set the preview range to the selected action before looping.
Use the original finger tracks alongside your own hand placement.
Object placement, object animation and full body IK stay in your scene.
See the included catalog for the reference object sizes and contact frames.
""")
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.color_type='VERTEX'
            space.shading.light='STUDIO'
            space.clip_start=.04
            space.clip_end=500.
            reg=space.region_3d
            reg.view_location=Vector((2,0,0))
            reg.view_distance=58.
            reg.view_rotation=Vector((.61,.84,-.28)).to_track_quat('-Z','Y')
        elif area.type=='DOPESHEET_EDITOR' and screen.name=='Animation':area.spaces.active.ui_mode='ACTION'
select(bpy.data.actions['Loop_r'])
sc.frame_set(102)
bpy.context.preferences.filepaths.save_version=0
assetfile=dest/'blender_assets.cats.txt'
assetfile.write_text('VERSION 1\n\n'+''.join(f"{v}:{k}:{k.replace('/','-')}\n" for k,v in sorted(cats.items())))

from surface import apply_surface
for m in mats:apply_surface(m)
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Handcraft.blend'),compress=True,copy=True)
if args.fbx:
    d=LIB.parent/'unreal/Plugins/Handcraft/SourceArt'
    d.mkdir(exist_ok=True)
    def export(path,animated):
        bpy.ops.export_scene.fbx(filepath=str(path),use_selection=True,apply_unit_scale=True,apply_scale_options='FBX_SCALE_UNITS',
            object_types={'ARMATURE','MESH'},add_leaf_bones=False,use_armature_deform_only=False,bake_anim=animated,
            bake_anim_use_all_bones=True,bake_anim_force_startend_keying=True,bake_anim_use_all_actions=False,
            bake_anim_use_nla_strips=False,bake_anim_step=1,bake_anim_simplify_factor=0.,axis_forward='-Y',axis_up='Z',
            use_custom_props=False,colors_type='SRGB',prioritize_active_color=True,mesh_smooth_type='FACE')
    select(None)
    for ob in meshes:ob.select_set(True)
    arm.data.pose_position='REST'
    export(d/'ReferenceHands.fbx',False)
    for ob in meshes:ob.select_set(False)
    arm.data.pose_position='POSE'

    from io_scene_fbx import export_fbx_bin
    native=export_fbx_bin.fbx_animations_do
    tracks={c['name']:{names[j] for j in layers(c)} for c in doc['animations']}
    for name,ids in tracks.items():
        if name.endswith('_wrist'):
            side=next(iter(ids))[-1]
            ids.update(['root','lowerarm_'+side])
    def filtered(scene_data,*a,**kw):
        stack,curves,layer,_,t0,t1=native(scene_data,*a,**kw)
        name=arm.animation_data.action.name
        keep={o.key for o in scene_data.objects if o.is_bone and o.bdata.name in tracks[name]}
        result={}
        for key,(aux,entries) in curves.items():
            if key not in keep:continue
            rot={k:v for k,v in entries.items() if k in ('Lcl Rotation',b'Lcl Rotation')}
            if len(rot)!=1:raise RuntimeError('Missing rotation curve group')
            result[key]=(aux,rot)
        if len(result)!=len(tracks[name]):raise RuntimeError('Wrong number of exported joints')

        select(None)
        return stack,result,layer,name.encode(),t0,t1
    export_fbx_bin.fbx_animations_do=filtered
    try:
        for k in args.only or [c['name'] for c in doc['animations']]:
            a=bpy.data.actions[k]
            select(a)
            folder=d/('Wrist' if a['mask']=='wrist' else 'Fingers')
            folder.mkdir(exist_ok=True)
            export(folder/(k+'.fbx'),True)
    finally:export_fbx_bin.fbx_animations_do=native
    print('FBX export complete')

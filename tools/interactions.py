from pathlib import Path
from math import pi, dist
import json, sys, argparse, uuid
import bpy
from mathutils import Matrix, Quaternion, Vector
import numpy as np

root=Path(__file__).resolve().parents[1]
folder=root/'.work/interactions'
parser=argparse.ArgumentParser()
parser.add_argument('--fbx',action='store_true')
parser.add_argument('--only',nargs='*')
parser.add_argument('--animations-only',action='store_true')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
index=json.loads((folder/'index.json').read_text())
clips=index['clips']
controls=index['bones']
C=Matrix.Rotation(pi/2,4,'X')
F=Matrix.Rotation(-pi/2,4,'Z')
L=F.to_quaternion()
def xyz(p):
    return Vector((100*p[0],-100*p[2],100*p[1]))
def quat(q):
    return Quaternion((q[3],q[0],q[1],q[2])).normalized()
def prop_rotation(q):
    return Quaternion((q[3],q[0],-q[2],q[1])).normalized()
def track_data(meta):
    return json.loads((folder/(meta['name']+'.json')).read_text())
def reset(action=None):
    arm.animation_data.action=None
    for bone in arm.pose.bones:bone.matrix_basis=Matrix.Identity(4)
    if action:
        arm.animation_data.action=action
        arm.animation_data.action_slot=action.slots[0]
        scene.frame_end=int(action.frame_end)
    scene.frame_set(0)
def surface(label,verts,tris,normals,colors,slots,weights):
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata(verts,[],tris)
    names=list(dict.fromkeys(slots))
    for slot in names:mesh.materials.append(bpy.data.materials[slot])
    mesh.polygons.foreach_set('material_index',np.array([names.index(k) for k in slots],dtype=np.int32))
    mesh.polygons.foreach_set('use_smooth',np.ones(len(tris),bool))
    rgb=mesh.color_attributes.new(name='Shell color',domain='POINT',type='FLOAT_COLOR')
    rgb.data.foreach_set('color',np.array(colors,np.float32).ravel())
    mesh.color_attributes.active_color=rgb
    uv=mesh.uv_layers.new(name='Surface')
    points=np.array(verts)
    uv.data.foreach_set('uv',np.array(points[np.array(tris).ravel(),:2]*.1,np.float32).ravel())
    mesh.update()
    if normals:mesh.normals_split_custom_set_from_vertices(normals)
    ob=bpy.data.objects.new(label,mesh)
    scene.collection.objects.link(ob)
    ob.parent=arm
    for key,levels in weights.items():
        group=ob.vertex_groups.new(name=key)
        for w,indices in levels.items():group.add(indices,float(w),'REPLACE')
    ob.modifiers.new('Interaction','ARMATURE').object=arm
    return ob
def props():
    parts=json.loads((folder/'meshes.json').read_text())
    vertices,faces,normals,colors,slots,weights=[],[],[],[],[],{}
    for key,items in parts.items():
        start=len(vertices)
        for item in items:
            offset=len(vertices)
            v=np.array(item['pos']).reshape((-1,3))[:,[0,2,1]]*[100,-100,100]
            vertices.extend(v.tolist())
            normals.extend((np.array(item['norm']).reshape((-1,3))[:,[0,2,1]]*[1,-1,1]).tolist())
            colors.extend([item['color']+[1]]*len(v))
            tri=(np.array(item['indices']).reshape((-1,3))+offset).tolist()
            faces.extend(tri)
            slots.extend([item['slot']]*len(tri))
        weights[key]={1:list(range(start,len(vertices)))}
    surface('Props',vertices,faces,normals,colors,slots,weights)

def deform():
    for label,g in json.loads((folder/'deform.json').read_text()).items():
        coords=np.array(g['pos']).reshape((-1,3))[:,[0,2,1]]*[100,-100,100]
        norms=np.array(g['norm']).reshape((-1,3))[:,[0,2,1]]*[1,-1,1]
        colors=np.column_stack([np.array(g['colors']).reshape((-1,3)),np.ones(len(coords))])
        tris=np.array(g['indices']).reshape((-1,3))
        if label=='Graphite':
            tris=np.vstack((tris,tris[:,::-1]))
        weights={}
        for i,rows in enumerate(g['weights']):
            for key,w in rows:
                weights.setdefault(key,{}).setdefault(w,[]).append(i)
        surface(label,coords.tolist(),tris.tolist(),norms.tolist(),colors,[g['slot']]*len(tris),weights)

def prepare():
    reset()
    for action in list(bpy.data.actions):bpy.data.actions.remove(action)
    bpy.context.view_layer.objects.active=arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for key,origin in controls.items():
        b=arm.data.edit_bones.new(key)
        b.parent=arm.data.edit_bones['root']
        b.head=xyz(origin)
        b.tail=b.head+Vector((0,1,0))
    bpy.ops.object.mode_set(mode='OBJECT')
    for head,title in (('rope_','Rope'),('stroke_','Graphite'),('prop_','Props')):
        collection=arm.data.collections.new(title)
        for key in controls:
            if key.startswith(head):collection.assign(arm.data.bones[key])
    for b in arm.pose.bones:b.rotation_mode='QUATERNION'
    props()
    deform()
    doc=bpy.data.texts.get('Start here') or bpy.data.texts.new('Start here')
    doc.clear()
    doc.write("""Handcraft interactions

Choose a motion on Armature in the Action Editor. Set the playback range to the action.
Each action carries hands, forearms and the matching props on one timeline at 60 fps.
The suffix identifies the lead hand. Rope joints deform Braid. The stroke joints draw on the page.
The original finger and wrist layers live in Handcraft.blend.
""")

def curve_set(bag,bone,channel,rows):
    path=bone.path_from_id(channel)
    values=np.array(rows,np.float32)
    n=len(values)
    linear=bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value
    for axis,col in enumerate(values.T):
        curve=bag.fcurves.new(path,index=axis,group_name=bone.name)
        if n>1 and np.ptp(col)<1e-7:col=col[:1]
        curve.keyframe_points.add(count=len(col))
        curve.keyframe_points.foreach_set('co',np.column_stack((np.arange(len(col)),col)).astype(np.float32).ravel())
        curve.keyframe_points.foreach_set('interpolation',np.full(len(col),linear,np.int32))
        curve.update()
def rotations(bag,bone,seq):
    for a,b in zip(seq,seq[1:]):
        if a.dot(b)<0:b.negate()
    curve_set(bag,bone,'rotation_quaternion',seq)

def make_action(m,data):
    tracks=data['tracks']
    action=bpy.data.actions.new(m['name'])
    slot=action.slots.new(id_type='OBJECT',name=arm.name)
    bag=action.layers.new('Interactions').strips.new(type='KEYFRAME').channelbags.new(slot)
    for bone in arm.pose.bones:
        key=bone.name
        rows=tracks.get(key)
        if key=='root':continue
        if rows is None:
            if key in controls or key.startswith('lowerarm'):
                curve_set(bag,bone,'scale',[(.0001,)*3])
                if key in controls:curve_set(bag,bone,'location',[-xyz(controls[key])])
            continue
        if key.startswith('lowerarm'):
            poses=[]
            inverse=bone.bone.matrix_local.inverted()
            for row in rows:
                mat=C@quat(row[3:]).to_matrix().to_4x4()@F
                mat.translation=xyz(row)-mat.col[1].to_3d()*bone.bone.length
                poses.append(inverse@mat)
            curve_set(bag,bone,'location',[x.translation for x in poses])
            rotations(bag,bone,[x.to_quaternion() for x in poses])
            curve_set(bag,bone,'scale',[(1.,)*3])
        elif key in controls:
            offset=xyz(controls[key])
            curve_set(bag,bone,'location',[xyz(row)-offset for row in rows])
            rotations(bag,bone,[prop_rotation(row[3:]) for row in rows])
            curve_set(bag,bone,'scale',[(row[7],row[9],row[8]) for row in rows])
        else:
            base=L.inverted()@quat(index['rest'][key]).inverted()
            rotations(bag,bone,[(base@quat(row)@L).normalized() for row in rows])
            if len(rows[0])==7:
                curve_set(bag,bone,'scale',[(row[5],row[4],row[6]) for row in rows])
    action.use_fake_user=True
    action.use_frame_range=True
    action.frame_start=0
    action.frame_end=m['frames']-1
    action.use_cyclic=bool(m['loop'])
    for key in ('id','group','side','label'):action[key]=m[key]
    for e in m['events']:action.pose_markers.new(e['label']).frame=e['frame']
    action.asset_mark()
    action.asset_data.description=m['label']+' with synchronized contacts, 60 fps'
    action.asset_data.catalog_id=str(uuid.uuid5(uuid.NAMESPACE_URL,'handcraft/Handcraft/'+m['group']+'/Interactions'))
    return action

def verify(m,data):
    reset(bpy.data.actions[m['name']])
    worst=0
    for frame,points in data['check'].items():
        f=int(frame)
        scene.frame_set(f)
        for key,row in data['tracks'].items():
            pose=arm.pose.bones[key]
            if key in controls:
                goal=xyz(row[f])
                assert dist(pose.scale,(row[f][7],row[f][9],row[f][8]))<.0001,(key,f)
            elif key in points:
                goal=xyz(points[key])
                if len(row[f])==7:
                    assert dist(pose.scale,(row[f][5],row[f][4],row[f][6]))<.0001,(key,f)
            else:continue
            err=dist(pose.matrix.translation,goal)*10
            worst=max(worst,err)
            if err>.008:raise ValueError((m['name'],key,f,err,pose.matrix.translation,goal))
    return worst

def export(name,anim):
    path=folder/'fbx'/(name+'.fbx')
    bpy.ops.export_scene.fbx(filepath=str(path),use_selection=True,apply_unit_scale=True,apply_scale_options='FBX_SCALE_UNITS',
        object_types={'ARMATURE','MESH'},add_leaf_bones=False,use_armature_deform_only=False,bake_anim=anim,
        bake_anim_use_all_bones=True,bake_anim_force_startend_keying=True,bake_anim_use_all_actions=False,
        bake_anim_use_nla_strips=False,bake_anim_step=1,bake_anim_simplify_factor=.001,axis_forward='-Y',axis_up='Z',
        use_custom_props=False,colors_type='SRGB',prioritize_active_color=True,mesh_smooth_type='FACE')

def initialize():
    select=bpy.data.actions['HC_Line_r']
    reset(select)
    scene.frame_set(75)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.overlay.show_overlays=False
                space.shading.color_type='VERTEX'
                space.shading.light='STUDIO'
                space.shading.show_cavity=True
                space.shading.cavity_type='WORLD'
                space.clip_start=.02
                space.clip_end=700
                reg=space.region_3d
                reg.view_location=Vector((7.25,2.84,-1.27))
                reg.view_distance=49
                reg.view_rotation=Quaternion((.232498,.207287,.503142,.806117)).normalized()
            elif area.type=='DOPESHEET_EDITOR' and screen.name=='Layout':
                area.spaces.active.ui_mode='ACTION'
    bpy.context.preferences.filepaths.save_version=0
    path=root/'blender/blender_assets.cats.txt'
    lines=path.read_text().splitlines()
    for group in sorted({m['group'] for m in clips}):
        label=f'Handcraft/{group}/Interactions'
        uid=uuid.uuid5(uuid.NAMESPACE_URL,'handcraft/'+label)
        line=f"{uid}:{label}:{label.replace('/','-')}"
        if line not in lines:lines.append(line)
    path.write_text('\n'.join(lines)+'\n')
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,copy=True)

target=root/'blender/Interactions.blend'
bpy.ops.wm.open_mainfile(filepath=str(target if args.animations_only else root/'blender/Handcraft.blend'),load_ui=True)
scene=bpy.context.scene
arm=bpy.data.objects['Armature']
if not args.animations_only:prepare()
for ob in bpy.data.objects:ob.select_set(ob==arm)
meshes=[x for x in bpy.data.objects if x.type=='MESH']
def disable(state):
    for obj in meshes:obj.hide_viewport=state
disable(True)
work=[m for m in clips if not args.only or m['name'] in args.only]
if not args.animations_only:
    peak=0
    for i,m in enumerate(work):
        data=track_data(m)
        make_action(m,data)
        peak=max(peak,verify(m,data))
        if i%10==0:print('Checked',i+1,m['name'],round(peak,6),flush=True)
    print('Verified',len(work),'actions. Maximum joint position error in mm',peak,flush=True)
    if not args.only:
        disable(False)
        initialize()
if args.fbx:
    reset()
    if not args.animations_only:
        disable(False)
        bpy.context.view_layer.update()
        for ob in meshes:ob.select_set(True)
        arm.data.pose_position='REST'
        export('InteractionHands',False)
        arm.data.pose_position='POSE'
        for ob in meshes:ob.select_set(False)
    disable(True)
    for m in work:
        reset(bpy.data.actions[m['name']])
        export(m['name'],True)
        print('Baked',m['name'],flush=True)

import json
import math
import sys
from pathlib import Path
import unreal as ue
base=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(base/'tools'))
from compose import channels, unpack
root='/Handcraft'
lib=ue.EditorAssetLibrary
ue.AssetRegistryHelpers.get_asset_registry().scan_paths_synchronous([root],True)
mesh=lib.load_asset(root+'/Rig/ReferenceHands')
skel=mesh.get_editor_property('skeleton')
slots=mesh.get_editor_property('materials')
assert len(slots)==8 and all(s.get_editor_property('material_interface').get_path_name().startswith(root+'/Materials/') for s in slots)
catalog=json.loads((base/'library/catalog.json').read_text())
g,b=unpack(base/'library/hands.glb')
animations={a['name']:a for a in g['animations']}
parents={k:i for i,node in enumerate(g['nodes']) for k in node.get('children',[])}
def mul(p,q):
    a,b,c,d=p
    x,y,z,w=q
    return d*x+a*w+b*z-c*y,d*y+b*w+c*x-a*z,d*z+c*w+a*y-b*x,d*w-a*x-b*y-c*z
def world(tracks,f):
    pose={}
    for i,n in enumerate(g['nodes']):
        if 'mesh' in n:continue
        p,r=pose[parents[i]] if i in parents else ((0,0,0),(0,0,0,1))
        d=(*n.get('translation',(0,0,0)),0.)
        w=mul(mul(r,d),(-r[0],-r[1],-r[2],r[3]))
        q=tracks[n['name']][f] if n['name'] in tracks else n.get('rotation',(0,0,0,1))
        pose[i]=tuple(x+y for x,y in zip(p,w)),mul(r,q)
    points={}
    for i,((x,y,z),r) in pose.items():
        n=g['nodes'][i]
        if n['name'].startswith('lowerarm_'):
            forearm=n.get('extras',{}).get('lengthM',.128)
            dx,dy,dz,_=mul(mul(r,(-forearm,0.,0.,0.)),(-r[0],-r[1],-r[2],r[3]))
            x+=dx
            y+=dy
            z+=dz
        points[n['name']]=(x*100,z*100,y*100)
    return points
ext=ue.AnimPoseExtensions
opt=ue.AnimPoseEvaluationOptions()
bad=[]
count=0
peak=0
for t in catalog['takes']:
    for layer,key in (('Fingers','handClips'),('Wrist','wristClips')):
        for name in t[key].values():
            a=lib.load_asset(root+'/'+layer+'/'+name)
            assert a.get_editor_property('skeleton')==skel,name
            assert abs(a.get_play_length()-t['duration'])<.001,name
            assert lib.get_metadata_tag(a,'Handcraft_id')==t['id'],name
            markers=ue.AnimationLibrary.get_animation_sync_markers_for_track(a,'Grip')
            assert len(markers)==len(t['events']),name
            tracks=dict(channels(g,b,animations[name]))
            last=t['frames']-1
            for f in sorted({0,last,last//2,last//4,last*3//4,*[e['frame'] for e in t['events']]}):
                pose=ext.get_anim_pose_at_time(a,min(f/60,a.get_play_length()),opt)
                for k,target in world(tracks,f).items():
                    p=ext.get_bone_pose(pose,k,ue.AnimPoseSpaces.WORLD).translation
                    delta=math.dist(target,(p.x,p.y,p.z))
                    peak=max(peak,delta)
                    count+=1
                    if delta>.06 and len(bad)<6:bad.append((name,f,k,delta,target,(p.x,p.y,p.z)))
ue.log('Handcraft | {} clips, {} joint samples, max error {:.6f} cm. Engine {}'.format(len(animations),count,peak,ue.SystemLibrary.get_engine_version()))
assert not bad,bad
ue.log('Handcraft | PASS')

import argparse,struct,json,math,sys
from pathlib import Path
LIB=Path(__file__).resolve().parents[1]/'library'
def unpack(path):
    data=path.read_bytes()
    magic,version,size,h,kind=struct.unpack_from('<4sIII4s',data)
    if (magic,version,size,kind)!=(b'glTF',2,len(data),b'JSON'):
        raise ValueError('Expected a glTF 2.0 binary file')
    return json.loads(data[20:20+h]),data[28+h:]
def save(path,doc,data):
    doc['buffers']=[{'byteLength':len(data)}]
    text=json.dumps(doc,separators=(',',':'),allow_nan=False).encode()
    text+=b' '*(-len(text)%4)
    b=struct.pack('<II',len(text),0x4e4f534a)+text+struct.pack('<II',len(data),0x004e4942)+data
    path.write_bytes(struct.pack('<4sII',b'glTF',2,len(b)+12)+b)
def channels(source,blob,clip):
    for ch in clip['channels']:
        s=clip['samplers'][ch['sampler']]
        a=source['accessors'][s['output']]
        if a['type']!='VEC4' or ch['target']['path']!='rotation':raise ValueError('Expected quaternion rotations')
        v=source['bufferViews'][a['bufferView']]
        start=v.get('byteOffset',0)+a.get('byteOffset',0)
        name=source['nodes'][ch['target']['node']]['name']
        yield name,list(struct.iter_unpack('<4f',blob[start:start+16*a['count']]))
def aligned(q,last):
    return tuple(-x for x in q) if last and sum(x*y for x,y in zip(last,q))<0 else q
def close(a,b):
    return max(abs(x-y) for x,y in zip(a,aligned(b,a)))<1.5e-5
def compose(plan,library=LIB):
    name=plan['name']
    if not isinstance(name,str) or not name.strip():raise ValueError('Name the take')
    side=plan['side']
    include=plan.get('wrist',False)
    if side not in ('l','r') or not isinstance(include,bool):raise ValueError('Use l or r and a boolean wrist setting')
    catalog=json.loads((library/'catalog.json').read_text())
    clips={m['id']:m for m in catalog['takes']}
    source,blob=unpack(library/catalog['bank'])
    lookup={a['name']:a for a in source['animations']}
    fps=catalog['rate']
    data={};timeline=[];events=[];windows=[];last=None;offset=0;anchor=None
    if not plan.get('sequence'):raise ValueError('Provide at least one take')
    for n,k in enumerate(plan['sequence']):
        if k not in clips:raise ValueError('Unknown action '+str(k))
        spec=clips[k]
        if last and spec['entry']!=last:
            raise ValueError(f"{k} starts in {spec['entry']}. Expected {last}. Choose an action with a matching entry.")
        last=spec['exit']
        tracks=[spec['handClips'][side]]
        if include:tracks.append(spec['wristClips'][side])
        for key in tracks:
            for bone,rows in channels(source,blob,lookup[key]):
                if len(rows)!=spec['frames']:raise ValueError(f'Wrong sample count in {key}')
                dst=data.setdefault(bone,[])
                if dst and not close(dst[-1],rows[0]):
                    raise ValueError('Unmatched rotation on '+bone+' entering '+k+'. Try the finger layer alone.')
                for q in rows[1 if n else 0:]:dst.append(aligned(q,dst[-1] if dst else None))
        for e in spec['events']:
            hit={**e,'frame':e['frame']+offset,'action':k,'part':n}
            events.append(hit)
            sync=plan.get('sync',{})
            if sync.get('part')==n and sync.get('event')==e['label']:
                if anchor is not None:raise ValueError('Ambiguous sync event')
                anchor=hit['frame']
        for w in spec['contacts']:
            windows.append(dict(w,action=k,first=w['first']+offset,last=w['last']+offset))
        timeline.append(dict(action=k,start=offset,end=offset+spec['frames']-1))
        offset+=spec['frames']-1
    if plan.get('sync'):
        if anchor is None:raise ValueError('The requested event was not found in this part')
        if type(plan['sync'].get('targetFrame')) is not int:raise ValueError('Expected a target frame at 60 Hz')
        place=plan['sync']['targetFrame']-anchor
    else:place=0
    metadata=dict(name=name,hand=side,rate=fps,frames=offset+1,mask=list(data),wrist=include,
        startOnHost=place,events=events,contacts=windows,parts=timeline)

    if anchor is not None:metadata.update(localSyncFrame=anchor,hostSyncFrame=place+anchor)
    return metadata,data
def write(out,metadata,curves,library=LIB):
    doc,base=unpack(library/'neutral.glb')
    indices={n['name']:i for i,n in enumerate(doc['nodes'])}
    binary=bytearray(base)
    def stream(values,kind):
        a=struct.pack('<'+'f'*len(values),*values)
        idx=len(doc['bufferViews'])
        doc['bufferViews'].append(dict(buffer=0,byteOffset=len(binary),byteLength=len(a)))
        binary.extend(a)
        acc=dict(componentType=5126,count=metadata['frames'],type=kind,bufferView=idx)
        if kind=='SCALAR':acc.update(min=[0.],max=[max(values)])
        doc['accessors'].append(acc)
        return len(doc['accessors'])-1
    time=stream([i/metadata['rate'] for i in range(metadata['frames'])],'SCALAR')
    samplers=[];ch=[]
    for bone,track in curves.items():
        if len(track)!=metadata['frames']:raise ValueError('Inconsistent length on '+bone)
        acc=stream([x for q in track for x in q],'VEC4')
        ch.append(dict(sampler=len(samplers),target=dict(node=indices[bone],path='rotation')))
        samplers.append(dict(input=time,output=acc,interpolation='LINEAR'))
    doc['animations']=[dict(name=metadata['name'],samplers=samplers,channels=ch,extras=metadata)]
    save(out,doc,binary)
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('plan',nargs='?',type=Path)
    p.add_argument('--id')
    p.add_argument('--side',choices=['l','r'],default='r')
    p.add_argument('--wrist',action='store_true')
    p.add_argument('--out',required=True,type=Path)
    p.add_argument('--curves',action='store_true',help='Include local xyzw keys in the timeline JSON')
    args=p.parse_args()
    if bool(args.plan)==bool(args.id):p.error('Choose one plan or --id')
    plan=json.loads(args.plan.read_text()) if args.plan else dict(name=args.id+'_'+args.side,sequence=[args.id],side=args.side,wrist=args.wrist)
    out=args.out
    if out.suffix!='.glb' or LIB in out.resolve().parents:p.error('Write a .glb outside the source library')
    if args.plan and args.plan.resolve()==out.with_suffix('.json').resolve():p.error('Output timeline conflicts with the plan')
    metadata,curves=compose(plan)
    out.parent.mkdir(exist_ok=True,parents=True)
    write(out,metadata,curves)
    if args.curves:metadata['xyzw']=curves
    out.with_suffix('.json').write_text(json.dumps(metadata,indent=2)+'\n')
    print(metadata['name'],len(curves),'rotation channels,',metadata['frames'],'frames, place on frame',metadata['startOnHost'])
if __name__=='__main__':main()

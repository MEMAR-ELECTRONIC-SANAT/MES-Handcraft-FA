def finish(mat,style):
    if mat.library or mat.get("surface") or not mat.use_nodes:return
    tree=mat.node_tree
    bsdf=next((n for n in tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not bsdf:return
    mat['surface']=style
    scale,frequency,amount,rough,metal,depth={
      "Satin shell":((.83,1.,.27),159,.136,.334,.125,.011),
      "Rubber":((.83,1.,.27),132,.31,.712,.032,.024),
      "Brushed alloy":((.83,.21,.29),177,.28,.339,.74,.01),
    }[style]
    def node(kind,name,x,y):
        n=tree.nodes.new(kind);n.label=name;n.name=name
        n.location=(bsdf.location.x+x,bsdf.location.y+y)
        return n
    link=tree.links.new
    gen=node('ShaderNodeTexCoord','Rest coordinates',-1490,-426)
    mul=node('ShaderNodeVectorMath','Grain direction',-1260,-426)
    mul.operation='MULTIPLY';mul.inputs[1].default_value=scale
    link(gen.outputs['Generated'],mul.inputs[0])
    grain=node('ShaderNodeTexNoise',style,-1020,-420)
    grain.inputs['Scale'].default_value=frequency
    grain.inputs['Roughness'].default_value=.613
    grain.inputs['Detail'].default_value=3.2
    link(mul.outputs[0],grain.inputs['Vector'])
    noise=grain.outputs['Fac']
    def adjust(text,amt,avg,x,y):
        nd=node('ShaderNodeMath',text,x,y);nd.operation='MULTIPLY_ADD'
        nd.inputs[1].default_value=amt;nd.inputs[2].default_value=avg-.5*amt
        link(noise,nd.inputs[0])
        return nd.outputs[0]
    speckle=adjust('Color variation',amount,1.,-775,-274)
    blend=node('ShaderNodeMixRGB','Base finish',-223,29)
    blend.blend_type='MULTIPLY'; blend.inputs[0].default_value=1.
    base=bsdf.inputs['Base Color']
    if len(base.links):
        src=base.links[0].from_socket
        src.node.location.x=min(bsdf.location.x-525,src.node.location.x)
        link(src,blend.inputs[1])
    else:blend.inputs[1].default_value=base.default_value
    link(speckle,blend.inputs[2]);link(blend.outputs[0],base)
    link(adjust('Roughness',amount*1.18,rough,-513,-307),bsdf.inputs['Roughness'])
    bsdf.inputs['Metallic'].default_value=metal
    bump=node('ShaderNodeBump','Surface relief',-235,-558)
    bump.inputs['Strength'].default_value=.202;bump.inputs['Distance'].default_value=depth
    link(noise,bump.inputs['Height']);link(bump.outputs[0],bsdf.inputs['Normal'])

def apply_surface(mat):
    kind = 'Rubber' if mat.name in ['Lining','Sole','Crease'] else 'Brushed alloy' if mat.name in ['Bronze','Titanium'] else 'Satin shell'
    finish(mat,kind)

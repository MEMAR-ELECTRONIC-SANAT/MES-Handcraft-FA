import unreal as ue

prefix='/Handcraft'
tools=ue.AssetToolsHelpers.get_asset_tools()
lib=ue.EditorAssetLibrary
def say(*args):ue.log('Handcraft | '+' '.join(str(a) for a in args))
ue.SystemLibrary.execute_console_command(None,'Interchange.FeatureFlags.Import.FBX 0')
ue.SystemLibrary.execute_console_command(None,'Interchange.FeatureFlags.Import.FBX.ToLevel 0')
ue.AssetRegistryHelpers.get_asset_registry().scan_paths_synchronous([prefix],True)
def importer(file,dest,skel=None,replace=False):
    loc=dest+'/'+file.stem
    if not replace and lib.does_asset_exist(loc):
        return lib.load_asset(loc)
    opt=ue.FbxImportUI()
    opt.automated_import_should_detect_type=False
    opt.mesh_type_to_import=ue.FBXImportType.FBXIT_ANIMATION if skel else ue.FBXImportType.FBXIT_SKELETAL_MESH
    opt.import_as_skeletal=True
    opt.import_mesh=not skel
    opt.import_animations=bool(skel)
    opt.import_materials=False
    opt.import_textures=False
    opt.create_physics_asset=False
    if skel:
        opt.skeleton=skel
        opt.override_animation_name=file.stem
        data=opt.anim_sequence_import_data
        data.set_editor_property('use_default_sample_rate',False)
        data.set_editor_property('custom_sample_rate',60)
        data.set_editor_property('import_bone_tracks',True)
        data.set_editor_property('import_custom_attribute',False)
    else:
        data=opt.skeletal_mesh_import_data
        data.set_editor_property('import_morph_targets',False)
        data.set_editor_property('normal_import_method',ue.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS)
        data.set_editor_property('vertex_color_import_option',ue.VertexColorImportOption.REPLACE)
        data.set_editor_property('use_t0_as_ref_pose',False)
    data.set_editor_property('convert_scene',True)
    data.set_editor_property('convert_scene_unit',True)
    data.set_editor_property('force_front_x_axis',False)
    data.set_editor_property('import_uniform_scale',1.)
    t=ue.AssetImportTask()
    t.automated=True;t.destination_path=dest;t.destination_name=file.stem
    t.filename=str(file);t.replace_existing=replace;t.save=True;t.options=opt
    tools.import_asset_tasks([t])
    say(file.name,t.imported_object_paths)
    if not lib.does_asset_exist(loc):raise RuntimeError('Import failed '+loc)
    return lib.load_asset(loc)

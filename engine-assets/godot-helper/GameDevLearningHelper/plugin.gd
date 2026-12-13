@tool
extends EditorPlugin

func _enter_tree():
    add_tool_menu_item("Learning Lab: Check Scene", _report_scene)

func _exit_tree():
    remove_tool_menu_item("Learning Lab: Check Scene")

func _report_scene():
    var scene_root = get_editor_interface().get_edited_scene_root()
    if scene_root:
        print("Learning Lab: ", scene_root.name, " has ", scene_root.get_child_count(), " direct child nodes.")
    else:
        print("Learning Lab: Open a scene first.")


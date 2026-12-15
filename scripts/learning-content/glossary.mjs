// Glossary: 49 terms, each with ① why, ② per-engine name + location, ③ 3–5 steps + snippet.
// e(name, trails, panel, steps, check, [problem, fix], extra)
const e = (name, at, panel, steps, check, mistake, extra = {}) => ({
  name,
  at,
  panel,
  steps,
  check,
  mistakes: [mistake],
  ...extra,
});
const U = "https://docs.unity3d.com/6000.0/Documentation/";
const UE = (page) =>
  `https://dev.epicgames.com/documentation/en-us/unreal-engine/${page}?application_version=5.4`;
const G = "https://docs.godotengine.org/en/4.3/";
const node = (block) => ["Create", "Your project", "Node", block, "Add node"];
const play = ["Play", "Create toolbar ▸ Play"];
const unityPlay = ["Press Play.", "Toolbar ▸ Play"];
const unrealPlay = ["Press Play.", "Level Editor toolbar ▸ Play"];
const godotRun = ["Run the scene.", "Run bar ▸ Run Current Scene (F6)"];
const newScript = [
  "Project",
  "Right-click",
  "Create",
  "Scripting",
  "MonoBehaviour Script",
];
const designNote = (engine, alt) =>
  `${engine} has no ${"dedicated tool"} for this design idea. Closest alternative: ${alt}`;

export const glossary = {
  actor: {
    why: "Everything you place in an Unreal level is an Actor, so knowing it helps you find, select and script any object.",
    visual: e(
      "Project object",
      [["Create", "Your project", "Assets"]],
      "Assets panel",
      [
        ["Open a project.", "Create ▸ Platformer"],
        ["Drag an asset into the scene.", "Create ▸ Assets"],
        ["Select it to see its Inspector values.", "Inspector"],
      ],
      "The placed object appears and can be selected.",
      ["Nothing placed.", "Drop it inside the preview."],
      {
        na: "Our editor has no Actor class. Closest alternative: assets placed in the scene.",
      },
    ),
    unity: e(
      "GameObject",
      [["Hierarchy", "Right-click", "Create Empty"]],
      "Hierarchy",
      [
        [
          "Right-click the Hierarchy and choose Create Empty.",
          "Hierarchy ▸ Right-click ▸ Create Empty",
        ],
        ["Add components to give it behaviour.", "Inspector ▸ Add Component"],
        unityPlay,
      ],
      "The GameObject appears in the Hierarchy.",
      ["Expecting an Actor class.", "Unity's equivalent is GameObject."],
      { code: ["csharp", 'var go = new GameObject("Crate");'] },
    ),
    unreal: e(
      "Actor",
      [["Quickly Add to the Project", "Place Actors"], ["Outliner"]],
      "Place Actors and Outliner",
      [
        ["Open Place Actors.", "Quickly Add to the Project ▸ Place Actors"],
        ["Drag a Cube into the level.", "Place Actors ▸ Shapes ▸ Cube"],
        ["Find it in the Outliner.", "Outliner"],
        unrealPlay,
      ],
      "The Actor is listed in the Outliner.",
      ["Can't find it.", "Use the Outliner search."],
      {
        docs: UE("actors-in-unreal-engine"),
        code: [
          "blueprint",
          "Spawn Actor from Class (BP_Crate, Spawn Transform)",
        ],
      },
    ),
    godot: e(
      "Node",
      [["Scene dock", "+"]],
      "Scene dock",
      [
        ["Click + in the Scene dock.", "Scene dock ▸ +"],
        ["Pick Node3D or Node2D.", "Create New Node dialog"],
        godotRun,
      ],
      "The node appears in the tree.",
      ["Expecting an Actor.", "Godot uses nodes and scenes."],
      { code: ["gdscript", "var n := Node3D.new()\nadd_child(n)"] },
    ),
  },
  attack: {
    why: "A sharp attack makes hits feel punchy; a soft attack makes sounds feel gentle. It shapes how responsive actions feel.",
    visual: e(
      "Sound",
      [["Create", "Your project", "Assets", "Sound category"]],
      "Assets panel",
      [
        [
          "Open Assets and pick a sound category.",
          "Create ▸ Assets ▸ Sound category",
        ],
        ["Preview a sharp and a soft sound.", "Create ▸ Assets ▸ Preview"],
        ["Assign one to Play Sound.", "Inspector"],
      ],
      "You can hear the difference in the start of each sound.",
      ["Wrong feel.", "Choose a sharper sound for hits."],
    ),
    unity: e(
      "AudioClip",
      [
        ["Project", "Select audio file"],
        ["Inspector", "Preview"],
      ],
      "Project and Inspector",
      [
        ["Select a WAV in the Project.", "Project ▸ Select audio file"],
        [
          "Play the preview at the bottom of the Inspector.",
          "Inspector ▸ Preview",
        ],
        [
          "Trim the start in an audio editor if the attack is too soft.",
          "Your audio editor",
        ],
      ],
      "The sound starts as sharply as you want.",
      ["Silence before the sound.", "Trim leading silence."],
      {
        na: "Unity has no envelope editor for clips. Closest alternative: edit the attack in an audio editor before importing.",
        code: ["csharp", "source.PlayOneShot(hitClip);"],
      },
    ),
    unreal: e(
      "ADSR Envelope",
      [
        ["Content Browser", "Add", "Audio", "MetaSound Source"],
        ["MetaSound editor", "Right-click", "ADSR Envelope (Audio)"],
      ],
      "MetaSound editor",
      [
        [
          "Create a MetaSound Source.",
          "Content Browser ▸ Add ▸ Audio ▸ MetaSound Source",
        ],
        [
          "Add an ADSR Envelope node.",
          "MetaSound editor ▸ Right-click ▸ ADSR Envelope (Audio)",
        ],
        ["Set Attack Time.", "MetaSound editor ▸ ADSR ▸ Attack Time"],
      ],
      "Changing Attack Time changes how quickly the sound reaches full volume.",
      ["Node not found.", "Search for ADSR in the MetaSound node menu."],
      {
        v: false,
        code: [
          "blueprint",
          "Trigger → ADSR Envelope (Attack Time 0.01) → Multiply (Audio) → Output",
        ],
      },
    ),
    godot: e(
      "AudioStream",
      [["FileSystem", "Select audio"], ["Import dock"]],
      "FileSystem and Import dock",
      [
        ["Select the audio file.", "FileSystem ▸ Select audio"],
        ["Preview it in the Inspector.", "Inspector ▸ play button"],
        ["Edit the attack in an audio editor if needed.", "Your audio editor"],
      ],
      "The sound's start matches the action.",
      ["Too soft.", "Trim or sharpen the start."],
      {
        na: "Godot has no envelope editor. Closest alternative: shape the attack in an audio editor before importing.",
      },
    ),
  },
  authority: {
    why: "Knowing who has authority stops players disagreeing about the score or position, and blocks cheating.",
    visual: e(
      "Rules",
      [["Create", "Your project", "Inspector"]],
      "Inspector",
      [
        ["List the values your game owns (score, health).", "Your notes"],
        ["Note which a server would control.", "Your notes"],
        ["Play.", play[1]],
      ],
      "You can say who would own each value.",
      ["Everything client-owned.", "Shared values belong to the server."],
      {
        na: "Our editor is single-player. Closest alternative: write down which values a server would own.",
      },
    ),
    unity: e(
      "IsServer",
      [
        ["Window", "Package Manager", "Netcode for GameObjects"],
        ["Inspector", "NetworkObject"],
      ],
      "Package Manager and Inspector",
      [
        ["Install Netcode for GameObjects.", "Window ▸ Package Manager"],
        ["Add a NetworkObject.", "Inspector ▸ Add Component ▸ NetworkObject"],
        ["Change shared values only when IsServer.", "Code editor"],
      ],
      "Only the server changes shared values.",
      ["Clients write shared state.", "Send an RPC to the server instead."],
      { v: false, code: ["csharp", "if (!IsServer) return;\nscore.Value++;"] },
    ),
    unreal: e(
      "Has Authority",
      [["Event Graph", "Right-click", "Switch Has Authority"]],
      "Event Graph",
      [
        [
          "Right-click and add Switch Has Authority.",
          "Event Graph ▸ Right-click ▸ Switch Has Authority",
        ],
        ["Run shared changes on Authority.", "Event Graph"],
        ["Play as Listen Server.", "Play ▸ ⋮ ▸ Net Mode"],
      ],
      "Only the server pin runs shared changes.",
      ["Logic on Remote.", "Move it to Authority."],
      {
        docs: UE("networking-overview-for-unreal-engine"),
        code: ["blueprint", "Switch Has Authority → Authority → Set Score"],
      },
    ),
    godot: e(
      "Multiplayer authority",
      [["Script editor"]],
      "Script editor",
      [
        ["Check is_multiplayer_authority().", "Script editor"],
        ["Gate shared changes.", "Script editor"],
        ["Run two instances.", "Debug ▸ Customize Run Instances…"],
      ],
      "Only the authority changes the value.",
      ["Every peer writes.", "Use is_multiplayer_authority()."],
      {
        docs: G + "tutorials/networking/high_level_multiplayer.html",
        code: ["gdscript", "if is_multiplayer_authority():\n\tscore += 1"],
      },
    ),
  },
  blueprint: {
    why: "Blueprints let you script gameplay without C++, so you can build interactions quickly in Unreal.",
    visual: e(
      "Node graph",
      [node("On Start")],
      "Node list and graph",
      [
        ["Add an event node.", "Node ▸ On Start ▸ Add node"],
        [
          "Add an action and connect it.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        play,
      ],
      "The connected nodes run when you press Play.",
      ["Unconnected nodes.", "Connect event to action."],
      { notes: "Our node graph is the closest equivalent to Blueprints." },
    ),
    unity: e(
      "Visual Scripting Script Graph",
      [
        [
          "Project",
          "Right-click",
          "Create",
          "Visual Scripting",
          "Script Graph",
        ],
      ],
      "Project window",
      [
        [
          "Create a Script Graph.",
          "Project ▸ Right-click ▸ Create ▸ Visual Scripting ▸ Script Graph",
        ],
        [
          "Add a Script Machine to an object and assign it.",
          "Inspector ▸ Add Component ▸ Script Machine",
        ],
        unityPlay,
      ],
      "The graph runs in Play mode.",
      ["Menu missing.", "Install Visual Scripting from the Package Manager."],
      { v: false },
    ),
    unreal: e(
      "Blueprint Class",
      [["Content Browser", "Add", "Blueprint Class"]],
      "Content Browser",
      [
        ["Add a Blueprint Class.", "Content Browser ▸ Add ▸ Blueprint Class"],
        ["Pick Actor.", "Pick Parent Class ▸ Actor"],
        [
          "Open it and add nodes to the Event Graph.",
          "Blueprint editor ▸ Event Graph",
        ],
        ["Compile and Play.", "Blueprint toolbar ▸ Compile"],
      ],
      "Your nodes run in Play.",
      ["Changes ignored.", "Compile and Save."],
      {
        docs: UE("blueprints-visual-scripting-in-unreal-engine"),
        code: ["blueprint", 'Event BeginPlay → Print String ("Hello")'],
      },
    ),
    godot: e(
      "VisualShader / scripts",
      [["Inspector", "Script", "New Script"]],
      "Inspector",
      [
        ["Attach a GDScript.", "Inspector ▸ Script ▸ New Script"],
        ["Write the logic in _ready.", "Script editor"],
        godotRun,
      ],
      "The script runs.",
      [
        "Looking for VisualScript.",
        "VisualScript was removed in Godot 4; use GDScript.",
      ],
      {
        na: "Godot 4 has no general visual scripting. Closest alternative: GDScript (VisualShader exists only for shaders).",
        code: ["gdscript", 'func _ready():\n\tprint("Hello")'],
      },
    ),
  },
  boolean: {
    why: "Booleans answer yes/no questions like isGrounded or hasKey, which drive most game decisions.",
    visual: e(
      "Compare node",
      [node("Compare")],
      "Node list",
      [
        ["Add Compare.", "Node ▸ Compare ▸ Add node"],
        ["Connect it to If.", "Choose output ▸ Choose input ▸ Connect nodes"],
        play,
      ],
      "If runs only when Compare is true.",
      ["Wrong branch.", "Check the comparison."],
    ),
    unity: e(
      "bool",
      [newScript, ["Inspector", "your script", "checkbox"]],
      "Code editor and Inspector",
      [
        ["Declare a bool field.", "Code editor"],
        ["See it as a checkbox in the Inspector.", "Inspector ▸ your script"],
        ["Use it in an if.", "Code editor"],
      ],
      "The checkbox toggles behaviour.",
      ["Not shown in Inspector.", "Add [SerializeField]."],
      {
        code: [
          "csharp",
          "[SerializeField] bool hasKey;\nif (hasKey) OpenDoor();",
        ],
      },
    ),
    unreal: e(
      "Boolean variable",
      [
        ["My Blueprint", "Variables", "+"],
        ["Details panel", "Variable Type", "Boolean"],
      ],
      "My Blueprint and Details",
      [
        ["Add a variable.", "My Blueprint ▸ Variables ▸ +"],
        ["Set its type to Boolean.", "Details panel ▸ Variable Type"],
        ["Use it with a Branch.", "Event Graph ▸ Right-click ▸ Branch"],
      ],
      "The Branch follows the value.",
      ["Default wrong.", "Compile, then set Default Value."],
      { code: ["blueprint", "Branch (Has Key) → True → Open Door"] },
    ),
    godot: e(
      "bool",
      [["Script editor"], ["Inspector", "Script Variables"]],
      "Script editor and Inspector",
      [
        ["Add @export var has_key := false.", "Script editor"],
        ["Toggle it in the Inspector.", "Inspector ▸ Script Variables"],
        ["Use it in an if.", "Script editor"],
      ],
      "The checkbox changes behaviour.",
      ["Not visible.", "Add @export."],
      {
        code: [
          "gdscript",
          "@export var has_key := false\nif has_key:\n\topen_door()",
        ],
      },
    ),
  },
  build: {
    why: "A build is what players actually run. Testing builds catches problems the editor hides.",
    visual: e(
      "Export to Web",
      [["Create", "Your project", "Export to Web"]],
      "Create toolbar",
      [
        ["Click Export to Web.", "Create toolbar ▸ Export to Web"],
        ["Unzip game-web.zip.", "Downloads"],
        ["Open index.html.", "Browser"],
      ],
      "The exported game runs in a browser.",
      ["Blank page.", "Open index.html from the unzipped folder."],
    ),
    unity: e(
      "Build Profiles",
      [["File", "Build Profiles"]],
      "Build Profiles window",
      [
        ["Open Build Profiles.", "File ▸ Build Profiles"],
        ["Pick a platform and add scenes.", "Build Profiles ▸ Scene List"],
        ["Click Build.", "Build Profiles ▸ Build"],
      ],
      "An executable appears in the output folder.",
      ["Empty build.", "Add your scenes."],
      { docs: U + "Manual/build-profiles.html", v: false },
    ),
    unreal: e(
      "Package Project",
      [["Platforms", "Windows", "Package Project"]],
      "Platforms menu",
      [
        ["Open Platforms.", "Main toolbar ▸ Platforms"],
        [
          "Choose Windows ▸ Package Project.",
          "Platforms ▸ Windows ▸ Package Project",
        ],
        ["Run the packaged game.", "Output folder"],
      ],
      "The packaged game runs.",
      ["Black screen.", "Set Game Default Map."],
      { docs: UE("packaging-your-project") },
    ),
    godot: e(
      "Export",
      [["Project", "Export…"]],
      "Export dialog",
      [
        ["Open Project ▸ Export.", "Project ▸ Export…"],
        ["Add a preset.", "Export ▸ Add…"],
        ["Click Export Project.", "Export ▸ Export Project"],
      ],
      "An executable is created.",
      ["Templates missing.", "Editor ▸ Manage Export Templates."],
      { docs: G + "tutorials/export/exporting_projects.html" },
    ),
  },
  clip: {
    why: "Clips are the sound files you trigger. Organising and choosing clips well shapes how the game sounds.",
    visual: e(
      "Sound",
      [["Create", "Your project", "Assets", "Sound category"]],
      "Assets panel",
      [
        ["Open Assets.", "Create ▸ Assets"],
        ["Pick a sound category.", "Assets ▸ Sound category"],
        ["Assign a sound to Play Sound.", "Inspector"],
      ],
      "The chosen clip plays.",
      ["No sound.", "Assign one to the node."],
    ),
    unity: e(
      "AudioClip",
      [
        ["Project", "Right-click", "Import New Asset"],
        ["Inspector", "Audio Source", "Audio Resource"],
      ],
      "Project and Inspector",
      [
        ["Import a WAV.", "Project ▸ Right-click ▸ Import New Asset"],
        [
          "Drag it into an Audio Source.",
          "Inspector ▸ Audio Source ▸ Audio Resource",
        ],
        unityPlay,
      ],
      "The clip plays.",
      ["Field missing.", "Look for Audio Resource (Unity 6) or AudioClip."],
      { v: false, code: ["csharp", "source.PlayOneShot(clip);"] },
    ),
    unreal: e(
      "Sound Wave",
      [["Content Browser", "Import"]],
      "Content Browser",
      [
        ["Import a WAV.", "Content Browser ▸ Import"],
        ["Double-click to preview.", "Content Browser"],
        [
          "Use it in Play Sound 2D.",
          "Event Graph ▸ Right-click ▸ Play Sound 2D",
        ],
      ],
      "The Sound Wave plays.",
      ["MP3 import fails.", "Use WAV."],
      { code: ["blueprint", "Play Sound 2D (S_Hit)"] },
    ),
    godot: e(
      "AudioStream",
      [
        ["FileSystem", "Drag file"],
        ["Inspector", "Stream"],
      ],
      "FileSystem and Inspector",
      [
        ["Copy a WAV or OGG into the project.", "FileSystem"],
        ["Drag it into an AudioStreamPlayer's Stream.", "Inspector ▸ Stream"],
        ["Call play().", "Script editor"],
      ],
      "The clip plays.",
      ["Loops unexpectedly.", "Check Loop in the Import dock."],
      { code: ["gdscript", "$AudioStreamPlayer.play()"] },
    ),
  },
  collider: {
    why: "Without colliders, objects pass through each other. Colliders make ground solid and let you detect hits and pickups.",
    visual: e(
      "Collider node",
      [node("Collider")],
      "Node list",
      [
        ["Open a Platformer project.", "Create ▸ Platformer"],
        ["Add a Collider node.", "Node ▸ Collider ▸ Add node"],
        play,
      ],
      "The player lands on platforms.",
      ["Falls through.", "Add the Collider node."],
    ),
    unity: e(
      "Box Collider 2D",
      [["Inspector", "Add Component", "Box Collider 2D"]],
      "Inspector",
      [
        ["Select the object.", "Hierarchy"],
        ["Add Box Collider 2D.", "Inspector ▸ Add Component ▸ Box Collider 2D"],
        [
          "Fit the bounds with Edit Collider.",
          "Inspector ▸ Box Collider 2D ▸ Edit Collider",
        ],
        unityPlay,
      ],
      "Objects stop on contact.",
      ["2D and 3D mixed.", "Use 2D colliders with Rigidbody 2D."],
      {
        docs:
          U +
          "Manual/2d-physics/collider/box-collider/box-collider-2d-reference.html",
        code: ["csharp", "GetComponent<BoxCollider2D>().isTrigger = false;"],
      },
    ),
    unreal: e(
      "Box Collision",
      [["Components", "Add", "Box Collision"]],
      "Components and Details",
      [
        ["Open an Actor Blueprint.", "Content Browser"],
        ["Add Box Collision.", "Components ▸ Add ▸ Box Collision"],
        [
          "Set Collision Presets.",
          "Details panel ▸ Collision ▸ Collision Presets",
        ],
        unrealPlay,
      ],
      "The box blocks or overlaps as set.",
      ["Overlap instead of block.", "Use BlockAll for solid objects."],
      {
        docs: UE("collision-in-unreal-engine---overview"),
        code: [
          "blueprint",
          "Box Collision → Set Collision Profile Name (BlockAll)",
        ],
      },
    ),
    godot: e(
      "CollisionShape2D",
      [["Scene dock", "+", "CollisionShape2D"]],
      "Scene dock and Inspector",
      [
        ["Select a physics body.", "Scene dock"],
        ["Add a CollisionShape2D child.", "Scene dock ▸ + ▸ CollisionShape2D"],
        ["Set Shape.", "Inspector ▸ Shape ▸ New RectangleShape2D"],
        godotRun,
      ],
      "Bodies collide.",
      ["Yellow warning.", "Assign a Shape."],
      {
        docs: G + "classes/class_collisionshape2d.html",
        code: ["gdscript", "$CollisionShape2D.disabled = false"],
      },
    ),
  },
  condition: {
    why: "Conditions decide what happens: whether a door opens, whether you win, whether an enemy chases.",
    visual: e(
      "If node",
      [node("If")],
      "Node list",
      [
        ["Add Compare and If.", "Node ▸ If ▸ Add node"],
        [
          "Connect If to an action.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        play,
      ],
      "The action runs only when the condition is true.",
      ["Always runs.", "Connect through If."],
    ),
    unity: e(
      "if statement",
      [newScript],
      "Code editor",
      [
        ["Open a script.", "Project ▸ double-click script"],
        ["Write an if.", "Code editor"],
        unityPlay,
      ],
      "Code runs only when true.",
      ["= instead of ==.", "Use == to compare."],
      { code: ["csharp", "if (health <= 0) GameOver();"] },
    ),
    unreal: e(
      "Branch",
      [["Event Graph", "Right-click", "Branch"]],
      "Event Graph",
      [
        ["Right-click and add Branch.", "Event Graph ▸ Right-click ▸ Branch"],
        ["Feed a boolean into Condition.", "Event Graph"],
        ["Connect True and False.", "Event Graph"],
      ],
      "The right pin runs.",
      ["Nothing runs.", "Connect the exec input."],
      {
        docs: UE("flow-control-in-unreal-engine"),
        code: ["blueprint", "Branch (Health ≤ 0) → True → Game Over"],
      },
    ),
    godot: e(
      "if",
      [["Script editor"]],
      "Script editor",
      [
        ["Open the script.", "Scene dock ▸ script icon"],
        ["Write an if.", "Script editor"],
        godotRun,
      ],
      "Code runs only when true.",
      ["Indentation error.", "Indent the block with a tab."],
      { code: ["gdscript", "if health <= 0:\n\tgame_over()"] },
    ),
  },
  contrast: {
    why: "Contrast makes important things stand out: the player against the background, the goal against the level.",
    visual: e(
      "Asset colours",
      [["Create", "Your project", "Assets"]],
      "Assets panel",
      [
        ["Place the player on the background.", "Create ▸ Assets"],
        ["Swap to a lighter or darker tile if they blend.", "Create ▸ Assets"],
        play,
      ],
      "The player stands out.",
      ["Similar values.", "Use a light/dark difference, not only hue."],
    ),
    unity: e(
      "Color",
      [
        ["Inspector", "Sprite Renderer", "Color"],
        ["Hierarchy", "Main Camera", "Inspector", "Background"],
      ],
      "Inspector",
      [
        ["Set the background colour.", "Main Camera ▸ Inspector ▸ Background"],
        [
          "Tint sprites with Sprite Renderer ▸ Color.",
          "Inspector ▸ Sprite Renderer ▸ Color",
        ],
        unityPlay,
      ],
      "Key objects stand out.",
      ["Everything bright.", "Keep the background calmer."],
    ),
    unreal: e(
      "Post Process Volume",
      [
        [
          "Quickly Add to the Project",
          "Place Actors",
          "Volumes",
          "Post Process Volume",
        ],
      ],
      "Place Actors and Details",
      [
        [
          "Place a Post Process Volume.",
          "Place Actors ▸ Volumes ▸ Post Process Volume",
        ],
        [
          "Tick Infinite Extent (Unbound).",
          "Details panel ▸ Post Process Volume Settings",
        ],
        [
          "Adjust Color Grading ▸ Global ▸ Contrast.",
          "Details panel ▸ Color Grading",
        ],
      ],
      "Contrast changes in the viewport.",
      ["No effect.", "Tick Infinite Extent."],
      { v: false },
    ),
    godot: e(
      "Environment adjustments",
      [
        ["Scene dock", "+", "WorldEnvironment"],
        ["Inspector", "Environment", "Adjustments", "Contrast"],
      ],
      "Inspector",
      [
        [
          "Add a WorldEnvironment with a New Environment.",
          "Scene dock ▸ + ▸ WorldEnvironment",
        ],
        [
          "Enable Adjustments and set Contrast.",
          "Inspector ▸ Environment ▸ Adjustments",
        ],
        godotRun,
      ],
      "Contrast changes.",
      ["No change in 2D.", "Use CanvasModulate or recolour art in 2D."],
    ),
  },
  "core-loop": {
    why: "The core loop is what players repeat most. If it's fun, the game works; if not, nothing else saves it.",
    visual: e(
      "Template loop",
      [["Create", "Clicker"], node("Add Score")],
      "Create and Node list",
      [
        ["Open Clicker.", "Create ▸ Clicker"],
        ["Wire On Click → Add Score.", "Node ▸ Add Score ▸ Add node"],
        play,
      ],
      "Click → score repeats.",
      ["No reward.", "Show the score."],
    ),
    unity: e(
      "Gray-box loop",
      [["Hierarchy", "Right-click", "2D Object", "Sprites", "Square"]],
      "Hierarchy",
      [
        ["Write verb → goal → reward.", "Your notes"],
        [
          "Block it out with squares.",
          "Hierarchy ▸ Right-click ▸ 2D Object ▸ Sprites ▸ Square",
        ],
        unityPlay,
      ],
      "You can play the loop in 20 s.",
      ["Adding art early.", "Prove the loop first."],
      {
        na: designNote(
          "Unity",
          "prototype the loop with plain shapes and scripts.",
        ),
      },
    ),
    unreal: e(
      "Gray-box loop",
      [["Quickly Add to the Project", "Place Actors", "Shapes", "Cube"]],
      "Place Actors",
      [
        ["Write verb → goal → reward.", "Your notes"],
        ["Block it out with cubes.", "Place Actors ▸ Shapes ▸ Cube"],
        unrealPlay,
      ],
      "The loop is playable.",
      ["Too much scope.", "One verb, one goal."],
      {
        na: designNote(
          "Unreal",
          "prototype with template characters and cubes.",
        ),
      },
    ),
    godot: e(
      "Gray-box loop",
      [["Scene dock", "+", "ColorRect"]],
      "Scene dock",
      [
        ["Write verb → goal → reward.", "Your notes"],
        ["Block it out with ColorRect.", "Scene dock ▸ + ▸ ColorRect"],
        godotRun,
      ],
      "The loop is playable.",
      ["No feedback.", "Show the reward."],
      { na: designNote("Godot", "prototype with plain nodes.") },
    ),
  },
  credits: {
    why: "Credits thank contributors and respect asset licences, which many licences require.",
    visual: e(
      "Show Text node",
      [node("Show Text")],
      "Node list",
      [
        ["Add a credits scene.", "Create ▸ Add scene"],
        [
          "Add Show Text with names and sources.",
          "Node ▸ Show Text ▸ Add node",
        ],
        play,
      ],
      "Credits are readable.",
      ["Missing asset sources.", "List every licensed asset."],
    ),
    unity: e(
      "Credits scene",
      [["Hierarchy", "Right-click", "UI", "Text - TextMeshPro"]],
      "Hierarchy",
      [
        ["Create a Credits scene.", "File ▸ New Scene"],
        [
          "Add a TextMeshPro text with the credits.",
          "Hierarchy ▸ Right-click ▸ UI ▸ Text - TextMeshPro",
        ],
        ["Link it from the menu.", "Code editor"],
      ],
      "Credits show from the menu.",
      ["Text too small.", "Raise Font Size."],
      {
        na: designNote("Unity", "a scene with UI text."),
        code: ["csharp", 'SceneManager.LoadScene("Credits");'],
      },
    ),
    unreal: e(
      "Credits widget",
      [["Content Browser", "Add", "User Interface", "Widget Blueprint"]],
      "Content Browser",
      [
        [
          "Create a Credits widget.",
          "Content Browser ▸ Add ▸ User Interface ▸ Widget Blueprint",
        ],
        ["Add a Scroll Box with Text.", "Widget Designer ▸ Palette"],
        ["Open it from the menu.", "Event Graph ▸ Create Widget"],
      ],
      "Credits show.",
      ["Not scrollable.", "Use a Scroll Box."],
      { na: designNote("Unreal", "a Widget Blueprint.") },
    ),
    godot: e(
      "Credits scene",
      [["Scene dock", "+", "RichTextLabel"]],
      "Scene dock",
      [
        ["Create credits.tscn.", "Scene ▸ New Scene"],
        ["Add a RichTextLabel.", "Scene dock ▸ + ▸ RichTextLabel"],
        ["Open it from the menu.", "Script editor"],
      ],
      "Credits show.",
      ["Text overflows.", "Enable Scroll Active."],
      { na: designNote("Godot", "a scene with a RichTextLabel.") },
    ),
  },
  "difficulty-curve": {
    why: "A good curve teaches before it tests. Too steep and players quit; too flat and they get bored.",
    visual: e(
      "Scenes",
      [["Create", "Your project", "Scenes"]],
      "Scenes",
      [
        ["List your scenes in order.", "Create ▸ Scenes"],
        ["Make each one slightly harder.", "Inspector"],
        play,
      ],
      "Each scene is a little harder.",
      ["Big spike.", "Add an easier step between."],
    ),
    unity: e(
      "Tuning values",
      [["Inspector", "your script", "fields"]],
      "Inspector",
      [
        ["Expose difficulty values.", "Code editor"],
        ["Raise them per level.", "Inspector"],
        unityPlay,
      ],
      "Challenge rises steadily.",
      ["Hard-coded numbers.", "Expose them with [SerializeField]."],
      {
        na: designNote(
          "Unity",
          "expose tuning values or use a ScriptableObject per level.",
        ),
        code: ["csharp", "[SerializeField] float enemySpeed = 2f;"],
      },
    ),
    unreal: e(
      "Data Table",
      [["Content Browser", "Add", "Miscellaneous", "Data Table"]],
      "Content Browser",
      [
        [
          "Create a Data Table for levels.",
          "Content Browser ▸ Add ▸ Miscellaneous ▸ Data Table",
        ],
        ["Add a row per level with speed and count.", "Data Table editor"],
        ["Read it in Blueprint.", "Event Graph ▸ Get Data Table Row"],
      ],
      "Each level reads its row.",
      ["No struct.", "Create a Structure for the row first."],
      { v: false },
    ),
    godot: e(
      "Resource per level",
      [["FileSystem", "Right-click", "New Resource"]],
      "FileSystem",
      [
        [
          "Create a Resource script with difficulty values.",
          "FileSystem ▸ Right-click ▸ New Script",
        ],
        [
          "Create one .tres per level.",
          "FileSystem ▸ Right-click ▸ New Resource",
        ],
        ["Load it per level.", "Script editor"],
      ],
      "Each level uses its values.",
      ["Shared resource edited.", "Make Unique per level."],
      { na: designNote("Godot", "a custom Resource per level.") },
    ),
  },
  ducking: {
    links: ["game-audio-basics-2-s1", "game-audio-basics-1-s1"],
    why: "Ducking keeps important sounds (dialogue, warnings) clear by lowering music for a moment.",
    visual: e(
      "Play Sound",
      [node("Play Sound")],
      "Inspector",
      [
        ["Lower music volume.", "Inspector ▸ Play Sound value"],
        ["Play an important sound.", play[1]],
        ["Raise music back after.", "Inspector"],
      ],
      "The important sound is clear.",
      ["Music drowns it.", "Lower music."],
      {
        na: "Our editor has no automatic ducking. Closest alternative: lower background sound values.",
      },
    ),
    unity: e(
      "Duck Volume",
      [
        ["Window", "Audio", "Audio Mixer"],
        ["Audio Mixer", "Music group", "Add Effect", "Duck Volume"],
      ],
      "Audio Mixer",
      [
        [
          "Add Duck Volume to the Music group.",
          "Audio Mixer ▸ Music ▸ Add Effect ▸ Duck Volume",
        ],
        [
          "Add Send on SFX/Voice to the Duck Volume.",
          "Audio Mixer ▸ Voice ▸ Add Effect ▸ Send",
        ],
        ["Tune Threshold and Attenuation.", "Inspector ▸ Duck Volume"],
      ],
      "Music dips when voice plays.",
      ["No ducking.", "Set the Send's Receive to the Duck Volume."],
      { docs: U + "Manual/AudioMixer.html", v: false },
    ),
    unreal: e(
      "Sound Class Mix",
      [["Content Browser", "Add", "Audio", "Mix", "Sound Class Mix"]],
      "Content Browser",
      [
        [
          "Create a Sound Mix that lowers SC_Music.",
          "Content Browser ▸ Add ▸ Audio ▸ Mix",
        ],
        [
          "Push it when dialogue starts.",
          "Event Graph ▸ Push Sound Mix Modifier",
        ],
        ["Pop it after.", "Event Graph ▸ Pop Sound Mix Modifier"],
      ],
      "Music dips during dialogue.",
      ["Never restores.", "Pop the mix."],
      {
        v: false,
        code: [
          "blueprint",
          "Push Sound Mix Modifier (Mix_Dialogue) … Pop Sound Mix Modifier",
        ],
      },
    ),
    godot: e(
      "Compressor sidechain",
      [["Bottom panel", "Audio", "Music bus", "Add Effect", "Compressor"]],
      "Audio bus panel",
      [
        [
          "Add a Compressor to the Music bus.",
          "Bottom panel ▸ Audio ▸ Music ▸ Add Effect ▸ Compressor",
        ],
        ["Set Sidechain to the Voice bus.", "Inspector ▸ Sidechain"],
        ["Tune Threshold and Ratio.", "Inspector"],
      ],
      "Music dips when voice plays.",
      ["No effect.", "Voice must play on the sidechain bus."],
      { docs: G + "classes/class_audioeffectcompressor.html" },
    ),
  },
  feedback: {
    why: "Feedback tells players their action worked. Without it, games feel unresponsive.",
    visual: e(
      "Play Sound / Show Text",
      [node("Play Sound"), node("Show Text")],
      "Node list",
      [
        ["Add Play Sound.", "Node ▸ Play Sound ▸ Add node"],
        ["Add Show Text.", "Node ▸ Show Text ▸ Add node"],
        [
          "Connect both to the event.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
      ],
      "Each action has a visible or audible response.",
      ["Delayed feedback.", "Trigger it on the same event."],
    ),
    unity: e(
      "Audio Source + Particle System",
      [
        ["Inspector", "Add Component", "Audio Source"],
        ["Hierarchy", "Right-click", "Effects", "Particle System"],
      ],
      "Inspector and Hierarchy",
      [
        ["Add an Audio Source.", "Inspector ▸ Add Component ▸ Audio Source"],
        [
          "Add a Particle System burst.",
          "Hierarchy ▸ Right-click ▸ Effects ▸ Particle System",
        ],
        ["Trigger both on the event.", "Code editor"],
      ],
      "Sound and particles play on the action.",
      ["Too much feedback.", "Scale it to the importance."],
      { code: ["csharp", "source.PlayOneShot(hit);\nsparks.Play();"] },
    ),
    unreal: e(
      "Play Sound + Niagara",
      [
        ["Event Graph", "Right-click", "Play Sound 2D"],
        ["Event Graph", "Right-click", "Spawn System at Location"],
      ],
      "Event Graph",
      [
        [
          "Play Sound 2D on the event.",
          "Event Graph ▸ Right-click ▸ Play Sound 2D",
        ],
        [
          "Spawn a Niagara burst.",
          "Event Graph ▸ Right-click ▸ Spawn System at Location",
        ],
        unrealPlay,
      ],
      "Feedback plays on the action.",
      ["Feedback late.", "Call it on the event, not after a delay."],
    ),
    godot: e(
      "AudioStreamPlayer + particles",
      [
        ["Scene dock", "+", "AudioStreamPlayer"],
        ["Scene dock", "+", "GPUParticles2D"],
      ],
      "Scene dock",
      [
        ["Add an AudioStreamPlayer.", "Scene dock ▸ + ▸ AudioStreamPlayer"],
        ["Add GPUParticles2D (One Shot).", "Scene dock ▸ + ▸ GPUParticles2D"],
        ["Trigger both on the event.", "Script editor"],
      ],
      "Feedback plays.",
      ["Particles don't restart.", "Call restart()."],
      { code: ["gdscript", "$Hit.play()\n$Sparks.restart()"] },
    ),
  },
  "frame-time": {
    why: "Frame time shows how long each frame takes. 16.6 ms or less means 60 FPS.",
    visual: e(
      "Play",
      [["Create", "Your project", "Play"]],
      "Create toolbar",
      [
        ["Play the busiest scene.", play[1]],
        ["Watch for stutters.", "Scene preview"],
        ["Remove objects if it stutters.", "Create ▸ Assets"],
      ],
      "The game runs smoothly.",
      ["Too many spawns.", "Limit Spawn with a Timer."],
      {
        na: "Our editor has no frame-time display. Closest alternative: watch for stutters and reduce objects.",
      },
    ),
    unity: e(
      "Profiler",
      [["Window", "Analysis", "Profiler"]],
      "Profiler",
      [
        ["Open the Profiler.", "Window ▸ Analysis ▸ Profiler"],
        ["Play and record.", "Toolbar ▸ Play"],
        ["Read CPU frame time.", "Profiler ▸ CPU Usage"],
      ],
      "You can read ms per frame.",
      ["Editor overhead.", "Profile a development build."],
      {
        docs: U + "Manual/Profiler.html",
        code: ["csharp", 'Debug.Log(Time.deltaTime * 1000f + " ms");'],
      },
    ),
    unreal: e(
      "stat unit",
      [["Viewport", "Console (`)", "stat unit"]],
      "Console",
      [
        ["Play.", "Level Editor toolbar ▸ Play"],
        ["Open the console with `.", "Viewport ▸ `"],
        ["Type stat unit.", "Console ▸ stat unit"],
      ],
      "Frame, Game, Draw and GPU times show.",
      [
        "Console key differs.",
        "Check Input ▸ Console Keys in Project Settings.",
      ],
      { docs: UE("stat-commands-in-unreal-engine") },
    ),
    godot: e(
      "Monitors",
      [["Bottom panel", "Debugger", "Monitors"]],
      "Debugger panel",
      [
        ["Run the scene.", "Run bar ▸ Run Current Scene (F6)"],
        ["Open Debugger ▸ Monitors.", "Bottom panel ▸ Debugger ▸ Monitors"],
        ["Tick Time ▸ Process.", "Monitors"],
      ],
      "Frame time graph shows.",
      ["Reading only FPS.", "Look at process time in ms."],
      { code: ["gdscript", 'print(get_process_delta_time() * 1000.0, " ms")'] },
    ),
  },
  "game-jam": {
    why: "Jams teach you to scope small and finish. Finished small games build skills faster than unfinished big ones.",
    visual: e(
      "Template",
      [["Create", "Platformer"]],
      "Create",
      [
        ["Pick a template.", "Create ▸ Platformer"],
        ["Build one mechanic.", "Node list"],
        ["Export.", "Create toolbar ▸ Export to Web"],
      ],
      "A finished, exported game.",
      ["Too big.", "One mechanic only."],
    ),
    unity: e(
      "Template project",
      [["Unity Hub", "New project", "Universal 2D"]],
      "Unity Hub",
      [
        ["Start from a template.", "Unity Hub ▸ New project"],
        ["Build the core mechanic.", "Toolbar ▸ Play"],
        ["Build for Web.", "File ▸ Build Profiles ▸ Web"],
      ],
      "Submitted build.",
      ["New tools mid-jam.", "Use what you know."],
      { na: designNote("Unity", "start from a template.") },
    ),
    unreal: e(
      "Template project",
      [["Unreal Project Browser", "Games"]],
      "Project Browser",
      [
        ["Start from a template.", "Unreal Project Browser ▸ Games"],
        ["Build the core mechanic.", "Level Editor toolbar ▸ Play"],
        ["Package.", "Platforms ▸ Windows ▸ Package Project"],
      ],
      "Submitted build.",
      ["Huge download.", "Keep content small."],
      { na: designNote("Unreal", "start from a template.") },
    ),
    godot: e(
      "New project",
      [["Project Manager", "Create"]],
      "Project Manager",
      [
        ["Create a project.", "Project Manager ▸ Create"],
        ["Build the core mechanic.", "Run bar ▸ Run Project (F5)"],
        ["Export for Web.", "Project ▸ Export… ▸ Web"],
      ],
      "Submitted build.",
      ["Late export.", "Export on day one."],
      { na: designNote("Godot", "start a small new project.") },
    ),
  },
  "game-loop": {
    why: "Every frame the game reads input, updates the world and draws it. Knowing this tells you where code belongs.",
    visual: e(
      "Play",
      [["Create", "Your project", "Play"]],
      "Create toolbar",
      [
        ["Wire an event to an action.", "Node list"],
        ["Press Play.", play[1]],
        ["Watch it respond every frame.", "Scene preview"],
      ],
      "The game responds while running.",
      ["Nothing runs.", "Connect an event node."],
    ),
    unity: e(
      "Update()",
      [newScript],
      "Code editor",
      [
        ["Create a script.", newScript.join(" ▸ ")],
        ["Put per-frame logic in Update.", "Code editor"],
        unityPlay,
      ],
      "Update runs each frame.",
      ["Physics in Update.", "Use FixedUpdate for physics."],
      {
        docs: U + "Manual/execution-order.html",
        code: [
          "csharp",
          "void Update() { /* input + logic */ }\nvoid FixedUpdate() { /* physics */ }",
        ],
      },
    ),
    unreal: e(
      "Event Tick",
      [["Event Graph", "Event Tick"]],
      "Event Graph",
      [
        ["Open a Blueprint.", "Content Browser"],
        ["Use Event Tick for per-frame logic.", "Event Graph ▸ Event Tick"],
        unrealPlay,
      ],
      "Tick runs each frame.",
      ["Heavy Tick logic.", "Use events or timers where possible."],
      { code: ["blueprint", "Event Tick (Delta Seconds) → …"] },
    ),
    godot: e(
      "_process",
      [["Script editor"]],
      "Script editor",
      [
        ["Attach a script.", "Inspector ▸ Script ▸ New Script"],
        ["Use _process and _physics_process.", "Script editor"],
        godotRun,
      ],
      "They run each frame.",
      ["Physics in _process.", "Use _physics_process."],
      {
        code: [
          "gdscript",
          "func _process(delta): pass\nfunc _physics_process(delta): pass",
        ],
      },
    ),
  },
  graybox: {
    why: "Grayboxing tests layout cheaply before art. Fix the level's flow while changes are fast.",
    visual: e(
      "Tiles",
      [["Create", "Your project", "Assets"]],
      "Assets",
      [
        ["Place plain tiles.", "Create ▸ Assets"],
        ["Play the route.", play[1]],
        ["Move tiles to fix flow.", "Scene preview"],
      ],
      "The route plays well with plain tiles.",
      ["Decorating early.", "Fix flow first."],
    ),
    unity: e(
      "ProBuilder",
      [["Tools", "ProBuilder", "ProBuilder Window"]],
      "ProBuilder window",
      [
        ["Install ProBuilder.", "Window ▸ Package Manager"],
        [
          "Open the ProBuilder window.",
          "Tools ▸ ProBuilder ▸ ProBuilder Window",
        ],
        ["Create shapes for the level.", "ProBuilder ▸ New Shape"],
      ],
      "A gray level you can walk.",
      ["No collisions.", "ProBuilder meshes get a Mesh Collider; check it."],
      { v: false },
    ),
    unreal: e(
      "Modeling Mode / Cube Grid",
      [
        ["Modes", "Modeling"],
        ["Quickly Add to the Project", "Place Actors", "Shapes"],
      ],
      "Modes toolbar",
      [
        ["Switch to Modeling Mode.", "Modes ▸ Modeling"],
        ["Use Cube Grid to block out.", "Modeling ▸ Create ▸ Cube Grid"],
        unrealPlay,
      ],
      "A blocked-out level.",
      ["Plugin off.", "Enable Modeling Tools Editor Mode."],
      { v: false, docs: UE("modeling-mode-in-unreal-engine") },
    ),
    godot: e(
      "CSG nodes",
      [["Scene dock", "+", "CSGBox3D"]],
      "Scene dock",
      [
        ["Add CSGBox3D nodes.", "Scene dock ▸ + ▸ CSGBox3D"],
        ["Tick Use Collision.", "Inspector ▸ Use Collision"],
        godotRun,
      ],
      "A walkable gray level.",
      ["Falls through.", "Tick Use Collision."],
      { docs: G + "tutorials/3d/csg_tools.html" },
    ),
  },
  keyframe: {
    why: "Keyframes set the important poses; the engine fills the frames between. Good keys make animation readable.",
    visual: e(
      "Animation",
      [["Create", "Your project", "Inspector"]],
      "Inspector",
      [
        ["Sketch key poses.", "Your notes"],
        ["Use Jump height to feel timing.", "Inspector ▸ Jump height"],
        play,
      ],
      "You can name each key pose.",
      ["No anticipation.", "Add a crouch before a jump."],
      {
        na: "Our editor has no timeline. Closest alternative: plan keys on paper.",
      },
    ),
    unity: e(
      "Animation window",
      [["Window", "Animation", "Animation"]],
      "Animation window",
      [
        ["Open the Animation window.", "Window ▸ Animation ▸ Animation"],
        ["Press Record.", "Animation window ▸ Record"],
        ["Change a value at a time to add a key.", "Inspector"],
      ],
      "Keys appear on the timeline.",
      ["Recording left on.", "Turn off Record."],
      { docs: U + "Manual/AnimationEditorGuide.html" },
    ),
    unreal: e(
      "Sequencer key",
      [["Toolbar", "Cinematics", "Add Level Sequence"]],
      "Sequencer",
      [
        ["Add a Level Sequence.", "Toolbar ▸ Cinematics ▸ Add Level Sequence"],
        ["Add an actor track.", "Sequencer ▸ + Track"],
        ["Press Enter to key a value.", "Sequencer"],
      ],
      "Keys appear on the track.",
      ["Nothing animates.", "Change the value between keys."],
      { v: false },
    ),
    godot: e(
      "Insert Key",
      [
        ["Bottom panel", "Animation"],
        ["Inspector", "key icon"],
      ],
      "Animation panel and Inspector",
      [
        ["Select an AnimationPlayer.", "Scene dock ▸ AnimationPlayer"],
        ["Create an animation.", "Bottom panel ▸ Animation ▸ New"],
        ["Click the key icon next to a property.", "Inspector ▸ key icon"],
      ],
      "Keys appear on the track.",
      ["Key icons missing.", "Select the AnimationPlayer first."],
      { docs: G + "tutorials/animation/introduction.html" },
    ),
  },
  landmark: {
    why: "Landmarks help players know where they are and where to go without a map.",
    visual: e(
      "Unique asset",
      [["Create", "Your project", "Assets"]],
      "Assets",
      [
        ["Pick a unique asset.", "Create ▸ Assets"],
        ["Place it near the goal.", "Scene preview"],
        play,
      ],
      "Testers use it to orient.",
      ["Many similar objects.", "Make the landmark unique."],
    ),
    unity: e(
      "Tall unique object",
      [["Hierarchy", "Right-click", "3D Object", "Cylinder"]],
      "Hierarchy",
      [
        [
          "Place a tall object.",
          "Hierarchy ▸ Right-click ▸ 3D Object ▸ Cylinder",
        ],
        ["Give it a distinct material and light.", "Inspector"],
        unityPlay,
      ],
      "It's visible from far away.",
      ["Hidden behind walls.", "Place it where sightlines meet."],
      { na: designNote("Unity", "a tall, distinct object.") },
    ),
    unreal: e(
      "Tall unique mesh",
      [["Quickly Add to the Project", "Place Actors", "Shapes", "Cylinder"]],
      "Place Actors",
      [
        ["Place a tall mesh.", "Place Actors ▸ Shapes ▸ Cylinder"],
        ["Add a light.", "Place Actors ▸ Lights"],
        unrealPlay,
      ],
      "Visible from far away.",
      ["Fog hides it.", "Reduce fog or add emissive."],
      { na: designNote("Unreal", "a tall, distinct mesh.") },
    ),
    godot: e(
      "Tall unique mesh",
      [["Scene dock", "+", "CSGCylinder3D"]],
      "Scene dock",
      [
        ["Add a tall CSGCylinder3D.", "Scene dock ▸ + ▸ CSGCylinder3D"],
        ["Give it a bright material.", "Inspector ▸ Material"],
        godotRun,
      ],
      "Visible from far away.",
      ["Same colour as walls.", "Use contrast."],
      { na: designNote("Godot", "a tall, distinct node.") },
    ),
  },
  latency: {
    why: "Latency is the delay players feel. Designing for it keeps online and touch controls responsive.",
    visual: e(
      "Input response",
      [node("On Key Pressed")],
      "Node list",
      [
        ["Wire On Key Pressed to Jump.", "Node ▸ On Key Pressed ▸ Add node"],
        ["Play and feel the response.", play[1]],
        ["Remove any Timer between them.", "Graph"],
      ],
      "Jump responds instantly.",
      ["Timer delays input.", "Connect directly."],
      {
        na: "Our editor is offline; there is no network latency. Closest alternative: avoid timers between input and response.",
      },
    ),
    unity: e(
      "Network Simulator",
      [["Inspector", "Add Component", "Network Simulator"]],
      "Inspector",
      [
        ["Install Multiplayer Tools.", "Window ▸ Package Manager"],
        [
          "Add Network Simulator.",
          "Inspector ▸ Add Component ▸ Network Simulator",
        ],
        ["Pick a latency preset and Play.", "Toolbar ▸ Play"],
      ],
      "You can feel added delay.",
      ["No effect.", "Use Unity Transport."],
      { v: false },
    ),
    unreal: e(
      "Network Emulation",
      [
        [
          "Edit",
          "Editor Preferences",
          "Level Editor",
          "Play",
          "Multiplayer Options",
        ],
      ],
      "Editor Preferences",
      [
        [
          "Enable Network Emulation.",
          "Edit ▸ Editor Preferences ▸ Level Editor ▸ Play",
        ],
        ["Pick Average.", "Multiplayer Options ▸ Emulation Profile"],
        ["Play as Client.", "Play ▸ ⋮ ▸ Net Mode"],
      ],
      "Delay is applied.",
      ["Only server delayed.", "Set Emulation Target to Everyone."],
      { docs: UE("using-network-emulation-in-unreal-engine") },
    ),
    godot: e(
      "Ping measurement",
      [["Script editor"]],
      "Script editor",
      [
        ["Send a timestamp via RPC.", "Script editor"],
        ["Compare on return.", "Script editor"],
        ["Print the round trip.", "Bottom panel ▸ Output"],
      ],
      "You can read latency in ms.",
      ["No simulation.", "Use an OS tool to add delay."],
      {
        na: "Godot has no built-in latency simulator. Closest alternative: measure ping with RPCs and use an OS tool to add delay.",
        code: ["gdscript", "var sent := Time.get_ticks_msec()"],
      },
    ),
  },
  loop: {
    why: "Loops repeat work, like spawning 10 enemies or checking every coin, without copying code.",
    visual: e(
      "Every X Seconds node",
      [node("Every X Seconds")],
      "Node list",
      [
        ["Add Every X Seconds.", "Node ▸ Every X Seconds ▸ Add node"],
        [
          "Connect it to Spawn.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        play,
      ],
      "Spawn repeats on a timer.",
      ["Too many spawns.", "Raise the interval."],
    ),
    unity: e(
      "for loop",
      [newScript],
      "Code editor",
      [
        ["Open a script.", "Project ▸ double-click script"],
        ["Write a for loop.", "Code editor"],
        unityPlay,
      ],
      "The body runs the right number of times.",
      ["Off by one.", "Use i < count."],
      { code: ["csharp", "for (int i = 0; i < 5; i++) Spawn(i);"] },
    ),
    unreal: e(
      "For Loop",
      [["Event Graph", "Right-click", "For Loop"]],
      "Event Graph",
      [
        ["Add For Loop.", "Event Graph ▸ Right-click ▸ For Loop"],
        ["Set First and Last Index.", "Event Graph"],
        ["Connect Loop Body.", "Event Graph"],
      ],
      "Loop Body runs each index.",
      ["One extra run.", "Last Index is inclusive."],
      { code: ["blueprint", "For Loop (0, 4) → Loop Body → Spawn"] },
    ),
    godot: e(
      "for",
      [["Script editor"]],
      "Script editor",
      [
        ["Open the script.", "Scene dock ▸ script icon"],
        ["Write for i in 5.", "Script editor"],
        godotRun,
      ],
      "Runs five times.",
      ["Infinite while.", "Change the condition inside the loop."],
      { code: ["gdscript", "for i in 5:\n\tspawn(i)"] },
    ),
  },
  mechanic: {
    why: "Mechanics are the actions players can take. Clear mechanics make a game easy to learn and deep to master.",
    visual: e(
      "Action node",
      [node("Jump")],
      "Node list",
      [
        ["Choose one action (e.g. Jump).", "Node ▸ Jump ▸ Add node"],
        ["Wire it to input.", "Choose output ▸ Choose input ▸ Connect nodes"],
        play,
      ],
      "The mechanic works on input.",
      ["Too many mechanics.", "Start with one."],
    ),
    unity: e(
      "Script component",
      [newScript, ["Inspector", "Add Component"]],
      "Project and Inspector",
      [
        ["Write the mechanic as a script.", "Code editor"],
        ["Attach it.", "Inspector ▸ Add Component"],
        unityPlay,
      ],
      "The mechanic works.",
      ["Mechanic in many scripts.", "Keep one job per script."],
      { na: designNote("Unity", "one script per mechanic.") },
    ),
    unreal: e(
      "Blueprint function",
      [["My Blueprint", "Functions", "+"]],
      "My Blueprint",
      [
        ["Create a function for the mechanic.", "My Blueprint ▸ Functions ▸ +"],
        ["Call it from input.", "Event Graph"],
        unrealPlay,
      ],
      "The mechanic works.",
      ["Logic duplicated.", "Use a function."],
      { na: designNote("Unreal", "one function or component per mechanic.") },
    ),
    godot: e(
      "Script function",
      [["Script editor"]],
      "Script editor",
      [
        ["Write a function for the mechanic.", "Script editor"],
        ["Call it from input.", "Script editor"],
        godotRun,
      ],
      "The mechanic works.",
      ["All in _process.", "Split into functions."],
      { na: designNote("Godot", "one function or node per mechanic.") },
    ),
  },
  method: {
    why: "Methods name a job so you can reuse and test it, keeping code readable.",
    visual: e(
      "Node group",
      [node("Set Variable")],
      "Node list",
      [
        ["Group related nodes.", "Graph"],
        ["Name variables clearly.", "Inspector ▸ Node text or name"],
        play,
      ],
      "The graph is readable.",
      ["Messy wires.", "Keep related nodes together."],
      {
        na: "Our editor has no custom methods. Closest alternative: group and name nodes clearly.",
      },
    ),
    unity: e(
      "C# method",
      [newScript],
      "Code editor",
      [
        ["Open a script.", "Project ▸ double-click script"],
        ["Write a method.", "Code editor"],
        ["Call it.", "Code editor"],
      ],
      "The method runs when called.",
      ["Method never called.", "Call it from Update or an event."],
      {
        code: [
          "csharp",
          "int Damage(int hp, int amount) => Mathf.Max(0, hp - amount);",
        ],
      },
    ),
    unreal: e(
      "Function",
      [["My Blueprint", "Functions", "+"]],
      "My Blueprint",
      [
        ["Add a function.", "My Blueprint ▸ Functions ▸ +"],
        ["Add inputs and outputs.", "Details panel ▸ Inputs / Outputs"],
        ["Call it.", "Event Graph"],
      ],
      "The function runs.",
      [
        "Pure vs impure confusion.",
        "Untick Pure for functions with side effects.",
      ],
      { docs: UE("blueprint-functions-in-unreal-engine") },
    ),
    godot: e(
      "func",
      [["Script editor"]],
      "Script editor",
      [
        ["Write func name(args).", "Script editor"],
        ["Call it.", "Script editor"],
        godotRun,
      ],
      "The function runs.",
      ["Wrong indentation.", "Indent the body."],
      {
        code: [
          "gdscript",
          "func damage(hp: int, amount: int) -> int:\n\treturn max(0, hp - amount)",
        ],
      },
    ),
  },
  milestone: {
    links: ["publishing-monetization-2-s1", "your-first-game-jam-1-s1"],
    why: "Milestones break a project into checkable goals, so you notice early when you're behind.",
    visual: e(
      "Project list",
      [["Create", "Projects"]],
      "Create",
      [
        ["Write three milestones with dates.", "Your notes"],
        ["Export at each milestone.", "Create toolbar ▸ Export to Web"],
        ["Check them off.", "Your notes"],
      ],
      "Each milestone has a playable export.",
      ["Vague goals.", "Define what 'done' looks like."],
      {
        na: "Our editor has no planner. Closest alternative: notes plus an export at each milestone.",
      },
    ),
    unity: e(
      "Version",
      [["Edit", "Project Settings", "Player", "Version"]],
      "Project Settings",
      [
        ["Write milestones.", "Your notes"],
        [
          "Bump Version at each one.",
          "Edit ▸ Project Settings ▸ Player ▸ Version",
        ],
        ["Build.", "File ▸ Build Profiles ▸ Build"],
      ],
      "Each milestone has a versioned build.",
      ["No build.", "Build at every milestone."],
      { na: designNote("Unity", "version numbers and builds.") },
    ),
    unreal: e(
      "Project Version",
      [
        [
          "Edit",
          "Project Settings",
          "Project",
          "Description",
          "Project Version",
        ],
      ],
      "Project Settings",
      [
        ["Write milestones.", "Your notes"],
        [
          "Bump Project Version.",
          "Edit ▸ Project Settings ▸ Project ▸ Description",
        ],
        ["Package.", "Platforms ▸ Windows ▸ Package Project"],
      ],
      "Versioned packages.",
      ["No package.", "Package at each milestone."],
      { na: designNote("Unreal", "project version and packages.") },
    ),
    godot: e(
      "Version",
      [["Project", "Project Settings", "Application", "Config", "Version"]],
      "Project Settings",
      [
        ["Write milestones.", "Your notes"],
        [
          "Bump the version.",
          "Project ▸ Project Settings ▸ Application ▸ Config",
        ],
        ["Export.", "Project ▸ Export…"],
      ],
      "Versioned exports.",
      ["No export.", "Export each milestone."],
      { na: designNote("Godot", "version setting and exports.") },
    ),
  },
  mix: {
    why: "A good mix lets players hear what matters: footsteps, warnings and music all at the right level.",
    visual: e(
      "Play Sound values",
      [node("Play Sound")],
      "Inspector",
      [
        ["Select each Play Sound.", "Graph"],
        ["Adjust values.", "Inspector ▸ Play Sound value"],
        play,
      ],
      "Important sounds are clear.",
      ["Everything loud.", "Lower background sounds."],
      {
        na: "Our editor has no mixer. Closest alternative: adjust each Play Sound value.",
      },
    ),
    unity: e(
      "Audio Mixer",
      [["Window", "Audio", "Audio Mixer"]],
      "Audio Mixer",
      [
        ["Create an Audio Mixer.", "Project ▸ Create ▸ Audio ▸ Audio Mixer"],
        ["Add groups.", "Audio Mixer ▸ Groups ▸ +"],
        ["Route sources and set faders.", "Inspector ▸ Audio Source ▸ Output"],
      ],
      "Groups balance correctly.",
      ["Clipping.", "Keep the master below 0 dB."],
      { docs: U + "Manual/AudioMixer.html" },
    ),
    unreal: e(
      "Submix / Sound Class",
      [["Content Browser", "Add", "Audio", "Classes", "Sound Class"]],
      "Content Browser",
      [
        ["Create Sound Classes.", "Content Browser ▸ Add ▸ Audio ▸ Classes"],
        ["Assign classes to sounds.", "Details panel ▸ Class"],
        ["Set class volumes.", "Details panel ▸ Volume"],
      ],
      "Classes balance.",
      ["Class not set.", "Set it on each sound."],
      { v: false },
    ),
    godot: e(
      "Audio buses",
      [["Bottom panel", "Audio"]],
      "Audio bus panel",
      [
        ["Open the Audio panel.", "Bottom panel ▸ Audio"],
        ["Add buses.", "Audio ▸ Add Bus"],
        ["Route players with Bus.", "Inspector ▸ Bus"],
      ],
      "Buses balance.",
      ["Layout not saved.", "Save default_bus_layout.tres."],
      { docs: G + "tutorials/audio/audio_buses.html" },
    ),
  },
  node: {
    why: "Godot builds everything from nodes. Choosing the right node type gives you the behaviour you need for free.",
    visual: e(
      "Node",
      [["Create", "Your project", "Node"]],
      "Node list",
      [
        ["Open the Node list.", "Create ▸ Node"],
        ["Pick a block.", "Node ▸ dropdown"],
        ["Click Add node.", "Add node"],
      ],
      "A node appears in the graph.",
      ["Wrong block.", "Events start, actions do."],
    ),
    unity: e(
      "Component",
      [["Inspector", "Add Component"]],
      "Inspector",
      [
        ["Select a GameObject.", "Hierarchy"],
        ["Click Add Component.", "Inspector ▸ Add Component"],
        ["Search for a component.", "Add Component ▸ search"],
      ],
      "The component appears.",
      ["Expecting nodes.", "Unity uses components on GameObjects."],
      { notes: "Unity's building blocks are components." },
    ),
    unreal: e(
      "Component",
      [["Components", "Add"]],
      "Components panel",
      [
        ["Open an Actor Blueprint.", "Content Browser"],
        ["Click Add in Components.", "Components ▸ Add"],
        ["Pick a component.", "Components ▸ search"],
      ],
      "The component appears in the tree.",
      ["Wrong parent.", "Drag it under the right component."],
      { notes: "Unreal's building blocks are components inside Actors." },
    ),
    godot: e(
      "Node",
      [["Scene dock", "+"]],
      "Scene dock",
      [
        ["Click + in the Scene dock.", "Scene dock ▸ +"],
        ["Search for a node type.", "Create New Node ▸ search"],
        ["Click Create.", "Create New Node ▸ Create"],
      ],
      "The node appears in the tree.",
      ["Wrong parent.", "Select the parent before adding."],
      {
        docs: G + "getting_started/step_by_step/nodes_and_scenes.html",
        code: ["gdscript", "var sprite := Sprite2D.new()\nadd_child(sprite)"],
      },
    ),
  },
  "object-pool": {
    why: "Pools reuse objects like bullets, avoiding stutters from creating and destroying them all the time.",
    visual: e(
      "Spawn + Destroy",
      [node("Spawn"), node("Destroy")],
      "Node list",
      [
        ["Limit Spawn with a Timer.", "Node ▸ Timer ▸ Add node"],
        ["Destroy objects off-screen.", "Node ▸ Destroy ▸ Add node"],
        play,
      ],
      "Few objects exist at once.",
      ["Endless spawns.", "Add a Timer."],
      {
        na: "Our editor has no pooling. Closest alternative: limit spawns and destroy unused objects.",
      },
    ),
    unity: e(
      "ObjectPool<T>",
      [newScript],
      "Code editor",
      [
        ["Add using UnityEngine.Pool.", "Code editor"],
        ["Create an ObjectPool.", "Code editor"],
        ["Get and Release objects.", "Code editor"],
      ],
      "No GC spikes while shooting.",
      ["State not reset.", "Reset in the Get callback."],
      {
        docs: U + "ScriptReference/Pool.ObjectPool_1.html",
        code: [
          "csharp",
          "var pool = new ObjectPool<GameObject>(() => Instantiate(prefab), o => o.SetActive(true), o => o.SetActive(false));",
        ],
      },
    ),
    unreal: e(
      "Actor array",
      [["Event Graph", "Right-click", "Spawn Actor from Class"]],
      "Event Graph",
      [
        [
          "Spawn a set of actors at start.",
          "Event Graph ▸ Right-click ▸ Spawn Actor from Class",
        ],
        ["Hide unused ones.", "Event Graph ▸ Set Actor Hidden In Game"],
        ["Reuse hidden ones.", "Event Graph"],
      ],
      "Actors are reused.",
      ["Hidden ones collide.", "Disable collision too."],
      {
        na: "Unreal has no general Blueprint pool. Closest alternative: an array of hidden, reusable actors.",
      },
    ),
    godot: e(
      "Node array",
      [["Script editor"]],
      "Script editor",
      [
        ["Instantiate nodes into an array.", "Script editor"],
        ["Hide instead of freeing.", "Script editor"],
        ["Reuse hidden nodes.", "Script editor"],
      ],
      "Object count stays flat.",
      ["Freed nodes reused.", "Never queue_free pooled nodes."],
      {
        na: "Godot has no built-in pool. Closest alternative: an array of reusable nodes.",
        code: ["gdscript", "var pool: Array[Node2D] = []"],
      },
    ),
  },
  palette: {
    why: "A small palette makes art consistent and keeps important things readable.",
    visual: e(
      "Asset colours",
      [["Create", "Your project", "Assets"]],
      "Assets",
      [
        ["Pick 8–16 colours.", "Your art tool"],
        ["Recolour assets.", "Your art tool"],
        ["Add them to your project.", "Create ▸ Assets"],
      ],
      "Art looks unified.",
      ["Too many colours.", "Merge similar ones."],
    ),
    unity: e(
      "Color presets",
      [["Inspector", "Color", "Presets"]],
      "Color picker",
      [
        ["Open any Color field.", "Inspector ▸ Color"],
        [
          "Save your colours as a preset library.",
          "Color picker ▸ Presets ▸ +",
        ],
        ["Reuse them on sprites and UI.", "Inspector"],
      ],
      "Consistent colours.",
      ["Compression shifts colours.", "Set Compression to None."],
      { v: false },
    ),
    unreal: e(
      "Material Parameter Collection",
      [
        [
          "Content Browser",
          "Add",
          "Materials",
          "Material Parameter Collection",
        ],
      ],
      "Content Browser",
      [
        [
          "Create a Material Parameter Collection.",
          "Content Browser ▸ Add ▸ Materials ▸ Material Parameter Collection",
        ],
        ["Add your palette colours.", "Details panel ▸ Vector Parameters"],
        ["Use them in materials.", "Material Graph ▸ Collection Parameter"],
      ],
      "Materials share colours.",
      ["Hard-coded colours.", "Reference the collection."],
      { v: false },
    ),
    godot: e(
      "Swatches",
      [["Inspector", "Color", "Swatches"]],
      "Color picker",
      [
        ["Open a Color property.", "Inspector ▸ Color"],
        ["Add swatches.", "Color picker ▸ Swatches ▸ +"],
        ["Reuse them.", "Inspector"],
      ],
      "Consistent colours.",
      ["Filter blurs pixels.", "Set texture filter to Nearest."],
    ),
  },
  particle: {
    why: "Particles add sparks, dust and magic that make actions feel alive.",
    visual: e(
      "Feedback",
      [node("Play Sound")],
      "Node list",
      [
        ["Add Play Sound and Show Text.", "Node ▸ Play Sound ▸ Add node"],
        [
          "Wire them to the event.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        play,
      ],
      "The event feels rewarding.",
      ["No feedback.", "Connect it to the event."],
      {
        na: "Our editor has no particle system. Closest alternative: sound and text feedback.",
      },
    ),
    unity: e(
      "Particle System",
      [["Hierarchy", "Right-click", "Effects", "Particle System"]],
      "Hierarchy and Inspector",
      [
        [
          "Create a Particle System.",
          "Hierarchy ▸ Right-click ▸ Effects ▸ Particle System",
        ],
        ["Adjust Emission and Shape.", "Inspector ▸ Particle System"],
        unityPlay,
      ],
      "Particles emit.",
      ["Effect loops forever.", "Untick Looping for bursts."],
      {
        docs: U + "Manual/Built-inParticleSystem.html",
        code: ["csharp", "sparks.Play();"],
      },
    ),
    unreal: e(
      "Niagara System",
      [["Content Browser", "Add", "FX", "Niagara System"]],
      "Content Browser",
      [
        [
          "Create a Niagara System.",
          "Content Browser ▸ Add ▸ FX ▸ Niagara System",
        ],
        ["Pick a template emitter.", "Niagara wizard"],
        ["Drag it into the level.", "Viewport"],
      ],
      "Particles play.",
      ["Nothing visible.", "Check the emitter is enabled."],
      { docs: UE("overview-of-niagara-effects-for-unreal-engine") },
    ),
    godot: e(
      "GPUParticles2D",
      [["Scene dock", "+", "GPUParticles2D"]],
      "Scene dock",
      [
        ["Add GPUParticles2D.", "Scene dock ▸ + ▸ GPUParticles2D"],
        ["Add a New ParticleProcessMaterial.", "Inspector ▸ Process Material"],
        godotRun,
      ],
      "Particles emit.",
      ["Nothing visible.", "Add a process material."],
      { docs: G + "tutorials/2d/particle_systems_2d.html" },
    ),
  },
  playtest: {
    links: ["game-design-basics-3-s1", "your-first-game-jam-2-s1"],
    why: "Playtests show what players actually do, which is often not what you planned.",
    visual: e(
      "Export to Web",
      [["Create", "Your project", "Export to Web"]],
      "Create toolbar",
      [
        ["Export the game.", "Create toolbar ▸ Export to Web"],
        ["Watch someone play.", "Your notes"],
        ["Fix the first issue.", "Inspector"],
      ],
      "You have notes from a tester.",
      ["Helping the tester.", "Stay quiet and observe."],
    ),
    unity: e(
      "Build",
      [["File", "Build Profiles"]],
      "Build Profiles",
      [
        ["Build the game.", "File ▸ Build Profiles ▸ Build"],
        ["Watch testers.", "Your notes"],
        ["Fix one issue.", "Inspector"],
      ],
      "Notes from testers.",
      ["Only you test.", "Find someone new."],
      { na: designNote("Unity", "share a build and observe.") },
    ),
    unreal: e(
      "Package",
      [["Platforms", "Windows", "Package Project"]],
      "Platforms menu",
      [
        ["Package.", "Platforms ▸ Windows ▸ Package Project"],
        ["Watch testers.", "Your notes"],
        ["Fix one issue.", "Blueprint editor"],
      ],
      "Notes from testers.",
      ["Leading questions.", "Ask what they think, not if they like it."],
      { na: designNote("Unreal", "share a package and observe.") },
    ),
    godot: e(
      "Export",
      [["Project", "Export…"]],
      "Export dialog",
      [
        ["Export.", "Project ▸ Export…"],
        ["Watch testers.", "Your notes"],
        ["Fix one issue.", "Script editor"],
      ],
      "Notes from testers.",
      ["No notes.", "Write down every hesitation."],
      { na: designNote("Godot", "share an export and observe.") },
    ),
  },
  prefab: {
    why: "Prefabs let you make one object (like a coin) and reuse it everywhere; change the prefab and every copy updates.",
    visual: e(
      "Duplicate asset",
      [["Create", "Your project", "Assets"]],
      "Assets",
      [
        ["Place one coin.", "Create ▸ Assets"],
        ["Place more of the same asset.", "Create ▸ Assets"],
        play,
      ],
      "All coins behave the same.",
      ["Different behaviours.", "Use the same nodes for all."],
      {
        na: "Our editor has no prefabs. Closest alternative: reuse the same asset; its nodes apply to every copy.",
      },
    ),
    unity: e(
      "Prefab",
      [["Hierarchy", "Drag object", "Project window"]],
      "Hierarchy and Project",
      [
        ["Set up an object.", "Hierarchy"],
        [
          "Drag it into the Project window.",
          "Hierarchy ▸ drag ▸ Project window",
        ],
        ["Drag the prefab into the scene again.", "Project ▸ drag ▸ Scene"],
      ],
      "Copies update when you edit the prefab.",
      [
        "Edits only on one copy.",
        "Open the prefab or use Overrides ▸ Apply All.",
      ],
      {
        docs: U + "Manual/CreatingPrefabs.html",
        code: [
          "csharp",
          "Instantiate(coinPrefab, position, Quaternion.identity);",
        ],
      },
    ),
    unreal: e(
      "Blueprint Class",
      [["Content Browser", "Add", "Blueprint Class", "Actor"]],
      "Content Browser",
      [
        [
          "Create an Actor Blueprint.",
          "Content Browser ▸ Add ▸ Blueprint Class ▸ Actor",
        ],
        ["Set it up.", "Blueprint editor"],
        ["Place many copies.", "Content Browser ▸ drag ▸ Viewport"],
      ],
      "Copies update from the Blueprint.",
      ["Editing an instance.", "Edit the Blueprint asset."],
      { notes: "Unreal's prefab equivalent is a Blueprint Class." },
    ),
    godot: e(
      "Scene (.tscn)",
      [["Scene dock", "Right-click", "Save Branch as Scene"]],
      "Scene dock",
      [
        ["Build the object.", "Scene dock"],
        [
          "Right-click its root ▸ Save Branch as Scene.",
          "Scene dock ▸ Right-click ▸ Save Branch as Scene",
        ],
        ["Instance it again.", "Scene dock ▸ Instantiate Child Scene"],
      ],
      "Instances update from the scene.",
      ["Editable Children confusion.", "Edit the .tscn itself."],
      {
        notes: "Godot's prefab equivalent is a saved scene.",
        code: [
          "gdscript",
          'var coin = preload("res://coin.tscn").instantiate()\nadd_child(coin)',
        ],
      },
    ),
  },
  prototype: {
    why: "Prototypes test an idea quickly before you invest in art and polish.",
    visual: e(
      "Template",
      [["Create", "Platformer"]],
      "Create",
      [
        ["Start from a template.", "Create ▸ Platformer"],
        ["Change one rule.", "Inspector"],
        play,
      ],
      "You can test the idea in minutes.",
      ["Polishing.", "Keep it rough."],
    ),
    unity: e(
      "Primitives",
      [["Hierarchy", "Right-click", "3D Object", "Cube"]],
      "Hierarchy",
      [
        ["Use primitives.", "Hierarchy ▸ Right-click ▸ 3D Object"],
        ["Write quick scripts.", "Code editor"],
        unityPlay,
      ],
      "The idea is testable.",
      ["Final art too early.", "Use primitives."],
      { na: designNote("Unity", "primitives and quick scripts.") },
    ),
    unreal: e(
      "Template + shapes",
      [["Unreal Project Browser", "Games"]],
      "Project Browser",
      [
        ["Start from a template.", "Unreal Project Browser ▸ Games"],
        ["Use basic shapes.", "Place Actors ▸ Shapes"],
        unrealPlay,
      ],
      "The idea is testable.",
      ["Over-building.", "Test one idea."],
      { na: designNote("Unreal", "templates and shapes.") },
    ),
    godot: e(
      "Plain nodes",
      [["Scene dock", "+"]],
      "Scene dock",
      [
        ["Use ColorRect / CSG shapes.", "Scene dock ▸ +"],
        ["Write quick scripts.", "Script editor"],
        godotRun,
      ],
      "The idea is testable.",
      ["Clean code too early.", "Prove the idea first."],
      { na: designNote("Godot", "plain nodes and quick scripts.") },
    ),
  },
  raycast: {
    why: "Raycasts find what is in front of you: what the player is aiming at, whether the ground is below, or line of sight.",
    visual: e(
      "On Collision",
      [node("On Collision")],
      "Node list",
      [
        [
          "Use On Collision as a contact test.",
          "Node ▸ On Collision ▸ Add node",
        ],
        ["Connect an action.", "Choose output ▸ Choose input ▸ Connect nodes"],
        play,
      ],
      "Actions run on contact.",
      ["Expecting distance checks.", "Our editor detects contact only."],
      { na: "Our editor has no raycasts. Closest alternative: On Collision." },
    ),
    unity: e(
      "Physics.Raycast",
      [newScript],
      "Code editor",
      [
        ["Open a script.", "Project ▸ double-click script"],
        ["Call Physics.Raycast.", "Code editor"],
        ["Draw it with Debug.DrawRay.", "Scene view"],
      ],
      "You get the hit object.",
      ["Ray hits yourself.", "Use a LayerMask."],
      {
        docs: U + "ScriptReference/Physics.Raycast.html",
        code: [
          "csharp",
          "if (Physics.Raycast(origin, dir, out var hit, 5f)) Debug.Log(hit.collider.name);",
        ],
      },
    ),
    unreal: e(
      "Line Trace By Channel",
      [["Event Graph", "Right-click", "Line Trace By Channel"]],
      "Event Graph",
      [
        [
          "Add Line Trace By Channel.",
          "Event Graph ▸ Right-click ▸ Line Trace By Channel",
        ],
        ["Set Start and End.", "Event Graph"],
        ["Break Hit Result.", "Event Graph ▸ Break Hit Result"],
      ],
      "You get the hit actor.",
      ["Can't see it.", "Set Draw Debug Type to For Duration."],
      { docs: UE("traces-with-raycasts-in-unreal-engine") },
    ),
    godot: e(
      "RayCast2D / RayCast3D",
      [["Scene dock", "+", "RayCast2D"]],
      "Scene dock and Inspector",
      [
        ["Add a RayCast2D.", "Scene dock ▸ + ▸ RayCast2D"],
        ["Set Target Position.", "Inspector ▸ Target Position"],
        ["Check is_colliding().", "Script editor"],
      ],
      "You get the collider.",
      ["Never collides.", "Check Collision Mask."],
      {
        docs: G + "classes/class_raycast2d.html",
        code: [
          "gdscript",
          "if $RayCast2D.is_colliding():\n\tprint($RayCast2D.get_collider())",
        ],
      },
    ),
  },
  regression: {
    why: "Regressions are bugs that come back. Catching them early stops old problems returning.",
    visual: e(
      "Undo",
      [["Create", "Your project", "Undo"]],
      "Create toolbar",
      [
        ["Notice the problem.", play[1]],
        ["Undo recent changes one by one.", "Create toolbar ▸ Undo"],
        ["Find the change that caused it.", "Your notes"],
      ],
      "You find the cause.",
      ["Undoing many at once.", "One step at a time."],
    ),
    unity: e(
      "Test Runner",
      [["Window", "General", "Test Runner"]],
      "Test Runner",
      [
        ["Write a test for the bug.", "Code editor"],
        ["Run it.", "Window ▸ General ▸ Test Runner ▸ Run All"],
        ["Keep it to catch the bug if it returns.", "Test Runner"],
      ],
      "The test fails if the bug returns.",
      ["No test.", "Add one for every fixed bug."],
      { v: false },
    ),
    unreal: e(
      "Automation tests",
      [["Tools", "Session Frontend", "Automation"]],
      "Session Frontend",
      [
        ["Open Session Frontend.", "Tools ▸ Session Frontend"],
        ["Run automation tests.", "Session Frontend ▸ Automation"],
        ["Add a test for the bug.", "C++ or Functional Test actor"],
      ],
      "Tests catch the regression.",
      ["No tests.", "Add a Functional Test."],
      { v: false },
    ),
    godot: e(
      "assert / test add-on",
      [["Script editor"]],
      "Script editor",
      [
        ["Add an assert for the bug.", "Script editor"],
        ["Run the scene.", "Run bar ▸ Run Current Scene (F6)"],
        ["Keep the check.", "Script editor"],
      ],
      "The assert fails if the bug returns.",
      ["assert in release.", "asserts only run in debug."],
      {
        na: "Godot has no built-in test runner. Closest alternative: asserts or a test add-on like GUT.",
        code: ["gdscript", "assert(damage(5, 10) == 0)"],
      },
    ),
  },
  replication: {
    why: "Replication keeps every player's view of the game in sync.",
    visual: e(
      "Shared values",
      [["Create", "Your project", "Inspector"]],
      "Inspector",
      [
        ["List values all players must see.", "Your notes"],
        ["Note who updates them.", "Your notes"],
        play,
      ],
      "You know what would be replicated.",
      ["Replicating everything.", "Only shared state."],
      {
        na: "Our editor is single-player. Closest alternative: plan which values would be shared.",
      },
    ),
    unity: e(
      "NetworkVariable",
      [["Inspector", "Add Component", "NetworkObject"]],
      "Inspector and Code editor",
      [
        ["Add a NetworkObject.", "Inspector ▸ Add Component ▸ NetworkObject"],
        ["Use NetworkVariable for shared values.", "Code editor"],
        ["Test with Host + Client.", "NetworkManager"],
      ],
      "Values sync to clients.",
      ["Client writes.", "Write on the server."],
      {
        v: false,
        code: ["csharp", "public NetworkVariable<int> score = new();"],
      },
    ),
    unreal: e(
      "Replicated variable",
      [["Details panel", "Replication", "Replicated"]],
      "Details panel",
      [
        [
          "Tick Replicates on the actor.",
          "Class Defaults ▸ Replication ▸ Replicates",
        ],
        ["Set a variable to Replicated.", "Details panel ▸ Replication"],
        ["Play as Listen Server.", "Play ▸ ⋮ ▸ Net Mode"],
      ],
      "Values sync.",
      ["Actor not replicated.", "Tick Replicates."],
      { docs: UE("replicate-actor-properties-in-unreal-engine") },
    ),
    godot: e(
      "MultiplayerSynchronizer",
      [["Scene dock", "+", "MultiplayerSynchronizer"]],
      "Scene dock and Replication panel",
      [
        [
          "Add a MultiplayerSynchronizer.",
          "Scene dock ▸ + ▸ MultiplayerSynchronizer",
        ],
        ["Add properties.", "Bottom panel ▸ Replication"],
        ["Run two instances.", "Debug ▸ Customize Run Instances…"],
      ],
      "Properties sync.",
      ["Property missing.", "Add it in the Replication panel."],
      { docs: G + "classes/class_multiplayersynchronizer.html" },
    ),
  },
  rigidbody: {
    why: "Rigidbodies let physics move objects realistically: falling, bouncing and being pushed.",
    visual: e(
      "Gravity node",
      [node("Gravity")],
      "Node list",
      [
        ["Add Gravity.", "Node ▸ Gravity ▸ Add node"],
        ["Add Collider.", "Node ▸ Collider ▸ Add node"],
        play,
      ],
      "The player falls and lands.",
      ["Floats.", "Connect Gravity."],
      { notes: "Our Gravity + Collider nodes act like a simple rigidbody." },
    ),
    unity: e(
      "Rigidbody 2D",
      [["Inspector", "Add Component", "Rigidbody 2D"]],
      "Inspector",
      [
        ["Select an object.", "Hierarchy"],
        ["Add Rigidbody 2D.", "Inspector ▸ Add Component ▸ Rigidbody 2D"],
        unityPlay,
      ],
      "It falls with gravity.",
      ["Doesn't fall.", "Body Type must be Dynamic."],
      {
        docs:
          U + "Manual/2d-physics/rigidbody/introduction-to-rigidbody-2d.html",
        code: [
          "csharp",
          "body.linearVelocity = new Vector2(x, body.linearVelocity.y);",
        ],
      },
    ),
    unreal: e(
      "Simulate Physics",
      [["Details panel", "Physics", "Simulate Physics"]],
      "Details panel",
      [
        ["Select a mesh.", "Viewport"],
        [
          "Tick Simulate Physics.",
          "Details panel ▸ Physics ▸ Simulate Physics",
        ],
        unrealPlay,
      ],
      "It falls with physics.",
      ["Mobility Static.", "Set Movable."],
    ),
    godot: e(
      "RigidBody2D",
      [["Scene dock", "+", "RigidBody2D"]],
      "Scene dock",
      [
        ["Add RigidBody2D.", "Scene dock ▸ + ▸ RigidBody2D"],
        ["Add a CollisionShape2D child.", "Scene dock ▸ + ▸ CollisionShape2D"],
        godotRun,
      ],
      "It falls.",
      ["Moving it with position.", "Use forces or impulses."],
      {
        docs: G + "classes/class_rigidbody2d.html",
        code: ["gdscript", "apply_central_impulse(Vector2(0, -300))"],
      },
    ),
  },
  "safe-area": {
    why: "Phones have notches and gesture bars. Keeping UI in the safe area keeps it visible and tappable.",
    visual: e(
      "Edge spacing",
      [["Create", "Your project", "Assets"]],
      "Scene preview",
      [
        ["Keep buttons away from edges.", "Scene preview"],
        ["Test on a phone.", "Phone browser"],
        ["Move anything that is hidden.", "Scene preview"],
      ],
      "Nothing is hidden on a phone.",
      ["Buttons in corners.", "Leave margins."],
      {
        na: "Our editor has no safe-area setting. Closest alternative: leave margins at the edges.",
      },
    ),
    unity: e(
      "Screen.safeArea",
      [["Window", "General", "Device Simulator"]],
      "Device Simulator",
      [
        ["Open the Device Simulator.", "Window ▸ General ▸ Device Simulator"],
        ["Pick a notched phone.", "Device Simulator ▸ device list"],
        ["Anchor UI to Screen.safeArea.", "Code editor"],
      ],
      "UI avoids the notch.",
      ["Only portrait tested.", "Test landscape too."],
      {
        docs: U + "ScriptReference/Screen-safeArea.html",
        code: ["csharp", "Rect safe = Screen.safeArea;"],
      },
    ),
    unreal: e(
      "Safe Zone",
      [["Widget Blueprint", "Palette", "Panel", "Safe Zone"]],
      "Widget Designer",
      [
        ["Add a Safe Zone.", "Widget Blueprint ▸ Palette ▸ Panel ▸ Safe Zone"],
        ["Put the HUD inside it.", "Hierarchy"],
        ["Preview a device.", "Widget Designer ▸ Screen Size"],
      ],
      "HUD stays inside.",
      ["HUD outside Safe Zone.", "Nest it inside."],
      { v: false },
    ),
    godot: e(
      "get_display_safe_area",
      [["Script editor"]],
      "Script editor",
      [
        ["Read DisplayServer.get_display_safe_area().", "Script editor"],
        ["Set margins on a MarginContainer.", "Script editor"],
        ["Test on a phone.", "Project ▸ Export… ▸ Android"],
      ],
      "HUD avoids the notch.",
      ["Desktop looks the same.", "Test on a device."],
      {
        docs: G + "classes/class_displayserver.html",
        code: ["gdscript", "var safe := DisplayServer.get_display_safe_area()"],
      },
    ),
  },
  scene: {
    why: "Scenes organise your game into levels and menus you can load, save and reuse.",
    visual: e(
      "Scenes",
      [["Create", "Your project", "Add scene"]],
      "Create",
      [
        ["Add a scene.", "Create ▸ Add scene"],
        ["Switch between scenes.", "Create ▸ Scenes"],
        ["Use Change Scene to link them.", "Node ▸ Change Scene ▸ Add node"],
      ],
      "You can move between scenes.",
      ["No destination.", "Pick one in the Inspector."],
    ),
    unity: e(
      "Scene",
      [
        ["File", "New Scene"],
        ["File", "Build Profiles", "Scene List"],
      ],
      "File menu",
      [
        ["Create a scene.", "File ▸ New Scene"],
        ["Save it.", "File ▸ Save"],
        ["Add it to the Scene List.", "File ▸ Build Profiles ▸ Scene List"],
      ],
      "It loads with SceneManager.",
      ["Not in build.", "Add to the Scene List."],
      { code: ["csharp", 'SceneManager.LoadScene("Level2");'], v: false },
    ),
    unreal: e(
      "Level",
      [["File", "New Level"]],
      "File menu",
      [
        ["Create a level.", "File ▸ New Level"],
        ["Save it.", "File ▸ Save Current Level"],
        ["Open it with Open Level.", "Event Graph ▸ Open Level (by Name)"],
      ],
      "The level loads.",
      ["Wrong name.", "Use the asset name."],
      { notes: "Unreal calls scenes Levels (Maps)." },
    ),
    godot: e(
      "Scene (.tscn)",
      [["Scene", "New Scene"]],
      "Scene menu",
      [
        ["Create a scene.", "Scene ▸ New Scene"],
        ["Save it.", "Scene ▸ Save Scene"],
        ["Change to it.", "Script editor"],
      ],
      "The scene loads.",
      ["Wrong path.", "Copy from FileSystem."],
      {
        code: [
          "gdscript",
          'get_tree().change_scene_to_file("res://level2.tscn")',
        ],
      },
    ),
  },
  shader: {
    why: "Shaders decide how surfaces look, enabling water, glow and stylised effects.",
    visual: e(
      "Colours",
      [["Create", "Your project", "Assets"]],
      "Assets",
      [
        ["Recolour assets.", "Create ▸ Assets"],
        ["Compare looks.", play[1]],
        ["Keep the clearest one.", "Your notes"],
      ],
      "You picked a look.",
      ["Low contrast.", "Increase contrast."],
      {
        na: "Our editor has no shaders. Closest alternative: recoloured assets.",
      },
    ),
    unity: e(
      "Shader Graph",
      [
        [
          "Project",
          "Right-click",
          "Create",
          "Shader Graph",
          "URP",
          "Lit Shader Graph",
        ],
      ],
      "Project window",
      [
        [
          "Create a Shader Graph.",
          "Project ▸ Right-click ▸ Create ▸ Shader Graph",
        ],
        ["Edit nodes and Save Asset.", "Shader Graph"],
        [
          "Make a material from it.",
          "Project ▸ Right-click ▸ Create ▸ Material",
        ],
      ],
      "The material uses your shader.",
      ["Pink material.", "Match the render pipeline."],
      { v: false },
    ),
    unreal: e(
      "Material",
      [["Content Browser", "Add", "Material"]],
      "Content Browser",
      [
        ["Create a Material.", "Content Browser ▸ Add ▸ Material"],
        ["Edit the graph.", "Material Editor"],
        ["Apply and assign.", "Details panel ▸ Materials"],
      ],
      "The surface changes.",
      ["Not applied.", "Click Apply."],
      { docs: UE("unreal-engine-materials") },
    ),
    godot: e(
      "ShaderMaterial",
      [["Inspector", "Material", "New ShaderMaterial"]],
      "Inspector",
      [
        [
          "Create a ShaderMaterial.",
          "Inspector ▸ Material ▸ New ShaderMaterial",
        ],
        ["Create a New Shader.", "Inspector ▸ Shader ▸ New Shader"],
        ["Write fragment().", "Shader editor"],
      ],
      "The surface changes.",
      ["Wrong shader_type.", "Use canvas_item for 2D."],
      {
        docs: G + "tutorials/shaders/introduction_to_shaders.html",
        code: [
          "gdscript",
          "shader_type canvas_item;\nvoid fragment() { COLOR.rgb = vec3(1.0) - COLOR.rgb; }",
        ],
      },
    ),
  },
  signal: {
    why: "Signals let one node tell others something happened without them being tightly linked.",
    visual: e(
      "Event node",
      [node("On Collision")],
      "Node list",
      [
        ["Add an event node.", "Node ▸ On Collision ▸ Add node"],
        [
          "Connect it to an action.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        play,
      ],
      "The action runs on the event.",
      ["Unconnected.", "Wire them."],
      { notes: "Our event nodes work like signals." },
    ),
    unity: e(
      "UnityEvent / C# event",
      [["Inspector", "Button", "On Click ()"]],
      "Inspector",
      [
        ["Declare a UnityEvent.", "Code editor"],
        ["Assign listeners in the Inspector.", "Inspector ▸ On Click ()"],
        ["Invoke it.", "Code editor"],
      ],
      "Listeners run.",
      ["Not public.", "Listener methods must be public."],
      {
        code: [
          "csharp",
          "public UnityEvent onCollected;\nonCollected.Invoke();",
        ],
      },
    ),
    unreal: e(
      "Event Dispatcher",
      [["My Blueprint", "Event Dispatchers", "+"]],
      "My Blueprint",
      [
        ["Add an Event Dispatcher.", "My Blueprint ▸ Event Dispatchers ▸ +"],
        ["Call it.", "Event Graph"],
        ["Bind to it elsewhere.", "Event Graph ▸ Bind Event"],
      ],
      "Bound events run.",
      ["Never bound.", "Bind before calling."],
      { docs: UE("event-dispatchers-in-unreal-engine") },
    ),
    godot: e(
      "Signal",
      [["Node dock", "Signals"]],
      "Node dock",
      [
        ["Select a node.", "Scene dock"],
        ["Open Node ▸ Signals.", "Node dock ▸ Signals"],
        ["Connect a signal.", "Node dock ▸ Signals ▸ Connect"],
      ],
      "The function runs on emit.",
      ["Wrong function name.", "Use the generated name."],
      {
        docs: G + "getting_started/step_by_step/signals.html",
        code: ["gdscript", "signal collected\ncollected.emit()"],
      },
    ),
  },
  silhouette: {
    why: "Players recognise characters by shape. A strong silhouette stays readable at small sizes.",
    visual: e(
      "Dark sprite",
      [["Create", "Your project", "Assets"]],
      "Assets",
      [
        ["Fill the sprite black.", "Your art tool"],
        ["Place it.", "Create ▸ Assets"],
        play,
      ],
      "It's still recognisable.",
      ["Blob shape.", "Add distinct outlines."],
    ),
    unity: e(
      "Sprite Renderer Color",
      [["Inspector", "Sprite Renderer", "Color"]],
      "Inspector",
      [
        ["Select the sprite.", "Hierarchy"],
        ["Set Color to black.", "Inspector ▸ Sprite Renderer ▸ Color"],
        unityPlay,
      ],
      "It reads as a shape.",
      ["Only zoomed in.", "Check at game size."],
    ),
    unreal: e(
      "Sprite Color",
      [["Details panel", "Sprite Color"]],
      "Details panel",
      [
        ["Select the Paper2D sprite actor.", "Viewport"],
        ["Set Sprite Color to black.", "Details panel ▸ Sprite Color"],
        unrealPlay,
      ],
      "It reads as a shape.",
      ["Paper2D disabled.", "Enable it in Plugins."],
      { v: false },
    ),
    godot: e(
      "Modulate",
      [["Inspector", "CanvasItem", "Visibility", "Modulate"]],
      "Inspector",
      [
        ["Select the Sprite2D.", "Scene dock"],
        [
          "Set Modulate to black.",
          "Inspector ▸ CanvasItem ▸ Visibility ▸ Modulate",
        ],
        godotRun,
      ],
      "It reads as a shape.",
      ["Forgot to reset.", "Set Modulate back to white."],
    ),
  },
  sprite: {
    why: "Sprites are the pictures players see. Movement and collision stay separate, so you can swap art freely.",
    visual: e(
      "Generate placeholder sprite",
      [["Create", "Platformer", "Generate placeholder sprite"]],
      "Project editor",
      [
        ["Open a Platformer project.", "Create ▸ Platformer"],
        [
          "Generate a placeholder sprite.",
          "Create ▸ Generate placeholder sprite",
        ],
        play,
      ],
      "The player shows the new art and still moves.",
      ["Expecting new movement.", "Art doesn't change movement."],
    ),
    unity: e(
      "Sprite (2D and UI)",
      [
        [
          "Project",
          "Image asset",
          "Inspector",
          "Texture Type",
          "Sprite (2D and UI)",
        ],
      ],
      "Project and Inspector",
      [
        ["Import a PNG.", "Project ▸ Import New Asset"],
        ["Set Texture Type to Sprite (2D and UI).", "Inspector ▸ Texture Type"],
        ["Drag it into the Scene.", "Scene view"],
      ],
      "A Sprite Renderer shows the image.",
      ["Sprite Mode Multiple.", "Use Single for one image."],
      {
        docs: U + "Manual/texture-type-sprite.html",
        code: [
          "csharp",
          "GetComponent<SpriteRenderer>().sprite = playerImage;",
        ],
      },
    ),
    unreal: e(
      "Paper2D Sprite",
      [
        [
          "Content Browser",
          "Right-click texture",
          "Sprite Actions",
          "Create Sprite",
        ],
      ],
      "Content Browser",
      [
        ["Import a PNG.", "Content Browser ▸ Import"],
        [
          "Create a sprite.",
          "Right-click texture ▸ Sprite Actions ▸ Create Sprite",
        ],
        ["Drag it into the level.", "Viewport"],
      ],
      "The sprite is visible.",
      ["Blurry.", "Apply Paper2D Texture Settings."],
      { v: false, docs: UE("paper-2d-sprites-in-unreal-engine") },
    ),
    godot: e(
      "Sprite2D",
      [["Scene dock", "+", "Sprite2D"]],
      "Scene dock and Inspector",
      [
        ["Add a Sprite2D.", "Scene dock ▸ + ▸ Sprite2D"],
        ["Set Texture.", "Inspector ▸ Texture"],
        godotRun,
      ],
      "The sprite is visible.",
      ["Off-screen.", "Check Position."],
      {
        docs: G + "classes/class_sprite2d.html",
        code: ["gdscript", '$Sprite2D.texture = preload("res://player.png")'],
      },
    ),
  },
  "texture-atlas": {
    why: "Atlases combine many images into one, so the game draws faster.",
    visual: e(
      "Assets",
      [["Create", "Your project", "Assets"]],
      "Assets",
      [
        ["Keep sprites consistent in size.", "Your art tool"],
        ["Remove unused assets.", "Create ▸ Assets"],
        play,
      ],
      "Only needed assets remain.",
      ["Unused art.", "Delete it."],
      {
        na: "Our editor packs assets automatically. Closest alternative: keep sprites few and consistent.",
      },
    ),
    unity: e(
      "Sprite Atlas",
      [["Project", "Right-click", "Create", "2D", "Sprite Atlas"]],
      "Project and Inspector",
      [
        [
          "Create a Sprite Atlas.",
          "Project ▸ Right-click ▸ Create ▸ 2D ▸ Sprite Atlas",
        ],
        [
          "Add sprites to Objects for Packing.",
          "Inspector ▸ Objects for Packing",
        ],
        ["Click Pack Preview.", "Inspector ▸ Pack Preview"],
      ],
      "Sprites pack into one texture.",
      ["Not used at runtime.", "Enable Sprite Atlas V2 in Editor settings."],
      { v: false },
    ),
    unreal: e(
      "Sprite sheet",
      [
        [
          "Content Browser",
          "Right-click texture",
          "Sprite Actions",
          "Extract Sprites",
        ],
      ],
      "Content Browser",
      [
        ["Import one sheet.", "Content Browser ▸ Import"],
        ["Extract Sprites.", "Right-click ▸ Sprite Actions ▸ Extract Sprites"],
        ["Use them.", "Flipbook"],
      ],
      "Sprites come from one texture.",
      ["Wrong grid.", "Set the cell size."],
      { v: false },
    ),
    godot: e(
      "AtlasTexture",
      [["Inspector", "Texture", "New AtlasTexture"]],
      "Inspector",
      [
        [
          "Create a New AtlasTexture.",
          "Inspector ▸ Texture ▸ New AtlasTexture",
        ],
        ["Set Atlas to the sheet.", "Inspector ▸ Atlas"],
        ["Set the Region.", "Inspector ▸ Region"],
      ],
      "Shows one region of the sheet.",
      ["Bleeding edges.", "Add padding."],
      { docs: G + "classes/class_atlastexture.html" },
    ),
  },
  transform: {
    why: "Every object has a position, rotation and scale. Changing the transform is how things move.",
    visual: e(
      "Move node",
      [node("Move")],
      "Node list and Inspector",
      [
        ["Add Move.", "Node ▸ Move ▸ Add node"],
        ["Set Move value.", "Inspector ▸ Move value"],
        play,
      ],
      "The object changes position.",
      ["Too fast.", "Lower the value."],
    ),
    unity: e(
      "Transform",
      [["Inspector", "Transform"]],
      "Inspector",
      [
        ["Select an object.", "Hierarchy"],
        ["Edit Position, Rotation, Scale.", "Inspector ▸ Transform"],
        ["Change it in code.", "Code editor"],
      ],
      "The object moves.",
      [
        "Moving physics bodies via transform.",
        "Use Rigidbody methods instead.",
      ],
      {
        code: [
          "csharp",
          "transform.position += Vector3.right * Time.deltaTime;",
        ],
      },
    ),
    unreal: e(
      "Transform",
      [["Details panel", "Transform"]],
      "Details panel",
      [
        ["Select an actor.", "Viewport"],
        ["Edit Location, Rotation, Scale.", "Details panel ▸ Transform"],
        ["Use Set Actor Location in Blueprint.", "Event Graph"],
      ],
      "The actor moves.",
      ["Mobility Static.", "Set Movable."],
      { code: ["blueprint", "Set Actor Location (New Location)"] },
    ),
    godot: e(
      "Transform",
      [["Inspector", "Node2D", "Transform"]],
      "Inspector",
      [
        ["Select a node.", "Scene dock"],
        ["Edit Position, Rotation, Scale.", "Inspector ▸ Node2D ▸ Transform"],
        ["Change it in code.", "Script editor"],
      ],
      "The node moves.",
      ["Moving bodies via position.", "Use move_and_slide or forces."],
      { code: ["gdscript", "position += Vector2.RIGHT * 100 * delta"] },
    ),
  },
  trigger: {
    why: "Triggers detect when something enters an area (coins, checkpoints, doors) without blocking movement.",
    visual: e(
      "On Collision",
      [node("On Collision")],
      "Node list",
      [
        ["Add On Collision.", "Node ▸ On Collision ▸ Add node"],
        ["Connect Add Score.", "Choose output ▸ Choose input ▸ Connect nodes"],
        play,
      ],
      "Touching runs the action.",
      ["Unconnected.", "Wire it."],
    ),
    unity: e(
      "Is Trigger",
      [["Inspector", "Box Collider 2D", "Is Trigger"]],
      "Inspector",
      [
        ["Add a collider.", "Inspector ▸ Add Component ▸ Box Collider 2D"],
        ["Tick Is Trigger.", "Inspector ▸ Is Trigger"],
        ["Handle OnTriggerEnter2D.", "Code editor"],
      ],
      "Overlaps are reported.",
      ["No event.", "One object needs a Rigidbody 2D."],
      { code: ["csharp", "void OnTriggerEnter2D(Collider2D other) { }"] },
    ),
    unreal: e(
      "Trigger Box",
      [
        [
          "Quickly Add to the Project",
          "Place Actors",
          "Volumes",
          "Trigger Box",
        ],
      ],
      "Place Actors",
      [
        ["Place a Trigger Box.", "Place Actors ▸ Volumes ▸ Trigger Box"],
        ["Add OnActorBeginOverlap in the Level Blueprint.", "Level Blueprint"],
        unrealPlay,
      ],
      "Overlap fires.",
      ["Not firing.", "Enable Generate Overlap Events."],
    ),
    godot: e(
      "Area2D",
      [["Scene dock", "+", "Area2D"]],
      "Scene dock",
      [
        ["Add Area2D with a shape.", "Scene dock ▸ + ▸ Area2D"],
        ["Connect body_entered.", "Node dock ▸ Signals ▸ body_entered"],
        godotRun,
      ],
      "Signal fires on overlap.",
      ["Mask mismatch.", "Check Collision Mask."],
      { docs: G + "classes/class_area2d.html" },
    ),
  },
  "uv-coordinates": {
    why: "UVs map a texture onto a surface. Understanding them helps you fix stretched textures and write shaders.",
    visual: e(
      "Sprite",
      [["Create", "Your project", "Assets"]],
      "Assets",
      [
        ["Place a sprite.", "Create ▸ Assets"],
        ["Notice it's drawn from its image corners.", "Scene preview"],
        play,
      ],
      "You can explain image corners as UVs.",
      ["Stretched art.", "Keep the aspect ratio."],
      {
        na: "Our editor has no UV editing. Closest alternative: observe how sprites map their image.",
      },
    ),
    unity: e(
      "UV node",
      [["Shader Graph", "Right-click", "Create Node", "UV"]],
      "Shader Graph",
      [
        ["Open a Shader Graph.", "Project ▸ double-click"],
        ["Add a UV node.", "Shader Graph ▸ Create Node ▸ UV"],
        ["Connect to Base Color.", "Shader Graph"],
      ],
      "A red-green gradient shows.",
      ["Pink.", "Match the pipeline."],
      { v: false },
    ),
    unreal: e(
      "TexCoord",
      [["Material Graph", "Right-click", "TexCoord"]],
      "Material Editor",
      [
        ["Open a Material.", "Content Browser"],
        ["Add TexCoord.", "Material Graph ▸ Right-click ▸ TexCoord"],
        ["Connect to Base Color.", "Material Graph"],
      ],
      "A gradient shows.",
      ["Not applied.", "Click Apply."],
    ),
    godot: e(
      "UV",
      [["Shader editor"]],
      "Shader editor",
      [
        ["Create a ShaderMaterial.", "Inspector ▸ Material"],
        ["Write COLOR = vec4(UV, 0, 1).", "Shader editor"],
        ["View it.", "2D viewport"],
      ],
      "A gradient shows.",
      ["Wrong shader_type.", "Use canvas_item."],
      { code: ["gdscript", "void fragment() { COLOR = vec4(UV, 0.0, 1.0); }"] },
    ),
  },
  variable: {
    why: "Variables store the game's state: health, score and speed. Change them and the game changes.",
    visual: e(
      "Set Variable",
      [node("Set Variable")],
      "Node list",
      [
        ["Add Set Variable.", "Node ▸ Set Variable ▸ Add node"],
        ["Name it and set a value.", "Inspector ▸ Node text or name"],
        ["Read it with Get Variable.", "Node ▸ Get Variable ▸ Add node"],
      ],
      "The value is stored and read.",
      ["Name mismatch.", "Use the same name."],
    ),
    unity: e(
      "Field",
      [newScript, ["Inspector", "your script"]],
      "Code editor and Inspector",
      [
        ["Declare a field.", "Code editor"],
        ["Mark it [SerializeField].", "Code editor"],
        ["Edit it in the Inspector.", "Inspector ▸ your script"],
      ],
      "The value shows and changes.",
      ["Not visible.", "Add [SerializeField]."],
      { code: ["csharp", "[SerializeField] int score;"] },
    ),
    unreal: e(
      "Variable",
      [["My Blueprint", "Variables", "+"]],
      "My Blueprint",
      [
        ["Add a variable.", "My Blueprint ▸ Variables ▸ +"],
        ["Pick its type.", "Details panel ▸ Variable Type"],
        ["Get/Set it in the graph.", "Event Graph"],
      ],
      "The value is used.",
      ["Default not saved.", "Compile first."],
      { docs: UE("blueprint-variables-in-unreal-engine") },
    ),
    godot: e(
      "var",
      [["Script editor"]],
      "Script editor",
      [
        ["Write var score := 0.", "Script editor"],
        ["Add @export to edit it.", "Script editor"],
        ["Change it in code.", "Script editor"],
      ],
      "The value changes.",
      ["Type error.", "Keep the same type."],
      { code: ["gdscript", "@export var score := 0"] },
    ),
  },
};

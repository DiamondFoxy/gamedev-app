// Tutorials: gem-unlocked reward courses (Puzzle Game Design, Roguelike
// Dungeons, Boss Battle Design, Inventory & Crafting, Tilemaps & World Building).
const U = "https://docs.unity3d.com/6000.0/Documentation/";
const UE = (page) =>
  `https://dev.epicgames.com/documentation/en-us/unreal-engine/${page}?application_version=5.4`;
const G = "https://docs.godotengine.org/en/4.3/";
const addNode = (block) => [
  "Create",
  "Your project",
  "Node",
  block,
  "Add node",
];
const newScript = [
  "Project",
  "Right-click",
  "Create",
  "Scripting",
  "MonoBehaviour Script",
];
const bpActor = ["Content Browser", "Add", "Blueprint Class", "Actor"];
const godotScript = ["Scene dock", "Right-click node", "Attach Script"];

export default {
  // ---------- Puzzle Game Design ----------
  "puzzle-game-design-1": {
    task: "Build a room that teaches one rule",
    goal: "Build a single room where the only way out uses one new rule, such as a switch that opens a door.",
    why: "Players learn best when a room asks one question. If the exit needs only the new rule, the player discovers it by doing, not by reading.",
    result:
      "A small room with one switch and one door that opens only when the switch is used.",
    visual: {
      name: "On Collision node",
      at: [addNode("On Collision"), addNode("Set Variable")],
      panel: "Node list",
      steps: [
        ["Add a switch tile and a door tile to the scene.", "Create ▸ Assets"],
        [
          "Add On Collision for the switch and connect it to Set Variable (open = 1).",
          "Node ▸ On Collision ▸ Add node",
        ],
        [
          "Add If (open = 1) and connect it to Destroy on the door.",
          "Node ▸ If ▸ Add node",
        ],
        ["Play and step on the switch.", "Create toolbar ▸ Play"],
      ],
      check: "The door disappears only after the player touches the switch.",
      mistakes: [
        [
          "The door opens at the start.",
          "Wire Destroy through the If node, not straight from On Start.",
        ],
      ],
    },
    unity: {
      name: "Is Trigger",
      at: [["Inspector", "Box Collider 2D", "Is Trigger"], newScript],
      panel: "Inspector",
      docs: U + "ScriptReference/Collider2D-isTrigger.html",
      steps: [
        [
          "Create a Square sprite for the switch and add a Box Collider 2D with Is Trigger ticked.",
          "Inspector ▸ Add Component ▸ Box Collider 2D",
        ],
        [
          "Create a Switch script that opens the door in OnTriggerEnter2D.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
          {
            code: [
              "csharp",
              'public GameObject door;\nvoid OnTriggerEnter2D(Collider2D other) {\n  if (other.CompareTag("Player")) door.SetActive(false);\n}',
            ],
          },
        ],
        [
          "Drag the door object into the Door field.",
          "Inspector ▸ Switch ▸ Door",
        ],
        ["Play and walk onto the switch.", "Toolbar ▸ Play"],
      ],
      check: "The door hides when the player steps on the switch.",
      mistakes: [
        [
          "Nothing happens.",
          "Tag the player Player and make sure one object has a Rigidbody 2D.",
        ],
      ],
    },
    unreal: {
      name: "Box Collision",
      at: [bpActor, ["Components", "Add", "Box Collision"]],
      panel: "Components panel",
      docs: UE("collision-in-unreal-engine---overview"),
      steps: [
        [
          "Create a BP_Switch Actor Blueprint.",
          "Content Browser ▸ Add ▸ Blueprint Class ▸ Actor",
        ],
        ["Add a Box Collision component.", "Components ▸ Add ▸ Box Collision"],
        [
          "From On Component Begin Overlap, call Set Actor Hidden In Game and Set Actor Enable Collision (false) on a Door variable.",
          "Event Graph",
        ],
        [
          "Set the Door variable to the door in the level, then Play.",
          "Details panel ▸ Door",
        ],
      ],
      check: "The door vanishes when the player overlaps the switch.",
      mistakes: [
        [
          "Door variable is empty.",
          "Tick Instance Editable on the variable and pick the door in the Details panel.",
        ],
      ],
    },
    godot: {
      name: "Area2D",
      at: [["Scene dock", "+", "Area2D"], godotScript],
      panel: "Scene dock",
      docs: G + "classes/class_area2d.html",
      steps: [
        [
          "Add an Area2D with a CollisionShape2D for the switch.",
          "Scene dock ▸ + ▸ Area2D",
        ],
        [
          "Connect body_entered to the switch script.",
          "Node dock ▸ Signals ▸ body_entered",
        ],
        [
          "Free the door when the player enters.",
          "Scene dock ▸ Right-click node ▸ Attach Script",
          {
            code: [
              "gdscript",
              '@export var door: Node2D\nfunc _on_body_entered(body):\n\tif body.name == "Player":\n\t\tdoor.queue_free()',
            ],
          },
        ],
        ["Run the scene.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The door disappears when the player enters the switch.",
      mistakes: [
        [
          "Signal never fires.",
          "Check the switch's Mask includes the player's collision layer.",
        ],
      ],
    },
    q: [
      "choice",
      "Why should a first puzzle room use only one new rule?",
      [
        "So the player learns the rule by solving it",
        "So the level is shorter",
        "So you need fewer sprites",
      ],
      0,
      "One question per room lets the player discover the rule without confusion.",
      0,
    ],
  },
  "puzzle-game-design-2": {
    task: "Combine two rules in one puzzle",
    goal: "Make a puzzle that needs two rules the player already knows, such as a switch and a box that holds it down.",
    why: "Combining known rules creates new puzzles without new mechanics. The player feels clever because they already had every piece.",
    result:
      "A room where a pushable box must sit on the switch so the door stays open.",
    visual: {
      name: "Timer node",
      at: [addNode("Timer"), addNode("Set Variable")],
      panel: "Node list",
      steps: [
        [
          "Keep the switch from the last lesson and add a Timer that closes the door after 3 seconds.",
          "Node ▸ Timer ▸ Add node",
        ],
        [
          "Add a box tile and Set Variable (held = 1) when the box touches the switch.",
          "Node ▸ Set Variable ▸ Add node",
        ],
        [
          "Use If (held = 1) so the Timer does not close the door.",
          "Node ▸ If ▸ Add node",
        ],
        ["Play and push the box onto the switch.", "Create toolbar ▸ Play"],
      ],
      check: "The door stays open only while the box is on the switch.",
      mistakes: [
        [
          "The door closes anyway.",
          "Check the If node reads the same variable name you set.",
        ],
      ],
    },
    unity: {
      name: "OnTriggerStay2D",
      at: [newScript, ["Inspector", "Rigidbody 2D", "Body Type"]],
      panel: "Script",
      docs: U + "ScriptReference/MonoBehaviour.OnTriggerStay2D.html",
      steps: [
        [
          "Give a box sprite a Box Collider 2D and a Dynamic Rigidbody 2D.",
          "Inspector ▸ Add Component ▸ Rigidbody 2D",
        ],
        [
          "Count objects on the switch in OnTriggerEnter2D and OnTriggerExit2D.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
          {
            code: [
              "csharp",
              "int weight;\nvoid OnTriggerEnter2D(Collider2D o) { weight++; door.SetActive(false); }\nvoid OnTriggerExit2D(Collider2D o) { if (--weight == 0) door.SetActive(true); }",
            ],
          },
        ],
        ["Play and push the box onto the switch.", "Toolbar ▸ Play"],
      ],
      check: "The door stays open while the box rests on the switch.",
      mistakes: [
        [
          "The door flickers.",
          "Count objects instead of using a true/false flag, so two objects don't cancel out.",
        ],
      ],
    },
    unreal: {
      name: "On Component End Overlap",
      at: [["Event Graph", "Box Collision", "On Component End Overlap"]],
      panel: "Event Graph",
      docs: UE("collision-in-unreal-engine---overview"),
      steps: [
        [
          "Make a pushable cube: tick Simulate Physics on its Static Mesh.",
          "Details panel ▸ Physics ▸ Simulate Physics",
        ],
        [
          "In BP_Switch, add 1 to an Overlaps integer on Begin Overlap and open the door.",
          "Event Graph",
        ],
        [
          "On End Overlap, subtract 1 and close the door when Overlaps is 0.",
          "Event Graph ▸ Box Collision ▸ On Component End Overlap",
        ],
        ["Play and push the cube onto the switch.", "Toolbar ▸ Play"],
      ],
      check: "The door stays open while the cube sits on the switch.",
      mistakes: [
        [
          "The cube doesn't trigger overlap.",
          "Tick Generate Overlap Events on the cube's mesh.",
        ],
      ],
    },
    godot: {
      name: "RigidBody2D",
      at: [["Scene dock", "+", "RigidBody2D"], godotScript],
      panel: "Scene dock",
      docs: G + "classes/class_rigidbody2d.html",
      steps: [
        [
          "Add a RigidBody2D box with a Sprite2D and CollisionShape2D.",
          "Scene dock ▸ + ▸ RigidBody2D",
        ],
        [
          "Connect body_exited on the switch as well as body_entered.",
          "Node dock ▸ Signals ▸ body_exited",
        ],
        [
          "Open the door while get_overlapping_bodies() is not empty.",
          "Scene dock ▸ Right-click node ▸ Attach Script",
          {
            code: [
              "gdscript",
              "func _update_door():\n\tdoor.visible = get_overlapping_bodies().is_empty()",
            ],
          },
        ],
        ["Run the scene.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The door stays open while the box is on the switch.",
      mistakes: [
        [
          "The player can't push the box.",
          "Lower the box's mass in the Inspector.",
        ],
      ],
    },
    q: [
      "choice",
      "What makes a combined puzzle feel fair?",
      [
        "Every rule it needs was taught earlier",
        "It adds a brand-new rule at the end",
        "It hides the solution behind luck",
      ],
      0,
      "Combining rules the player already knows keeps the puzzle fair.",
      1,
    ],
  },
  "puzzle-game-design-3": {
    task: "Add a hint that doesn't spoil",
    goal: "Show a gentle hint after the player has been stuck for a while, without giving away the answer.",
    why: "A late, small hint keeps stuck players going while letting fast players solve it alone.",
    result:
      "A hint that appears after 30 seconds and points at the important object.",
    visual: {
      name: "Every X Seconds node",
      at: [addNode("Every X Seconds"), addNode("Show Text")],
      panel: "Node list",
      steps: [
        ["Add Every X Seconds set to 30.", "Node ▸ Every X Seconds ▸ Add node"],
        [
          'Connect it to Show Text with a nudge such as "That switch looks heavy…".',
          "Node ▸ Show Text ▸ Add node",
        ],
        [
          "Use If so the hint only shows while the door is closed.",
          "Node ▸ If ▸ Add node",
        ],
        ["Play and wait without solving.", "Create toolbar ▸ Play"],
      ],
      check:
        "The hint appears after 30 seconds, and never after the puzzle is solved.",
      mistakes: [
        [
          "The hint gives the answer.",
          'Point at the object, not the action: name the switch, not "push the box on it".',
        ],
      ],
    },
    unity: {
      name: "Invoke",
      at: [newScript, ["Hierarchy", "Right-click", "UI", "Text - TextMeshPro"]],
      panel: "Script",
      docs: U + "ScriptReference/MonoBehaviour.Invoke.html",
      steps: [
        [
          "Add a hidden TextMeshPro label for the hint.",
          "Hierarchy ▸ Right-click ▸ UI ▸ Text - TextMeshPro",
        ],
        [
          'Call Invoke("ShowHint", 30) in Start, and CancelInvoke when solved.',
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
          {
            code: [
              "csharp",
              "void Start() => Invoke(nameof(ShowHint), 30f);\nvoid ShowHint() => hint.gameObject.SetActive(true);\npublic void Solved() => CancelInvoke(nameof(ShowHint));",
            ],
          },
        ],
        ["Play and wait.", "Toolbar ▸ Play"],
      ],
      check:
        "The hint label appears after 30 seconds unless you solved the room first.",
      mistakes: [
        [
          "The hint appears instantly.",
          "Untick the label's GameObject in the Inspector so it starts hidden.",
        ],
      ],
    },
    unreal: {
      name: "Set Timer by Event",
      at: [["Event Graph", "Right-click", "Set Timer by Event"]],
      panel: "Event Graph",
      docs: UE("gameplay-timers-in-unreal-engine"),
      steps: [
        [
          "Create a Widget Blueprint with a hint Text and add it to the viewport hidden.",
          "Content Browser ▸ Add ▸ User Interface ▸ Widget Blueprint",
        ],
        [
          "On Begin Play, call Set Timer by Event with Time 30 and make the hint visible in its event.",
          "Event Graph ▸ Right-click ▸ Set Timer by Event",
        ],
        [
          "When the door opens, call Clear and Invalidate Timer by Handle.",
          "Event Graph",
        ],
        ["Play and wait.", "Toolbar ▸ Play"],
      ],
      check: "The hint shows after 30 seconds unless the puzzle was solved.",
      mistakes: [
        [
          "The timer never clears.",
          "Promote the timer's return value to a variable and clear that handle.",
        ],
      ],
    },
    godot: {
      name: "Timer",
      at: [["Scene dock", "+", "Timer"]],
      panel: "Scene dock",
      docs: G + "classes/class_timer.html",
      steps: [
        [
          "Add a Timer with Wait Time 30, One Shot and Autostart ticked.",
          "Scene dock ▸ + ▸ Timer",
        ],
        [
          "Connect timeout to show a hidden Label.",
          "Node dock ▸ Signals ▸ timeout",
        ],
        [
          "Call $Timer.stop() when the puzzle is solved.",
          "Scene dock ▸ Right-click node ▸ Attach Script",
        ],
        ["Run the scene and wait.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The Label appears after 30 seconds unless the puzzle was solved.",
      mistakes: [
        ["The hint repeats.", "Tick One Shot so the Timer fires once."],
      ],
    },
    q: [
      "choice",
      "Which hint keeps the puzzle satisfying?",
      [
        '"That switch looks heavy…" after 30 seconds',
        '"Push the box onto the switch" at the start',
        "No hint, ever",
      ],
      0,
      "A late hint that points at an object nudges without solving.",
      2,
    ],
  },

  // ---------- Roguelike Dungeons ----------
  "roguelike-dungeons-1": {
    task: "Generate rooms from a seed",
    goal: "Place random rooms on a grid using a seed, so the same seed always builds the same dungeon.",
    why: "Seeds make random levels repeatable. You can share a good seed, and reproduce a bug a player found.",
    result:
      "A dungeon of 6 random rooms that is identical every time you use the same seed.",
    visual: {
      name: "Random node",
      at: [addNode("Random"), addNode("Spawn")],
      panel: "Node list",
      steps: [
        ["Add On Start.", "Node ▸ On Start ▸ Add node"],
        [
          "Connect Random (1 to 4) to choose a room position.",
          "Node ▸ Random ▸ Add node",
        ],
        [
          "Connect Spawn to place a room tile at that position, six times.",
          "Node ▸ Spawn ▸ Add node",
        ],
        ["Play twice and compare.", "Create toolbar ▸ Play"],
      ],
      check: "Rooms appear in different places each run.",
      mistakes: [
        [
          "Rooms overlap.",
          "Space positions by a full room width so two rooms never share a cell.",
        ],
      ],
      notes:
        "Our editor's Random has no seed, so runs differ. In the engines below, the seed makes them repeat.",
    },
    unity: {
      name: "Random.InitState",
      at: [newScript],
      panel: "Script",
      docs: U + "ScriptReference/Random.InitState.html",
      steps: [
        [
          "Create a DungeonGenerator script with a public int seed.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
        ],
        [
          "Call Random.InitState(seed), then pick 6 grid cells.",
          "Script",
          {
            code: [
              "csharp",
              "Random.InitState(seed);\nvar cells = new HashSet<Vector2Int>();\nwhile (cells.Count < 6)\n  cells.Add(new Vector2Int(Random.Range(0, 5), Random.Range(0, 5)));\nforeach (var c in cells) Instantiate(roomPrefab, (Vector2)c * 12, Quaternion.identity);",
            ],
          },
        ],
        [
          "Assign a room Prefab and press Play twice with the same seed.",
          "Inspector ▸ DungeonGenerator ▸ Room Prefab",
        ],
      ],
      check: "The same seed gives the same layout; a new seed gives a new one.",
      mistakes: [
        [
          "Layouts differ with the same seed.",
          "Call InitState before any other Random call in the generator.",
        ],
      ],
    },
    unreal: {
      name: "Random Stream",
      at: [["My Blueprint", "Variables", "+", "Random Stream"]],
      panel: "My Blueprint panel",
      docs: UE("random-streams-in-unreal-engine"),
      steps: [
        [
          "Create BP_Dungeon and add a Random Stream variable.",
          "My Blueprint ▸ Variables ▸ + ▸ Random Stream",
        ],
        [
          "On Begin Play, call Set Random Stream Seed with your seed.",
          "Event Graph",
        ],
        [
          "In a loop, use Random Integer in Range from Stream to pick cells and Spawn Actor from Class for each room.",
          "Event Graph ▸ For Loop",
        ],
        ["Play twice with the same seed.", "Toolbar ▸ Play"],
      ],
      check: "The same seed spawns the same rooms.",
      mistakes: [
        [
          "Different results each time.",
          "Use the From Stream versions of the random nodes, not the plain ones.",
        ],
      ],
    },
    godot: {
      name: "RandomNumberGenerator",
      at: [godotScript],
      panel: "Script editor",
      docs: G + "classes/class_randomnumbergenerator.html",
      steps: [
        [
          "Attach a script to a Node2D called Dungeon.",
          "Scene dock ▸ Right-click node ▸ Attach Script",
        ],
        [
          "Create a RandomNumberGenerator, set its seed, and pick 6 cells.",
          "Script editor",
          {
            code: [
              "gdscript",
              "@export var seed := 42\nfunc _ready():\n\tvar rng := RandomNumberGenerator.new()\n\trng.seed = seed\n\tfor i in 6:\n\t\tvar room = room_scene.instantiate()\n\t\troom.position = Vector2(rng.randi_range(0, 4), rng.randi_range(0, 4)) * 192\n\t\tadd_child(room)",
            ],
          },
        ],
        ["Run twice with the same seed.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The same seed builds the same dungeon.",
      mistakes: [
        [
          "Rooms stack on one cell.",
          "Keep a Dictionary of used cells and skip ones already taken.",
        ],
      ],
    },
    q: [
      "choice",
      "Why use a seed for a random dungeon?",
      [
        "The same seed rebuilds the same dungeon",
        "It makes the dungeon bigger",
        "It removes randomness completely",
      ],
      0,
      "A seed makes random results repeatable, which helps sharing and bug fixing.",
      0,
    ],
  },
  "roguelike-dungeons-2": {
    task: "Connect rooms with corridors",
    goal: "Join every room to the next with an L-shaped corridor so the whole dungeon can be walked.",
    why: "Random rooms are useless if some can't be reached. Connecting each room to the previous one guarantees a path.",
    result: "A dungeon where you can walk from the first room to the last.",
    visual: {
      name: "Tile asset",
      at: [["Create", "Your project", "Assets", "Tile"]],
      panel: "Assets panel",
      steps: [
        ["Place your rooms as groups of tiles.", "Create ▸ Assets"],
        [
          "Draw a horizontal row of tiles from one room, then a vertical row to the next.",
          "Create ▸ Assets ▸ Tile",
        ],
        ["Play and walk the whole route.", "Create toolbar ▸ Play"],
      ],
      check: "The player can walk from the first room to the last.",
      mistakes: [
        [
          "The player falls through a gap.",
          "Overlap the corridor by one tile where it meets each room.",
        ],
      ],
    },
    unity: {
      name: "Tilemap.SetTile",
      at: [["GameObject", "2D Object", "Tilemap", "Rectangular"], newScript],
      panel: "Hierarchy",
      docs: U + "ScriptReference/Tilemaps.Tilemap.SetTile.html",
      steps: [
        [
          "Add a Rectangular Tilemap for floors.",
          "GameObject ▸ 2D Object ▸ Tilemap ▸ Rectangular",
        ],
        ["Sort the room centres in the order they were made.", "Script"],
        [
          "For each pair, set floor tiles along x, then along y.",
          "Script",
          {
            code: [
              "csharp",
              "for (int x = Mathf.Min(a.x, b.x); x <= Mathf.Max(a.x, b.x); x++) floor.SetTile(new Vector3Int(x, a.y), floorTile);\nfor (int y = Mathf.Min(a.y, b.y); y <= Mathf.Max(a.y, b.y); y++) floor.SetTile(new Vector3Int(b.x, y), floorTile);",
            ],
          },
        ],
        ["Play and walk the dungeon.", "Toolbar ▸ Play"],
      ],
      check: "Every room is reachable on foot.",
      mistakes: [
        [
          "Corridors are invisible.",
          "Assign a Tile asset to floorTile and a Tilemap Renderer to the Tilemap.",
        ],
      ],
    },
    unreal: {
      name: "Instanced Static Mesh",
      at: [["Components", "Add", "Instanced Static Mesh"]],
      panel: "Components panel",
      docs: UE("instanced-static-mesh-component-in-unreal-engine"),
      steps: [
        [
          "Add an Instanced Static Mesh component to BP_Dungeon with a floor tile mesh.",
          "Components ▸ Add ▸ Instanced Static Mesh",
        ],
        [
          "For each pair of room centres, Add Instance along X, then along Y.",
          "Event Graph ▸ For Loop",
        ],
        ["Play and walk the dungeon.", "Toolbar ▸ Play"],
      ],
      check: "Floor tiles join every room.",
      mistakes: [
        [
          "Tiles overlap and flicker.",
          "Use whole grid steps (for example 400 units) so tiles meet edge to edge.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "TileMapLayer",
      at: [["Scene dock", "+", "TileMapLayer"]],
      panel: "Scene dock",
      docs: G + "classes/class_tilemaplayer.html",
      steps: [
        [
          "Add a TileMapLayer with a TileSet that has a floor tile.",
          "Scene dock ▸ + ▸ TileMapLayer",
        ],
        [
          "For each pair of room centres, call set_cell along x, then y.",
          "Script editor",
          {
            code: [
              "gdscript",
              "for x in range(min(a.x, b.x), max(a.x, b.x) + 1):\n\tset_cell(Vector2i(x, a.y), 0, Vector2i(0, 0))\nfor y in range(min(a.y, b.y), max(a.y, b.y) + 1):\n\tset_cell(Vector2i(b.x, y), 0, Vector2i(0, 0))",
            ],
          },
        ],
        ["Run and walk the dungeon.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "You can reach every room.",
      mistakes: [
        [
          "No tiles appear.",
          "Check the source id (0) and atlas coordinates match your TileSet.",
        ],
      ],
    },
    q: [
      "choice",
      "What simple rule guarantees every room is reachable?",
      [
        "Connect each room to the one made before it",
        "Connect only the first and last rooms",
        "Add more rooms",
      ],
      0,
      "Linking each new room to the previous one forms a chain through the whole dungeon.",
      1,
    ],
  },
  "roguelike-dungeons-3": {
    task: "Keep every run fair",
    goal: "Scale enemy count with depth and always place a health pickup before the exit.",
    why: "Randomness feels unfair when a run is impossible. Rules on top of the random rolls keep every run beatable.",
    result:
      "Deeper floors have more enemies, and each floor has at least one health pickup.",
    visual: {
      name: "Health Bar node",
      at: [addNode("Health Bar"), addNode("Get Variable")],
      panel: "Node list",
      steps: [
        [
          "Store the floor number with Set Variable (floor).",
          "Node ▸ Set Variable ▸ Add node",
        ],
        [
          "Spawn enemies with Random, using Get Variable (floor) + 1 as the maximum.",
          "Node ▸ Get Variable ▸ Add node",
        ],
        [
          "Always Spawn one gem before the exit that refills the Health Bar.",
          "Node ▸ Health Bar ▸ Add node",
        ],
        ["Play several floors.", "Create toolbar ▸ Play"],
      ],
      check: "Enemies increase with depth and a refill is always available.",
      mistakes: [
        [
          "The first floor is already too hard.",
          "Start the enemy count at 1 and add one per floor.",
        ],
      ],
    },
    unity: {
      name: "AnimationCurve",
      at: [["Inspector", "Dungeon Generator", "Enemies By Depth"], newScript],
      panel: "Inspector",
      docs: U + "ScriptReference/AnimationCurve.html",
      steps: [
        [
          "Add a public AnimationCurve enemiesByDepth to the generator.",
          "Script",
        ],
        [
          "Shape the curve: 1 enemy at depth 0 rising to 8 at depth 10.",
          "Inspector ▸ Dungeon Generator ▸ Enemies By Depth",
        ],
        [
          "Spawn Mathf.RoundToInt(enemiesByDepth.Evaluate(depth)) enemies, and always one health pickup in the room before the exit.",
          "Script",
        ],
        ["Play floors 1, 5 and 10.", "Toolbar ▸ Play"],
      ],
      check:
        "Enemy count follows the curve and every floor has a health pickup.",
      mistakes: [
        [
          "The curve returns 0.",
          "Add keys at both ends of the curve in the curve editor.",
        ],
      ],
    },
    unreal: {
      name: "Curve Float",
      at: [["Content Browser", "Add", "Miscellaneous", "Curve"]],
      panel: "Content Browser",
      docs: UE("curve-assets-in-unreal-engine"),
      steps: [
        [
          "Create a Curve Float asset for enemies by depth.",
          "Content Browser ▸ Add ▸ Miscellaneous ▸ Curve",
        ],
        ["Add keys (0, 1) and (10, 8).", "Curve editor"],
        [
          "In BP_Dungeon, Get Float Value at the current depth and spawn that many enemies, plus one health pickup before the exit.",
          "Event Graph",
        ],
        ["Play a few depths.", "Toolbar ▸ Play"],
      ],
      check: "Deeper floors spawn more enemies and always one pickup.",
      mistakes: [
        [
          "Fractional enemy counts.",
          "Round the float to an integer before the loop.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Curve",
      at: [["Inspector", "Enemies By Depth", "New Curve"]],
      panel: "Inspector",
      docs: G + "classes/class_curve.html",
      steps: [
        [
          "Add @export var enemies_by_depth: Curve to the dungeon script.",
          "Script editor",
        ],
        [
          "Create a New Curve and add points from low to high.",
          "Inspector ▸ Enemies By Depth ▸ New Curve",
        ],
        [
          "Spawn roundi(enemies_by_depth.sample(depth / 10.0) * 8) enemies and one health pickup per floor.",
          "Script editor",
        ],
        ["Run a few floors.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Enemy count grows with depth and every floor has a pickup.",
      mistakes: [
        [
          "sample() always returns 0.",
          "Curves sample from 0 to 1, so divide depth by the maximum depth.",
        ],
      ],
    },
    q: [
      "choice",
      "How do you keep random runs fair?",
      [
        "Add rules, like a guaranteed health pickup, on top of the random rolls",
        "Make everything random",
        "Remove randomness entirely",
      ],
      0,
      "Guaranteed rules stop the dice from making a run impossible.",
      2,
    ],
  },

  // ---------- Boss Battle Design ----------
  "boss-battle-design-1": {
    task: "Telegraph a boss attack",
    goal: "Warn the player half a second before a boss attack with a flash and a sound.",
    why: "A clear warning, or tell, makes a hard attack fair. Players lose because they missed the tell, not because the game hid it.",
    result:
      "A boss that flashes and plays a sound, then attacks 0.5 seconds later.",
    visual: {
      name: "Timer node",
      at: [addNode("Timer"), addNode("Play Sound")],
      panel: "Node list",
      steps: [
        [
          "Add Every X Seconds (3) for the boss attack loop.",
          "Node ▸ Every X Seconds ▸ Add node",
        ],
        [
          'First connect Play Sound and Show Text ("!") above the boss.',
          "Node ▸ Play Sound ▸ Add node",
        ],
        [
          "Then a Timer (0.5) before Spawn creates the attack.",
          "Node ▸ Timer ▸ Add node",
        ],
        ["Play and dodge.", "Create toolbar ▸ Play"],
      ],
      check: "You always see and hear the warning before the attack lands.",
      mistakes: [
        [
          "The attack lands with the warning.",
          "Wire Spawn after the Timer, not in parallel with the sound.",
        ],
      ],
    },
    unity: {
      name: "Coroutine",
      at: [newScript, ["Window", "Animation", "Animator"]],
      panel: "Script",
      docs: U + "Manual/Coroutines.html",
      steps: [
        [
          "Create a Boss script with an attack coroutine.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
          {
            code: [
              "csharp",
              "IEnumerator Attack() {\n  sprite.color = Color.red; warnSound.Play();\n  yield return new WaitForSeconds(0.5f);\n  sprite.color = Color.white; Instantiate(shockwave, transform.position, Quaternion.identity);\n}",
            ],
          },
        ],
        ["Start it every 3 seconds with StartCoroutine.", "Script"],
        ["Play and watch for the red flash.", "Toolbar ▸ Play"],
      ],
      check: "The boss flashes red and plays a sound 0.5 s before each attack.",
      mistakes: [
        [
          "The warning is too short to react to.",
          "Use at least 0.4 s; increase it for attacks that do more damage.",
        ],
      ],
    },
    unreal: {
      name: "Delay",
      at: [["Event Graph", "Right-click", "Delay"]],
      panel: "Event Graph",
      docs: UE("flow-control-in-unreal-engine"),
      steps: [
        [
          "In BP_Boss, make an Attack custom event.",
          "Event Graph ▸ Right-click ▸ Add Custom Event",
        ],
        [
          "Spawn a warning Niagara effect and Play Sound at Location.",
          "Event Graph",
        ],
        [
          "Add Delay 0.5, then spawn the attack.",
          "Event Graph ▸ Right-click ▸ Delay",
        ],
        ["Play and watch the warning.", "Toolbar ▸ Play"],
      ],
      check: "Every attack is preceded by a visible and audible tell.",
      mistakes: [
        [
          "Attacks overlap.",
          "Call Attack from a looping timer longer than the attack itself.",
        ],
      ],
    },
    godot: {
      name: "AnimationPlayer",
      at: [["Scene dock", "+", "AnimationPlayer"]],
      panel: "Scene dock",
      docs: G + "classes/class_animationplayer.html",
      steps: [
        [
          "Add an AnimationPlayer to the boss.",
          "Scene dock ▸ + ▸ AnimationPlayer",
        ],
        [
          "Make an attack animation: key modulate red at 0 s and white at 0.5 s.",
          "Bottom panel ▸ Animation",
        ],
        [
          "Add a Call Method track at 0.5 s that spawns the attack.",
          "Bottom panel ▸ Animation ▸ Add Track ▸ Call Method Track",
        ],
        ["Run and dodge.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The boss flashes, then attacks half a second later.",
      mistakes: [
        [
          "Call Method doesn't run.",
          "Pick the boss node as the track target and type the method name exactly.",
        ],
      ],
    },
    q: [
      "choice",
      "What is a telegraph in a boss fight?",
      [
        "A warning just before an attack",
        "The boss's health bar",
        "A cutscene before the fight",
      ],
      0,
      "A telegraph (tell) warns the player so they can react.",
      0,
    ],
  },
  "boss-battle-design-2": {
    task: "Add phases at health thresholds",
    goal: "Change the boss's attack pattern when its health falls below 50%.",
    why: "Phases keep a long fight interesting and show the player they are making progress.",
    result:
      "A boss with a Health Bar that switches to a faster pattern at half health.",
    visual: {
      name: "Health Bar node",
      at: [addNode("Health Bar"), addNode("Compare")],
      panel: "Node list",
      steps: [
        [
          "Add a Health Bar for the boss set to 100.",
          "Node ▸ Health Bar ▸ Add node",
        ],
        ["Use Compare (health < 50) into If.", "Node ▸ Compare ▸ Add node"],
        [
          "When true, Set Variable (phase = 2) and make Every X Seconds faster.",
          "Node ▸ Set Variable ▸ Add node",
        ],
        ["Play and damage the boss.", "Create toolbar ▸ Play"],
      ],
      check: "The attack pattern speeds up once the bar is below half.",
      mistakes: [
        [
          "Phase 2 starts again and again.",
          "Check phase = 1 in the If so the change happens once.",
        ],
      ],
    },
    unity: {
      name: "Animator parameter",
      at: [
        ["Window", "Animation", "Animator"],
        ["Animator", "Parameters", "+", "Int"],
      ],
      panel: "Animator window",
      docs: U + "Manual/AnimationParameters.html",
      steps: [
        [
          "Open the boss's Animator Controller.",
          "Window ▸ Animation ▸ Animator",
        ],
        [
          "Add an Int parameter Phase and a transition to the Phase 2 state when Phase equals 2.",
          "Animator ▸ Parameters ▸ + ▸ Int",
        ],
        [
          "In TakeDamage, set Phase to 2 when health drops below half.",
          "Script",
          {
            code: [
              "csharp",
              'if (phase == 1 && health < maxHealth / 2) { phase = 2; animator.SetInteger("Phase", 2); }',
            ],
          },
        ],
        ["Play and damage the boss.", "Toolbar ▸ Play"],
      ],
      check:
        "The boss switches to its phase 2 animation and pattern at half health.",
      mistakes: [
        [
          "The transition waits for the animation to end.",
          "Untick Has Exit Time on the transition.",
        ],
      ],
    },
    unreal: {
      name: "Enumeration",
      at: [["Content Browser", "Add", "Blueprint", "Enumeration"]],
      panel: "Content Browser",
      docs: UE("blueprint-enumerations"),
      steps: [
        [
          "Create an E_BossPhase enumeration with Phase1 and Phase2.",
          "Content Browser ▸ Add ▸ Blueprint ▸ Enumeration",
        ],
        [
          "In BP_Boss, add a Phase variable and switch on it before each attack.",
          "Event Graph ▸ Switch on E_BossPhase",
        ],
        [
          "After damage, set Phase to Phase2 when Health is below half.",
          "Event Graph ▸ Event AnyDamage",
        ],
        ["Play and damage the boss.", "Toolbar ▸ Play"],
      ],
      check: "The boss uses its phase 2 attacks once below half health.",
      mistakes: [
        [
          "Damage never arrives.",
          "Call Apply Damage on the boss from the player's attack.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "enum and match",
      at: [godotScript],
      panel: "Script editor",
      docs: G + "tutorials/scripting/gdscript/gdscript_basics.html#match",
      steps: [
        [
          "Declare enum Phase { ONE, TWO } in the boss script.",
          "Scene dock ▸ Right-click node ▸ Attach Script",
        ],
        [
          "In take_damage(), switch to Phase.TWO below half health.",
          "Script editor",
          {
            code: [
              "gdscript",
              "func take_damage(amount):\n\thealth -= amount\n\tif phase == Phase.ONE and health < max_health / 2:\n\t\tphase = Phase.TWO\n\t\t$AttackTimer.wait_time = 1.5",
            ],
          },
        ],
        ["Use match phase to choose the attack.", "Script editor"],
        ["Run and damage the boss.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Attacks speed up and change at half health.",
      mistakes: [
        [
          "Integer division hides the threshold.",
          "Use max_health / 2.0 if health is a float.",
        ],
      ],
    },
    q: [
      "choice",
      "Why give a boss phases?",
      [
        "To keep the fight fresh and show progress",
        "To make the boss invincible",
        "To skip the fight",
      ],
      0,
      "New patterns at thresholds keep players engaged and signal progress.",
      1,
    ],
  },
  "boss-battle-design-3": {
    task: "Create an opening to strike back",
    goal: "After each big attack, leave the boss open for 1.5 seconds so the player can deal extra damage.",
    why: "Openings reward players who learn the pattern. Without them a boss fight is only dodging.",
    result:
      "A boss that is stunned after its big attack and takes double damage while stunned.",
    visual: {
      name: "Set Variable node",
      at: [addNode("Set Variable"), addNode("Timer")],
      panel: "Node list",
      steps: [
        [
          "After the big attack, Set Variable (stunned = 1).",
          "Node ▸ Set Variable ▸ Add node",
        ],
        [
          "Add a Timer (1.5) that sets stunned back to 0.",
          "Node ▸ Timer ▸ Add node",
        ],
        [
          "On Collision with the player's attack, If stunned = 1, damage the Health Bar twice.",
          "Node ▸ If ▸ Add node",
        ],
        ["Play and strike during the stun.", "Create toolbar ▸ Play"],
      ],
      check: "Hits during the stun take twice as much health.",
      mistakes: [
        [
          "The stun never ends.",
          "Connect the Timer's output to Set Variable (stunned = 0).",
        ],
      ],
    },
    unity: {
      name: "WaitForSeconds",
      at: [newScript],
      panel: "Script",
      docs: U + "ScriptReference/WaitForSeconds.html",
      steps: [
        [
          "At the end of the attack coroutine, set stunned = true and change the sprite colour.",
          "Script",
        ],
        [
          "Wait 1.5 seconds, then set stunned = false.",
          "Script",
          {
            code: [
              "csharp",
              "stunned = true;\nyield return new WaitForSeconds(1.5f);\nstunned = false;",
            ],
          },
        ],
        ["In TakeDamage, double the amount while stunned.", "Script"],
        ["Play and hit the boss during the stun.", "Toolbar ▸ Play"],
      ],
      check: "The boss takes double damage only while stunned.",
      mistakes: [
        [
          "Players can't tell it's stunned.",
          "Change colour or play a dizzy animation during the opening.",
        ],
      ],
    },
    unreal: {
      name: "Retriggerable Delay",
      at: [["Event Graph", "Right-click", "Retriggerable Delay"]],
      panel: "Event Graph",
      docs: UE("flow-control-in-unreal-engine"),
      steps: [
        ["After the big attack, set a Stunned boolean to true.", "Event Graph"],
        [
          "Add Retriggerable Delay 1.5, then set Stunned to false.",
          "Event Graph ▸ Right-click ▸ Retriggerable Delay",
        ],
        [
          "In Event AnyDamage, multiply Damage by 2 when Stunned.",
          "Event Graph ▸ Event AnyDamage",
        ],
        ["Play and attack during the stun.", "Toolbar ▸ Play"],
      ],
      check: "Damage doubles during the 1.5-second opening.",
      mistakes: [
        [
          "The stun is invisible.",
          "Play a stun montage or Niagara effect at the same time.",
        ],
      ],
    },
    godot: {
      name: "create_timer",
      at: [godotScript],
      panel: "Script editor",
      docs:
        G + "classes/class_scenetree.html#class-scenetree-method-create-timer",
      steps: [
        ["After the big attack, set stunned = true.", "Script editor"],
        [
          "Wait 1.5 seconds with a one-off timer, then clear it.",
          "Script editor",
          {
            code: [
              "gdscript",
              "stunned = true\nawait get_tree().create_timer(1.5).timeout\nstunned = false",
            ],
          },
        ],
        ["Double damage in take_damage() while stunned.", "Script editor"],
        ["Run and attack during the stun.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Hits during the stun do double damage.",
      mistakes: [
        [
          "The boss keeps attacking while stunned.",
          "Stop the attack timer while stunned and restart it afterwards.",
        ],
      ],
    },
    q: [
      "choice",
      "What does an opening after a big attack reward?",
      ["Learning the boss's pattern", "Button mashing", "Running away"],
      0,
      "Openings reward players who read the pattern and wait for the right moment.",
      2,
    ],
  },

  // ---------- Inventory & Crafting ----------
  "inventory-crafting-1": {
    task: "Describe items as data",
    goal: "Store each item's name, icon and stack size in a data asset instead of in code.",
    why: "Data assets let designers add items without touching scripts, and every system reads the same values.",
    result:
      "Three item assets (Wood, Stone, Torch) with names, icons and stack sizes.",
    visual: {
      name: "Set Variable node",
      at: [addNode("Set Variable")],
      panel: "Node list",
      steps: [
        ["Add On Start.", "Node ▸ On Start ▸ Add node"],
        [
          "Add one Set Variable per item for its stack size (wood_max = 20).",
          "Node ▸ Set Variable ▸ Add node",
        ],
        [
          "Show the values with Show Text to check them.",
          "Node ▸ Show Text ▸ Add node",
        ],
      ],
      check: "Each item's limit is stored once and shown correctly.",
      mistakes: [
        [
          "Values differ in two places.",
          "Set each value once and read it with Get Variable everywhere else.",
        ],
      ],
      notes:
        "Our editor has no data assets; variables set at the start are the closest match.",
    },
    unity: {
      name: "ScriptableObject",
      at: [newScript, ["Project", "Right-click", "Create", "Items", "Item"]],
      panel: "Project window",
      docs: U + "Manual/class-ScriptableObject.html",
      steps: [
        [
          "Create an Item script that extends ScriptableObject.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
          {
            code: [
              "csharp",
              '[CreateAssetMenu(menuName = "Items/Item")]\npublic class Item : ScriptableObject {\n  public string displayName;\n  public Sprite icon;\n  public int maxStack = 20;\n}',
            ],
          },
        ],
        [
          "Create Wood, Stone and Torch assets from the new menu.",
          "Project ▸ Right-click ▸ Create ▸ Items ▸ Item",
        ],
        ["Fill in each name, icon and max stack.", "Inspector"],
      ],
      check: "Three Item assets show their values in the Inspector.",
      mistakes: [
        [
          "The Items menu is missing.",
          "Fix compile errors first and keep the CreateAssetMenu attribute.",
        ],
      ],
    },
    unreal: {
      name: "Data Asset",
      at: [
        ["Content Browser", "Add", "Blueprint Class", "Primary Data Asset"],
        ["Content Browser", "Add", "Miscellaneous", "Data Asset"],
      ],
      panel: "Content Browser",
      docs: UE("data-assets-in-unreal-engine"),
      steps: [
        [
          "Create a PDA_Item Blueprint from Primary Data Asset with Name, Icon and MaxStack variables.",
          "Content Browser ▸ Add ▸ Blueprint Class ▸ Primary Data Asset",
        ],
        [
          "Create Data Assets for Wood, Stone and Torch using PDA_Item.",
          "Content Browser ▸ Add ▸ Miscellaneous ▸ Data Asset",
        ],
        ["Fill in each asset's values.", "Details panel"],
      ],
      check: "Three item Data Assets hold names, icons and stack sizes.",
      mistakes: [
        [
          "Variables don't show in the asset.",
          "Tick Instance Editable on each variable in PDA_Item.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Resource",
      at: [["FileSystem", "Right-click", "New", "Resource…"]],
      panel: "FileSystem dock",
      docs: G + "tutorials/scripting/resources.html",
      steps: [
        [
          "Write an Item class that extends Resource.",
          "Script editor",
          {
            code: [
              "gdscript",
              'class_name Item extends Resource\n@export var display_name := ""\n@export var icon: Texture2D\n@export var max_stack := 20',
            ],
          },
        ],
        [
          "Create wood.tres, stone.tres and torch.tres as Item resources.",
          "FileSystem ▸ Right-click ▸ New ▸ Resource…",
        ],
        ["Fill in each value.", "Inspector"],
      ],
      check: "Three .tres files show item values in the Inspector.",
      mistakes: [
        [
          "Item isn't listed.",
          "Save the script with class_name, then reopen the New Resource dialog.",
        ],
      ],
    },
    q: [
      "choice",
      "Why keep item stats in data assets?",
      [
        "Designers can add items without changing code",
        "It makes the game run without scripts",
        "It hides items from the player",
      ],
      0,
      "Data assets separate content from code, so new items need no programming.",
      0,
    ],
  },
  "inventory-crafting-2": {
    task: "Stack items in slots",
    goal: "Add picked-up items to slots, filling existing stacks before using an empty slot.",
    why: "Stacking keeps inventories tidy. Filling partial stacks first is what players expect from crafting games.",
    result: "An inventory of 8 slots that stacks up to each item's limit.",
    visual: {
      name: "Add Score node",
      at: [addNode("Add Score"), addNode("Score Label")],
      panel: "Node list",
      steps: [
        [
          "On Collision with a wood pickup, Add Score to a wood counter.",
          "Node ▸ Add Score ▸ Add node",
        ],
        [
          "Use Compare so the counter never goes above wood_max.",
          "Node ▸ Compare ▸ Add node",
        ],
        ["Show the count with a Score Label.", "Node ▸ Score Label ▸ Add node"],
        ["Play and collect wood.", "Create toolbar ▸ Play"],
      ],
      check: "The counter stops at the stack limit.",
      mistakes: [
        [
          "The count goes past the limit.",
          "Check the limit before adding, not after.",
        ],
      ],
    },
    unity: {
      name: "List<Slot>",
      at: [newScript],
      panel: "Script",
      docs: U + "ScriptReference/MonoBehaviour.html",
      steps: [
        [
          "Create an Inventory script with 8 slots of item and count.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
        ],
        [
          "In Add, fill matching stacks first, then empty slots.",
          "Script",
          {
            code: [
              "csharp",
              "public int Add(Item item, int amount) {\n  foreach (var s in slots) if (s.item == item && s.count < item.maxStack) { int n = Mathf.Min(amount, item.maxStack - s.count); s.count += n; amount -= n; }\n  foreach (var s in slots) if (amount > 0 && s.item == null) { s.item = item; s.count = Mathf.Min(amount, item.maxStack); amount -= s.count; }\n  return amount; // left over\n}",
            ],
          },
        ],
        ["Call Add from the pickup's OnTriggerEnter2D.", "Script"],
        ["Play and collect more than one stack.", "Toolbar ▸ Play"],
      ],
      check: "Items fill existing stacks before new slots.",
      mistakes: [
        [
          "Items vanish when full.",
          "Use the leftover return value: leave the pickup in the world if anything is left.",
        ],
      ],
    },
    unreal: {
      name: "Structure",
      at: [["Content Browser", "Add", "Blueprint", "Structure"]],
      panel: "Content Browser",
      docs: UE("blueprint-structs-in-unreal-engine"),
      steps: [
        [
          "Create an S_Slot structure with Item and Count.",
          "Content Browser ▸ Add ▸ Blueprint ▸ Structure",
        ],
        [
          "Add an array of 8 S_Slot to an Inventory Actor Component.",
          "Content Browser ▸ Add ▸ Blueprint Class ▸ Actor Component",
        ],
        [
          "Write an Add function that loops over slots, fills matching stacks, then empty ones.",
          "My Blueprint ▸ Functions ▸ +",
        ],
        ["Play and pick up items.", "Toolbar ▸ Play"],
      ],
      check: "Picked-up items stack correctly across slots.",
      mistakes: [
        [
          "Changes don't stick.",
          "Use Set Array Elem to write the changed slot back into the array.",
        ],
      ],
    },
    godot: {
      name: "Array of Dictionaries",
      at: [godotScript],
      panel: "Script editor",
      docs: G + "classes/class_array.html",
      steps: [
        [
          "Create an Inventory node with 8 slots: [{item = null, count = 0}, …].",
          "Scene dock ▸ Right-click node ▸ Attach Script",
        ],
        [
          "Fill matching stacks first, then empty slots.",
          "Script editor",
          {
            code: [
              "gdscript",
              "func add(item: Item, amount: int) -> int:\n\tfor s in slots:\n\t\tif s.item == item and s.count < item.max_stack:\n\t\t\tvar n = min(amount, item.max_stack - s.count)\n\t\t\ts.count += n; amount -= n\n\tfor s in slots:\n\t\tif amount > 0 and s.item == null:\n\t\t\ts.item = item; s.count = min(amount, item.max_stack); amount -= s.count\n\treturn amount",
            ],
          },
        ],
        ["Run and pick up items.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Stacks fill before new slots are used.",
      mistakes: [
        [
          "Every pickup uses a new slot.",
          "Compare the Item resource itself, not a copy loaded with load() each time.",
        ],
      ],
    },
    q: [
      "choice",
      "Where should a new item go first?",
      [
        "Into a matching stack that isn't full",
        "Into the first empty slot",
        "Into the last slot",
      ],
      0,
      "Filling partial stacks first keeps the inventory tidy.",
      1,
    ],
  },
  "inventory-crafting-3": {
    task: "Craft from a recipe",
    goal: "Turn 2 Wood and 1 Stone into a Torch, only when the inventory has enough of both.",
    why: "Recipes give collected items a purpose. Checking every ingredient first prevents losing items on a failed craft.",
    result:
      "A Craft button that makes a Torch and removes exactly 2 Wood and 1 Stone.",
    visual: {
      name: "Button node",
      at: [addNode("Button"), addNode("And / Or")],
      panel: "Node list",
      steps: [
        ["Add a Button labelled Craft Torch.", "Node ▸ Button ▸ Add node"],
        [
          "Use Compare (wood ≥ 2) And Compare (stone ≥ 1).",
          "Node ▸ And / Or ▸ Add node",
        ],
        [
          "If true, subtract the ingredients and add 1 to torches.",
          "Node ▸ Set Variable ▸ Add node",
        ],
        ["Play, collect, then craft.", "Create toolbar ▸ Play"],
      ],
      check:
        "Crafting works only with enough ingredients, and uses exactly those.",
      mistakes: [
        [
          "Ingredients are lost when crafting fails.",
          "Check both amounts before subtracting anything.",
        ],
      ],
    },
    unity: {
      name: "Recipe asset",
      at: [newScript, ["Project", "Right-click", "Create", "Items", "Recipe"]],
      panel: "Project window",
      docs: U + "Manual/class-ScriptableObject.html",
      steps: [
        [
          "Create a Recipe ScriptableObject with ingredients and a result.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
        ],
        [
          "Make a Torch recipe: 2 Wood + 1 Stone.",
          "Project ▸ Right-click ▸ Create ▸ Items ▸ Recipe",
        ],
        [
          "In Craft, check Count for each ingredient, then Remove and Add.",
          "Script",
          {
            code: [
              "csharp",
              "public bool Craft(Recipe r) {\n  foreach (var i in r.ingredients) if (Count(i.item) < i.amount) return false;\n  foreach (var i in r.ingredients) Remove(i.item, i.amount);\n  Add(r.result, 1); return true;\n}",
            ],
          },
        ],
        ["Play and press Craft.", "Toolbar ▸ Play"],
      ],
      check: "A Torch appears and exactly 2 Wood and 1 Stone are removed.",
      mistakes: [
        [
          "Crafting with a full inventory loses the torch.",
          "Check Add's leftover before removing ingredients.",
        ],
      ],
    },
    unreal: {
      name: "Data Table",
      at: [["Content Browser", "Add", "Miscellaneous", "Data Table"]],
      panel: "Content Browser",
      docs: UE("data-driven-gameplay-elements-in-unreal-engine"),
      steps: [
        [
          "Create an S_Recipe structure and a Data Table of recipes.",
          "Content Browser ▸ Add ▸ Miscellaneous ▸ Data Table",
        ],
        ["Add a Torch row: 2 Wood, 1 Stone.", "Data Table editor ▸ Add"],
        [
          "In a Craft function, Get Data Table Row, check every ingredient count, then remove and add.",
          "My Blueprint ▸ Functions ▸ +",
        ],
        ["Play and craft.", "Toolbar ▸ Play"],
      ],
      check: "Crafting succeeds only with enough ingredients.",
      mistakes: [
        ["Row not found.", "Use the exact Row Name, for example Torch."],
      ],
    },
    godot: {
      name: "Recipe resource",
      at: [["FileSystem", "Right-click", "New", "Resource…"]],
      panel: "FileSystem dock",
      docs: G + "tutorials/scripting/resources.html",
      steps: [
        [
          "Write a Recipe resource with ingredients (Dictionary) and result.",
          "Script editor",
        ],
        [
          "Create torch_recipe.tres: {wood: 2, stone: 1} → torch.",
          "FileSystem ▸ Right-click ▸ New ▸ Resource…",
        ],
        [
          "In craft(), check every count first, then remove and add.",
          "Script editor",
        ],
        ["Run and craft.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The torch is made and the ingredients are used once.",
      mistakes: [
        [
          "Recipe keys don't match items.",
          "Use the Item resources as keys, not strings.",
        ],
      ],
    },
    q: [
      "choice",
      "What should a craft check before removing ingredients?",
      [
        "That every ingredient is available in the right amount",
        "That the player has the result already",
        "Nothing; remove first, check later",
      ],
      0,
      "Checking first means a failed craft never loses items.",
      2,
    ],
  },

  // ---------- Tilemaps & World Building ----------
  "tilemaps-world-building-1": {
    task: "Paint a level with tiles",
    goal: "Paint ground, platforms and walls with a tile palette instead of placing single sprites.",
    why: "Tilemaps are fast to paint, cheap to render and easy to change, which is why most 2D levels use them.",
    result:
      "A short level painted with ground and platform tiles that the player can stand on.",
    visual: {
      name: "Tile asset",
      at: [["Create", "Your project", "Assets", "Tile"]],
      panel: "Assets panel",
      steps: [
        ["Open your platformer project.", "Create ▸ Platformer"],
        [
          "Add tiles side by side to make ground and two platforms.",
          "Create ▸ Assets ▸ Tile",
        ],
        ["Play and jump across.", "Create toolbar ▸ Play"],
      ],
      check: "The player stands and runs on every tile.",
      mistakes: [
        [
          "There are gaps between tiles.",
          "Place tiles one tile-width apart so their edges meet.",
        ],
      ],
    },
    unity: {
      name: "Tile Palette",
      at: [
        ["GameObject", "2D Object", "Tilemap", "Rectangular"],
        ["Window", "2D", "Tile Palette"],
      ],
      panel: "Tile Palette window",
      docs:
        U +
        "Manual/tilemaps/work-with-tilemaps/tile-palettes/create-tile-palette.html",
      steps: [
        [
          "Add a Rectangular Tilemap.",
          "GameObject ▸ 2D Object ▸ Tilemap ▸ Rectangular",
        ],
        [
          "Open the Tile Palette and create a new palette, then drag your sliced tile sprites into it.",
          "Window ▸ 2D ▸ Tile Palette",
        ],
        [
          "Paint ground and platforms with the Brush tool.",
          "Tile Palette ▸ Paint with active brush (B)",
        ],
        [
          "Add Tilemap Collider 2D to the Tilemap, then Play.",
          "Inspector ▸ Add Component ▸ Tilemap Collider 2D",
        ],
      ],
      check: "You can run and jump on the painted tiles.",
      mistakes: [
        [
          "The player falls through.",
          "Add Tilemap Collider 2D, and Composite Collider 2D for smooth edges.",
        ],
      ],
    },
    unreal: {
      name: "Paper2D Tile Map",
      at: [
        ["Content Browser", "Add", "Paper2D", "Tile Set"],
        ["Content Browser", "Add", "Paper2D", "Tile Map"],
      ],
      panel: "Content Browser",
      docs: UE("paper-2d-tile-sets-and-tile-maps-in-unreal-engine"),
      steps: [
        [
          "Create a Tile Set from your tile texture.",
          "Content Browser ▸ Right-click texture ▸ Sprite Actions ▸ Create Tile Set",
        ],
        [
          "Create a Tile Map and pick the Tile Set.",
          "Content Browser ▸ Add ▸ Paper2D ▸ Tile Map",
        ],
        [
          "Paint ground and platforms, then drag the Tile Map into the level.",
          "Tile Map editor ▸ Paint",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The character stands on the painted tiles.",
      mistakes: [
        [
          "No collision.",
          "Add collision shapes to tiles in the Tile Set editor.",
        ],
      ],
      notes: "Requires the Paper2D plugin (Edit ▸ Plugins ▸ Paper2D).",
      v: false,
    },
    godot: {
      name: "TileMapLayer",
      at: [
        ["Scene dock", "+", "TileMapLayer"],
        ["Bottom panel", "TileMap"],
      ],
      panel: "Bottom panel",
      docs: G + "tutorials/2d/using_tilemaps.html",
      steps: [
        [
          "Add a TileMapLayer and create a New TileSet in the Inspector.",
          "Scene dock ▸ + ▸ TileMapLayer",
        ],
        [
          "Drag your tile sheet into the TileSet panel and let Godot create tiles.",
          "Bottom panel ▸ TileSet",
        ],
        ["Paint ground and platforms.", "Bottom panel ▸ TileMap ▸ Paint"],
        [
          "Add a physics layer and draw tile collision, then Run.",
          "Inspector ▸ TileSet ▸ Physics Layers",
        ],
      ],
      check: "The player can walk on the painted ground.",
      mistakes: [
        [
          "Tiles have no collision.",
          "Add a Physics Layer to the TileSet, then paint polygons on each tile.",
        ],
      ],
    },
    q: [
      "choice",
      "Why use a tilemap for a 2D level?",
      [
        "It's quick to paint and easy to change",
        "It makes 3D levels",
        "It removes the need for collision",
      ],
      0,
      "Tilemaps make painting and editing 2D levels fast.",
      0,
    ],
  },
  "tilemaps-world-building-2": {
    task: "Let rules pick the right tile",
    goal: "Set up auto-tiling so edges and corners choose themselves as you paint.",
    why: "Placing every corner by hand is slow and error-prone. Rule-based tiles pick the right piece from its neighbours.",
    result: "A ground tile that shows correct edges and corners automatically.",
    visual: {
      name: "Tile asset",
      at: [["Create", "Your project", "Assets", "Tile"]],
      panel: "Assets panel",
      na: "Our editor has no auto-tiling. Closest alternative: place edge tiles in a different colour from the Assets panel so edges stand out.",
      steps: [
        ["Open your project.", "Create ▸ Platformer"],
        [
          "Place a different tile colour along the top edge of the ground.",
          "Create ▸ Assets ▸ Tile",
        ],
        ["Press Play and compare.", "Create toolbar ▸ Play"],
      ],
      check: "The ground edge is easy to read.",
      mistakes: [["Edges look random.", "Use one colour for top edges only."]],
    },
    unity: {
      name: "Rule Tile",
      at: [["Project", "Right-click", "Create", "2D", "Tiles", "Rule Tile"]],
      panel: "Project window",
      docs: "https://docs.unity3d.com/Packages/com.unity.2d.tilemap.extras@4.0/manual/RuleTile.html",
      steps: [
        [
          "Install 2D Tilemap Extras if it's missing.",
          "Window ▸ Package Manager ▸ 2D Tilemap Extras",
        ],
        [
          "Create a Rule Tile.",
          "Project ▸ Right-click ▸ Create ▸ 2D ▸ Tiles ▸ Rule Tile",
        ],
        [
          "Add rules: for each edge and corner sprite, mark which neighbours must be ground.",
          "Inspector ▸ Tiling Rules ▸ +",
        ],
        [
          "Drag the Rule Tile into your palette and paint.",
          "Window ▸ 2D ▸ Tile Palette",
        ],
      ],
      check: "Edges and corners appear by themselves as you paint.",
      mistakes: [
        [
          "The wrong corner appears.",
          "Rules are checked top to bottom: put the most specific rules first.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Terrain-style tile painting",
      at: [["Tile Map editor", "Paint"]],
      panel: "Tile Map editor",
      na: "Unreal's Paper2D has no rule-based auto-tiling. Closest alternative: paint edges by hand, or use a marketplace auto-tile plugin.",
      steps: [
        ["Open the Tile Map.", "Content Browser ▸ Tile Map"],
        [
          "Paint the inside first, then pick edge and corner tiles by hand.",
          "Tile Map editor ▸ Paint",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Edges and corners read clearly.",
      mistakes: [
        [
          "Painting edges by hand takes too long.",
          "Paint one room, then copy and paste it with the selection tool.",
        ],
      ],
    },
    godot: {
      name: "Terrains",
      at: [
        ["Inspector", "TileSet", "Terrain Sets", "Add Element"],
        ["Bottom panel", "TileMap", "Terrains"],
      ],
      panel: "Inspector",
      docs:
        G + "tutorials/2d/using_tilesets.html#creating-terrain-sets-autotiling",
      steps: [
        [
          "Add a Terrain Set (Match Corners and Sides) and a Terrain to the TileSet.",
          "Inspector ▸ TileSet ▸ Terrain Sets ▸ Add Element",
        ],
        [
          "In the TileSet panel, paint terrain bits on each edge and corner tile.",
          "Bottom panel ▸ TileSet ▸ Paint ▸ Terrains",
        ],
        [
          "Paint with the terrain from the Terrains tab.",
          "Bottom panel ▸ TileMap ▸ Terrains",
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Edges and corners pick themselves as you paint.",
      mistakes: [
        [
          "Holes appear in the middle.",
          "Make sure the centre tile has every terrain bit painted.",
        ],
      ],
    },
    q: [
      "choice",
      "What does auto-tiling decide for you?",
      [
        "Which edge or corner tile to show from its neighbours",
        "Where enemies spawn",
        "The level's music",
      ],
      0,
      "Auto-tiling looks at neighbouring tiles and picks the matching piece.",
      1,
    ],
  },
  "tilemaps-world-building-3": {
    task: "Add parallax backgrounds",
    goal: "Add background layers that move slower than the camera, so the world looks deep.",
    why: "Parallax, far layers moving slower, makes a flat 2D level feel like it has depth.",
    result:
      "Three background layers (sky, hills, trees) that scroll at different speeds.",
    visual: {
      name: "Background",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets panel",
      na: "Our editor has no parallax layers. Closest alternative: use Settings ▸ Appearance ▸ Background ▸ gradient for a sky colour behind the level.",
      steps: [
        ["Open your project.", "Create ▸ Platformer"],
        [
          "Place darker tiles at the back of the scene as distant scenery.",
          "Create ▸ Assets",
        ],
        ["Play and look at the depth.", "Create toolbar ▸ Play"],
      ],
      check: "The background reads as further away than the platforms.",
      mistakes: [
        [
          "The background looks like platforms.",
          "Use darker, less saturated colours for far objects.",
        ],
      ],
    },
    unity: {
      name: "Parallax script",
      at: [newScript, ["Inspector", "Sprite Renderer", "Sorting Layer"]],
      panel: "Script",
      docs: U + "ScriptReference/Transform-position.html",
      steps: [
        [
          "Add three background sprites on a Background sorting layer.",
          "Inspector ▸ Sprite Renderer ▸ Sorting Layer",
        ],
        [
          "Write a Parallax script that follows the camera by a factor.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
          {
            code: [
              "csharp",
              "public float factor = 0.5f; Vector3 start; Transform cam;\nvoid Start() { cam = Camera.main.transform; start = transform.position; }\nvoid LateUpdate() { transform.position = start + new Vector3(cam.position.x * factor, 0, 0); }",
            ],
          },
        ],
        [
          "Set factors 0.9 (sky), 0.6 (hills), 0.3 (trees).",
          "Inspector ▸ Parallax ▸ Factor",
        ],
        ["Play and run sideways.", "Toolbar ▸ Play"],
      ],
      check: "Far layers move slower than near ones.",
      mistakes: [
        [
          "The background jitters.",
          "Move it in LateUpdate, after the camera has moved.",
        ],
      ],
    },
    unreal: {
      name: "Depth placement",
      at: [["Details panel", "Transform", "Location"]],
      panel: "Details panel",
      docs: UE("cameras-in-unreal-engine"),
      steps: [
        [
          "Place background sprites further from the camera on the depth axis.",
          "Details panel ▸ Transform ▸ Location",
        ],
        [
          "Use a Perspective camera on the side-scroller so far layers move slower.",
          "Details panel ▸ Camera Settings ▸ Projection Mode",
        ],
        ["Play and run sideways.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Distant layers scroll slower than the play area.",
      mistakes: [
        [
          "Everything moves at the same speed.",
          "An Orthographic camera has no parallax; use Perspective or move layers in Blueprint.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Parallax2D",
      at: [["Scene dock", "+", "Parallax2D"]],
      panel: "Scene dock",
      docs: G + "classes/class_parallax2d.html",
      steps: [
        [
          "Add three Parallax2D nodes, each with a Sprite2D child.",
          "Scene dock ▸ + ▸ Parallax2D",
        ],
        [
          "Set Scroll Scale to 0.1, 0.4 and 0.7 from far to near.",
          "Inspector ▸ Parallax2D ▸ Scroll Scale",
        ],
        [
          "Set Repeat Size to the texture width so the layer repeats.",
          "Inspector ▸ Parallax2D ▸ Repeat Size",
        ],
        ["Run and move the camera.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Layers scroll at different speeds and repeat without gaps.",
      mistakes: [
        [
          "A gap appears at the edge.",
          "Repeat Size must match the texture width exactly.",
        ],
      ],
    },
    q: [
      "choice",
      "In parallax scrolling, which layer moves slowest?",
      ["The farthest layer, like the sky", "The nearest layer", "The player"],
      0,
      "Far layers move least, which makes the scene look deep.",
      2,
    ],
  },
};

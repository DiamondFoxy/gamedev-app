// Tutorials: Unity 2D, Unreal Blueprints, Game Design, Godot, 2D Art, Publishing.
// Shorthand is documented in common.mjs.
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

export default {
  "unity-2d-starter-path-1": {
    task: "Make a player stand on the ground",
    goal: "Make a 2D scene where a player sprite lands and stands on a ground platform.",
    why: "Every 2D game starts with something visible that obeys physics. Separating the picture (sprite) from the solid shape (collider) is the idea you will reuse in every level.",
    result:
      "A scene with a player square that falls and stops on a ground bar when you press Play.",
    practice: ["Open the Platformer template", "/create"],
    visual: {
      name: "Collider node",
      at: [["Create", "Platformer"], addNode("Collider")],
      panel: "Create toolbar, Node list and Inspector",
      steps: [
        [
          "Open Create and choose the Platformer template.",
          "Create ▸ Platformer",
          { see: "A player and ground appear in the scene preview." },
        ],
        [
          "Add a Gravity node and a Collider node.",
          "Node ▸ Gravity / Collider ▸ Add node",
        ],
        [
          "Connect On Start to Gravity.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        [
          "Press Play and watch the player land.",
          "Create toolbar ▸ Play",
          {
            see: "The player stops on the ground instead of falling off the screen.",
          },
        ],
      ],
      code: [
        "nodes",
        "On Start → Gravity\nPlayer + Collider → stands on Ground",
      ],
      check: "The player falls and stops on the ground.",
      mistakes: [
        [
          "The player falls through the floor.",
          "Make sure the Collider node is in the project and run Play again.",
        ],
      ],
    },
    unity: {
      name: "Box Collider 2D",
      at: [
        ["Hierarchy", "Right-click", "2D Object", "Sprites", "Square"],
        ["Inspector", "Add Component", "Box Collider 2D"],
      ],
      panel: "Hierarchy and Inspector",
      docs:
        U +
        "Manual/2d-physics/collider/box-collider/box-collider-2d-reference.html",
      steps: [
        [
          "Create a project from the Universal 2D template.",
          "Unity Hub ▸ New project ▸ Universal 2D",
        ],
        [
          "Create a square sprite, rename it Ground and stretch it wide with the Rect tool.",
          "Hierarchy ▸ Right-click ▸ 2D Object ▸ Sprites ▸ Square",
        ],
        [
          "Add a Box Collider 2D to Ground.",
          "Inspector ▸ Add Component ▸ Box Collider 2D",
        ],
        [
          "Create a second square named Player above the ground. Add Box Collider 2D and Rigidbody 2D.",
          "Inspector ▸ Add Component ▸ Rigidbody 2D",
        ],
        [
          "Press Play.",
          "Toolbar ▸ Play",
          { see: "Player falls and stops on Ground." },
        ],
      ],
      code: [
        "csharp",
        "// Optional: check the setup from code\nvar body = GetComponent<Rigidbody2D>();\nDebug.Log(body.bodyType); // Dynamic",
      ],
      check: "The Player square falls and stops on the Ground square.",
      mistakes: [
        [
          "The player falls through the ground.",
          "Both objects need a 2D collider, and Ground's Is Trigger must be off.",
        ],
        [
          "Nothing falls.",
          "Add a Rigidbody 2D to the Player and keep Body Type on Dynamic.",
        ],
      ],
    },
    unreal: {
      name: "Box Collision",
      at: [
        ["Content Browser", "Add", "Blueprint Class", "Actor"],
        ["Components", "Add", "Box Collision"],
      ],
      panel: "Content Browser, Components and Details",
      notes:
        "Unreal has no built-in 2D template in 5.4. Use a side view with cubes, or Paper2D for sprites.",
      docs: UE("collision-in-unreal-engine---overview"),
      steps: [
        [
          "Create a project from Games ▸ Blank.",
          "Unreal Project Browser ▸ Games ▸ Blank",
        ],
        [
          "Drag a Cube from Place Actors into the level and scale it into a wide floor.",
          "Quickly Add to the Project ▸ Place Actors ▸ Shapes ▸ Cube",
        ],
        [
          "Add a second Cube above it. In Details, tick Simulate Physics.",
          "Details panel ▸ Physics ▸ Simulate Physics",
        ],
        [
          "Press Play.",
          "Level Editor toolbar ▸ Play",
          { see: "The upper cube falls and stops on the floor." },
        ],
      ],
      code: [
        "blueprint",
        "Static Mesh Component → Set Simulate Physics (true)",
      ],
      check: "The falling cube stops on the floor cube.",
      mistakes: [
        [
          "The cube floats.",
          "Tick Simulate Physics on the falling cube, not on the floor.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "CollisionShape2D",
      at: [
        ["Scene dock", "+", "StaticBody2D"],
        ["Scene dock", "+", "CollisionShape2D"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "tutorials/physics/physics_introduction.html",
      steps: [
        ["Create a scene with a Node2D root.", "Scene ▸ New Scene ▸ 2D Scene"],
        [
          "Add a StaticBody2D named Ground with a CollisionShape2D child. Set Shape to New RectangleShape2D.",
          "Scene dock ▸ + ▸ StaticBody2D",
        ],
        [
          "Add a RigidBody2D named Player with a Sprite2D and a CollisionShape2D child.",
          "Scene dock ▸ + ▸ RigidBody2D",
        ],
        [
          "Press Run Current Scene.",
          "Run bar ▸ Run Current Scene (F6)",
          { see: "The player falls and stops on the ground shape." },
        ],
      ],
      code: [
        "gdscript",
        '# Optional check on the Player\nfunc _ready():\n\tprint("Player mass: ", mass)',
      ],
      check: "The RigidBody2D falls and stops on the StaticBody2D.",
      mistakes: [
        [
          "The body falls through.",
          "Each body needs a CollisionShape2D child with a Shape assigned.",
        ],
      ],
    },
    q: [
      "truefalse",
      "True or false: the sprite alone stops the player from falling through the ground.",
      ["True", "False"],
      1,
      "A sprite only draws the picture. A collider (and a physics body) makes it solid.",
      3,
    ],
  },

  "unity-2d-starter-path-2": {
    task: "Move the player with physics",
    goal: "Make the player move left and right with the keyboard using a physics body.",
    why: "Moving through the physics body keeps collisions working. Reading input every frame and applying it in the physics step gives smooth, fair movement.",
    result:
      "A player that walks left and right with A/D or the arrow keys and still falls with gravity.",
    practice: [
      "Practise in Code Practice: Move a 2D character",
      "/code-lab?track=unity&exercise=unity-1",
    ],
    visual: {
      name: "Move node",
      at: [addNode("On Key Pressed"), addNode("Move")],
      panel: "Node list, Inspector and graph",
      steps: [
        ["Open your Platformer project.", "Create ▸ Platformer"],
        [
          "Add On Key Pressed and Move nodes.",
          "Node ▸ On Key Pressed / Move ▸ Add node",
        ],
        [
          "Connect On Key Pressed to Move.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        ["Select Move and set Move value to 4.", "Inspector ▸ Move value"],
        [
          "Press Play and use the arrow keys.",
          "Create toolbar ▸ Play",
          { see: "The player walks left and right." },
        ],
      ],
      code: ["nodes", "On Key Pressed → Move (4)"],
      check: "The player moves left and right and still lands on platforms.",
      mistakes: [
        [
          "The player doesn't move.",
          "Check that On Key Pressed is connected to Move.",
        ],
      ],
    },
    unity: {
      name: "Rigidbody 2D",
      at: [
        ["Inspector", "Add Component", "Rigidbody 2D"],
        [
          "Project",
          "Right-click",
          "Create",
          "Scripting",
          "MonoBehaviour Script",
        ],
      ],
      panel: "Inspector and Project window",
      docs: U + "ScriptReference/Rigidbody2D-linearVelocity.html",
      steps: [
        [
          "Select Player and check it has a Rigidbody 2D. Tick Constraints ▸ Freeze Rotation Z.",
          "Inspector ▸ Rigidbody 2D ▸ Constraints",
        ],
        [
          "Create a script named PlayerMove.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
          {
            code: [
              "csharp",
              "using UnityEngine;\nusing UnityEngine.InputSystem;\n\npublic class PlayerMove : MonoBehaviour\n{\n    [SerializeField] float speed = 5f;\n    Rigidbody2D body;\n    float input;\n\n    void Awake() => body = GetComponent<Rigidbody2D>();\n\n    void Update()\n    {\n        var keys = Keyboard.current;\n        input = (keys.dKey.isPressed || keys.rightArrowKey.isPressed ? 1 : 0)\n              - (keys.aKey.isPressed || keys.leftArrowKey.isPressed ? 1 : 0);\n    }\n\n    void FixedUpdate()\n    {\n        // Keep the vertical speed so gravity still works.\n        body.linearVelocity = new Vector2(input * speed, body.linearVelocity.y);\n    }\n}",
            ],
          },
        ],
        ["Drag the script onto Player.", "Hierarchy ▸ Player ▸ Inspector"],
        [
          "Press Play and use A/D.",
          "Toolbar ▸ Play",
          { see: "The player slides left and right and still falls." },
        ],
      ],
      check: "The player moves with A/D and still falls with gravity.",
      mistakes: [
        [
          "The player stops falling while moving.",
          "Keep body.linearVelocity.y instead of setting Y to 0.",
        ],
        [
          "InvalidOperationException about the Input class.",
          "Use the Input System code above, or set Edit ▸ Project Settings ▸ Player ▸ Active Input Handling to Both.",
        ],
      ],
    },
    unreal: {
      name: "Character Movement",
      at: [
        ["Content Browser", "Add", "Blueprint Class", "Character"],
        ["Details panel", "Character Movement"],
      ],
      panel: "Content Browser, Components and Details",
      docs: UE("setting-up-character-movement"),
      steps: [
        [
          "Create a Character Blueprint named BP_Player.",
          "Content Browser ▸ Add ▸ Blueprint Class ▸ Character",
        ],
        [
          "Select Character Movement and set Max Walk Speed to 500.",
          "Components ▸ Character Movement ▸ Details",
        ],
        [
          "In the Event Graph, use the IA_Move action to call Add Movement Input.",
          "My Blueprint ▸ Event Graph",
          {
            code: [
              "blueprint",
              "EnhancedInputAction IA_Move (Triggered)\n  → Add Movement Input (World Direction = Get Actor Right Vector, Scale = Action Value X)",
            ],
          },
        ],
        [
          "Set BP_Player as Default Pawn Class and press Play.",
          "World Settings ▸ GameMode Override ▸ Default Pawn Class",
        ],
      ],
      check: "The character walks left and right with your move keys.",
      mistakes: [
        [
          "Input does nothing.",
          "Add the Input Mapping Context with Add Mapping Context on BeginPlay.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "CharacterBody2D",
      at: [
        ["Scene dock", "+", "CharacterBody2D"],
        ["Inspector", "Script", "New Script"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "classes/class_characterbody2d.html",
      steps: [
        [
          "Replace the player with a CharacterBody2D that has a Sprite2D and CollisionShape2D.",
          "Scene dock ▸ + ▸ CharacterBody2D",
        ],
        [
          "Attach a new script.",
          "Inspector ▸ Script ▸ New Script",
          {
            code: [
              "gdscript",
              'extends CharacterBody2D\n\nconst SPEED = 300.0\n\nfunc _physics_process(delta):\n\tif not is_on_floor():\n\t\tvelocity += get_gravity() * delta\n\tvelocity.x = Input.get_axis("ui_left", "ui_right") * SPEED\n\tmove_and_slide()',
            ],
          },
        ],
        [
          "Press Run Current Scene and use the arrow keys.",
          "Run bar ▸ Run Current Scene (F6)",
          { see: "The player walks and lands on the ground." },
        ],
      ],
      check: "The player walks with the arrow keys and lands on the ground.",
      mistakes: [
        [
          "The player never falls.",
          "Add gravity to velocity when not is_on_floor().",
        ],
      ],
    },
    q: [
      "spot",
      "This Unity line makes the player stop falling while it moves. What is wrong?",
      [
        "It sets Y to 0 instead of keeping the current vertical speed",
        "It uses Vector2 instead of Vector3",
        "FixedUpdate never runs",
      ],
      0,
      "Keep body.linearVelocity.y so gravity still affects the player.",
      2,
      "body.linearVelocity = new Vector2(input * speed, 0);",
    ],
  },

  "unity-2d-starter-path-3": {
    task: "Make a collectible coin",
    goal: "Make a reusable coin that adds 1 to the score once and disappears when the player touches it.",
    why: "Pickups teach triggers and prefabs. A prefab lets you place 50 coins that all behave the same, and fix them all in one place.",
    result:
      "A coin prefab you can drag into the scene many times. Each coin counts once.",
    practice: [
      "Practise in Code Practice: Collect a coin",
      "/code-lab?track=unity&exercise=unity-2",
    ],
    visual: {
      name: "On Collision node",
      at: [["Create", "Top-down collector"], addNode("On Collision")],
      panel: "Create, Node list and graph",
      steps: [
        [
          "Open the Top-down collector template.",
          "Create ▸ Top-down collector",
        ],
        [
          "Add On Collision, Add Score and Destroy nodes.",
          "Node ▸ On Collision / Add Score / Destroy ▸ Add node",
        ],
        [
          "Connect On Collision to Add Score, and On Collision to Destroy.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        [
          "Press Play and collect a coin.",
          "Create toolbar ▸ Play",
          { see: "The score goes up by 1 and the coin disappears." },
        ],
      ],
      code: ["nodes", "On Collision → Add Score (1)\nOn Collision → Destroy"],
      check: "Each coin adds 1 once and then disappears.",
      mistakes: [
        [
          "The score keeps rising.",
          "Connect Destroy so the coin can only be collected once.",
        ],
      ],
    },
    unity: {
      name: "Prefab",
      at: [
        ["Hierarchy", "Right-click", "2D Object", "Sprites", "Circle"],
        ["Inspector", "Add Component", "Circle Collider 2D"],
        ["Hierarchy", "Drag object", "Project window"],
      ],
      panel: "Hierarchy, Inspector and Project",
      docs: U + "Manual/CreatingPrefabs.html",
      steps: [
        [
          "Create a circle sprite named Coin.",
          "Hierarchy ▸ Right-click ▸ 2D Object ▸ Sprites ▸ Circle",
        ],
        [
          "Add a Circle Collider 2D and tick Is Trigger.",
          "Inspector ▸ Add Component ▸ Circle Collider 2D",
        ],
        [
          "Add a Coin script.",
          "Project ▸ Right-click ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
          {
            code: [
              "csharp",
              'using UnityEngine;\n\npublic class Coin : MonoBehaviour\n{\n    public static int score;\n\n    void OnTriggerEnter2D(Collider2D other)\n    {\n        if (!other.CompareTag("Player")) return;\n        score++;\n        Debug.Log("Score: " + score);\n        Destroy(gameObject);\n    }\n}',
            ],
          },
        ],
        ["Set the Player's Tag to Player.", "Inspector ▸ Tag ▸ Player"],
        [
          "Drag Coin from the Hierarchy into the Project window to make a prefab, then place a few copies.",
          "Hierarchy ▸ drag ▸ Project window",
          { see: "Coin turns blue in the Hierarchy (it is now a prefab)." },
        ],
      ],
      check: "Touching a coin logs a higher score once and removes that coin.",
      mistakes: [
        [
          "OnTriggerEnter2D never runs.",
          "Tick Is Trigger on the coin and make sure the Player has a Rigidbody 2D.",
        ],
        ["Nothing happens on touch.", "Set the Player's Tag to Player."],
      ],
    },
    unreal: {
      name: "Sphere Collision",
      at: [
        ["Content Browser", "Add", "Blueprint Class", "Actor"],
        ["Components", "Add", "Sphere Collision"],
      ],
      panel: "Blueprint editor: Components, Event Graph",
      docs: UE("blueprint-class-assets-in-unreal-engine"),
      steps: [
        [
          "Create an Actor Blueprint named BP_Coin.",
          "Content Browser ▸ Add ▸ Blueprint Class ▸ Actor",
        ],
        [
          "Add a Static Mesh (a cylinder) and a Sphere Collision.",
          "Components ▸ Add ▸ Sphere Collision",
        ],
        [
          "Select the Sphere and add its On Component Begin Overlap event. Destroy the coin after adding score.",
          "Details panel ▸ Events ▸ On Component Begin Overlap",
          {
            code: [
              "blueprint",
              "On Component Begin Overlap (Sphere)\n  → Cast To BP_Player (Other Actor)\n  → Add Score (+1)\n  → Destroy Actor (Self)",
            ],
          },
        ],
        [
          "Drag several BP_Coin into the level and press Play.",
          "Level Editor toolbar ▸ Play",
        ],
      ],
      check: "Each coin disappears and adds score once.",
      mistakes: [
        [
          "The overlap never fires.",
          "Set the sphere's Collision Presets to OverlapAllDynamic and keep Generate Overlap Events on.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Area2D",
      at: [
        ["Scene dock", "+", "Area2D"],
        ["Node dock", "Signals", "body_entered"],
      ],
      panel: "Scene dock and Node dock",
      docs: G + "classes/class_area2d.html",
      steps: [
        [
          "Create a new scene with an Area2D root named Coin, plus Sprite2D and CollisionShape2D children.",
          "Scene dock ▸ + ▸ Area2D",
        ],
        [
          "Connect body_entered to the Coin script.",
          "Node dock ▸ Signals ▸ body_entered ▸ Connect",
          {
            code: [
              "gdscript",
              'extends Area2D\n\nsignal collected\n\nfunc _on_body_entered(body):\n\tif body.name == "Player":\n\t\tcollected.emit()\n\t\tqueue_free()',
            ],
          },
        ],
        [
          "Save it as coin.tscn and instance it several times in the level.",
          "Scene dock ▸ Instantiate Child Scene (chain icon)",
        ],
        ["Run the scene and touch a coin.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Coins vanish when touched and emit collected once.",
      mistakes: [
        [
          "body_entered never fires.",
          "Check the Coin's Collision Mask includes the player's layer.",
        ],
      ],
    },
    q: [
      "choice",
      "Why should the coin be destroyed (or flagged) when collected?",
      [
        "So it can only add score once",
        "So the player moves faster",
        "Because triggers only work once per game",
      ],
      0,
      "Without removing or flagging it, the overlap could add score again.",
      3,
    ],
  },

  "unreal-engine-5-blueprints-1": {
    task: "Build an Actor Blueprint",
    goal: "Create an Actor Blueprint that has a visible mesh and a collision box.",
    why: "Blueprints are reusable objects. Putting the look (mesh) and the solid shape (collision) in one Blueprint is the pattern for doors, pickups and hazards.",
    result:
      "A BP_Crate you can drag into any level; the player can't walk through it.",
    practice: [
      "Practise in Code Practice: Print on BeginPlay",
      "/code-lab?track=unreal&exercise=unreal-1",
    ],
    visual: {
      name: "Collider node",
      at: [addNode("Collider")],
      panel: "Node list",
      na: "Our editor has no reusable object classes. Closest alternative: add a Collider node to a Platformer project to make an object solid.",
      steps: [
        ["Open your Platformer project.", "Create ▸ Platformer"],
        ["Add a Collider node.", "Node ▸ Collider ▸ Add node"],
        ["Press Play and push against a platform.", "Create toolbar ▸ Play"],
      ],
      check: "The player can't pass through solid objects.",
      mistakes: [["The player passes through.", "Add the Collider node."]],
    },
    unity: {
      name: "Prefab",
      at: [
        ["Hierarchy", "Right-click", "3D Object", "Cube"],
        ["Hierarchy", "Drag object", "Project window"],
      ],
      panel: "Hierarchy and Project window",
      notes:
        "In Unity the reusable object is a Prefab. A Cube already has a Box Collider.",
      docs: U + "Manual/Prefabs.html",
      steps: [
        [
          "Create a Cube named Crate.",
          "Hierarchy ▸ Right-click ▸ 3D Object ▸ Cube",
        ],
        [
          "Check the Box Collider in the Inspector.",
          "Inspector ▸ Box Collider",
        ],
        [
          "Drag Crate into the Project window to make a prefab.",
          "Hierarchy ▸ drag ▸ Project window",
          { see: "Crate.prefab appears in Assets." },
        ],
        ["Press Play and walk into the crate.", "Toolbar ▸ Play"],
      ],
      check: "The crate prefab blocks the player.",
      mistakes: [
        [
          "The player passes through.",
          "Keep the Box Collider enabled and Is Trigger off.",
        ],
      ],
    },
    unreal: {
      name: "Actor Blueprint",
      at: [
        ["Content Browser", "Add", "Blueprint Class", "Actor"],
        ["Components", "Add", "Box Collision"],
      ],
      panel: "Content Browser, Components and Details",
      docs: UE("blueprint-class-assets-in-unreal-engine"),
      steps: [
        [
          "Create an Actor Blueprint named BP_Crate.",
          "Content Browser ▸ Add ▸ Blueprint Class ▸ Actor",
        ],
        [
          "Add a Static Mesh component and set Static Mesh to a cube.",
          "Components ▸ Add ▸ Static Mesh",
        ],
        [
          "Add a Box Collision and scale it to match the mesh. Set Collision Presets to BlockAll.",
          "Details panel ▸ Collision ▸ Collision Presets",
        ],
        [
          "Compile, save and drag BP_Crate into the level. Press Play.",
          "Blueprint toolbar ▸ Compile",
          { see: "The character bumps into the crate." },
        ],
      ],
      code: ["blueprint", 'Event BeginPlay → Print String ("Crate ready")'],
      check: "The crate is visible and blocks the character.",
      mistakes: [
        [
          "Changes don't appear.",
          "Press Compile and Save in the Blueprint editor.",
        ],
      ],
    },
    godot: {
      name: "StaticBody3D scene",
      at: [
        ["Scene", "New Scene", "Other Node", "StaticBody3D"],
        ["Scene dock", "+", "CollisionShape3D"],
      ],
      panel: "Scene dock and Inspector",
      notes: "In Godot the reusable object is a saved scene (.tscn).",
      docs: G + "getting_started/step_by_step/scenes_and_nodes.html",
      steps: [
        [
          "Create a scene with a StaticBody3D root named Crate.",
          "Scene ▸ New Scene ▸ Other Node ▸ StaticBody3D",
        ],
        [
          "Add a MeshInstance3D (Mesh = BoxMesh) and a CollisionShape3D (Shape = BoxShape3D).",
          "Scene dock ▸ + ▸ MeshInstance3D",
        ],
        [
          "Save as crate.tscn and instance it in your level.",
          "Scene dock ▸ Instantiate Child Scene",
        ],
        ["Run the level.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The crate shows and blocks bodies.",
      mistakes: [
        ["Yellow warning on the body.", "Add a CollisionShape3D with a Shape."],
      ],
    },
    q: [
      "choice",
      "What does the Box Collision add to BP_Crate?",
      [
        "A shape that can block or overlap other objects",
        "The crate's colour",
        "The crate's sound",
      ],
      0,
      "Collision components define where the actor is solid.",
      3,
    ],
  },

  "unreal-engine-5-blueprints-2": {
    task: "Map movement input",
    goal: "Move a third-person character with Enhanced Input and Add Movement Input.",
    why: "Enhanced Input separates keys from actions, so players can rebind controls and you can support gamepads without new logic.",
    result:
      "A character that walks forward, back, left and right relative to the camera.",
    practice: [
      "Practise in Code Practice: Move a character with an axis",
      "/code-lab?track=unreal&exercise=unreal-8",
    ],
    visual: {
      name: "On Key Pressed node",
      at: [addNode("On Key Pressed"), addNode("Move")],
      panel: "Node list and Inspector",
      steps: [
        [
          "Open the Top-down collector template.",
          "Create ▸ Top-down collector",
        ],
        [
          "Add On Key Pressed and Move, then connect them.",
          "Node ▸ On Key Pressed ▸ Add node",
        ],
        ["Set Move value and press Play.", "Inspector ▸ Move value"],
      ],
      code: ["nodes", "On Key Pressed → Move (3)"],
      check: "Arrow keys move the player in four directions.",
      mistakes: [
        [
          "Only one direction works.",
          "Use the Top-down collector template for four-direction movement.",
        ],
      ],
    },
    unity: {
      name: "Input Actions",
      at: [
        ["Project", "Right-click", "Create", "Input Actions"],
        ["Inspector", "Add Component", "Player Input"],
      ],
      panel: "Project and Inspector",
      docs: "https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/manual/Actions.html",
      steps: [
        [
          "Open the project's InputSystem_Actions asset (or create one).",
          "Project ▸ Assets ▸ InputSystem_Actions",
        ],
        [
          "Check the Player map has a Move action bound to WASD.",
          "Input Actions editor ▸ Player ▸ Move",
        ],
        [
          "Read Move in a script and move a CharacterController.",
          "Inspector ▸ Add Component ▸ Character Controller",
          {
            code: [
              "csharp",
              'using UnityEngine;\nusing UnityEngine.InputSystem;\n\npublic class Walk : MonoBehaviour\n{\n    [SerializeField] float speed = 4f;\n    InputAction move;\n    CharacterController controller;\n\n    void Awake()\n    {\n        move = InputSystem.actions.FindAction("Move");\n        controller = GetComponent<CharacterController>();\n    }\n\n    void Update()\n    {\n        Vector2 v = move.ReadValue<Vector2>();\n        controller.Move(new Vector3(v.x, 0, v.y) * speed * Time.deltaTime);\n    }\n}',
            ],
          },
        ],
        ["Press Play and use WASD.", "Toolbar ▸ Play"],
      ],
      check: "WASD moves the character on the ground plane.",
      mistakes: [
        [
          "FindAction returns null.",
          "Use the action name exactly as written in the Input Actions asset.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Add Movement Input",
      at: [
        ["Content Browser", "Add", "Input", "Input Action"],
        ["Content Browser", "Add", "Input", "Input Mapping Context"],
      ],
      panel: "Content Browser and Blueprint Event Graph",
      docs: UE("enhanced-input-in-unreal-engine"),
      steps: [
        [
          "Create IA_Move and set Value Type to Axis2D (Vector2D).",
          "Content Browser ▸ Add ▸ Input ▸ Input Action",
        ],
        [
          "Create IMC_Default and map W/S to Y and A/D to X (use Swizzle and Negate modifiers).",
          "Content Browser ▸ Add ▸ Input ▸ Input Mapping Context",
        ],
        [
          "In BP_Player BeginPlay, add the mapping context.",
          "Event Graph ▸ Event BeginPlay",
          {
            code: [
              "blueprint",
              "Event BeginPlay → Get Player Controller → Enhanced Input Local Player Subsystem → Add Mapping Context (IMC_Default)",
            ],
          },
        ],
        [
          "Feed forward and right vectors into Add Movement Input.",
          "Event Graph ▸ EnhancedInputAction IA_Move",
          {
            code: [
              "blueprint",
              "IA_Move (Triggered)\n  → Add Movement Input (Get Forward Vector(Get Control Rotation Yaw), Action Value Y)\n  → Add Movement Input (Get Right Vector(Get Control Rotation Yaw), Action Value X)",
            ],
          },
        ],
        ["Press Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The character walks in the direction the camera faces.",
      mistakes: [
        [
          "The character moves sideways when pressing W.",
          "Swap X and Y, or add the Swizzle Input Axis Values modifier to W/S.",
        ],
      ],
    },
    godot: {
      name: "Input Map",
      at: [
        ["Project", "Project Settings", "Input Map"],
        ["Scene dock", "+", "CharacterBody3D"],
      ],
      panel: "Project Settings and Scene dock",
      docs: G + "tutorials/inputs/input_examples.html",
      steps: [
        [
          "Add actions move_forward, move_back, move_left, move_right with WASD keys.",
          "Project ▸ Project Settings ▸ Input Map",
        ],
        [
          "Attach a script to a CharacterBody3D.",
          "Inspector ▸ Script ▸ New Script",
          {
            code: [
              "gdscript",
              'extends CharacterBody3D\n\nconst SPEED = 5.0\n\nfunc _physics_process(delta):\n\tvar input = Input.get_vector("move_left", "move_right", "move_forward", "move_back")\n\tvar dir = (transform.basis * Vector3(input.x, 0, input.y)).normalized()\n\tvelocity.x = dir.x * SPEED\n\tvelocity.z = dir.z * SPEED\n\tmove_and_slide()',
            ],
          },
        ],
        ["Run the scene.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "WASD moves the body relative to where it faces.",
      mistakes: [
        [
          "Error: action not found.",
          "Spell the action names exactly as in the Input Map.",
        ],
      ],
    },
    q: [
      "choice",
      "Why use an Input Action instead of reading the W key directly?",
      [
        "Players can rebind keys and gamepads work without new logic",
        "It makes the character jump higher",
        "Keys can't be read directly in Unreal",
      ],
      0,
      "Actions describe what the player wants to do; mappings decide which keys trigger them.",
      1,
    ],
  },

  "unreal-engine-5-blueprints-3": {
    task: "Open a door with a line trace",
    goal: "Open a door only when the player looks at it and presses the interact key.",
    why: "Line traces let you interact with what the player is aiming at. The same idea powers doors, buttons, pickups and shooting.",
    result:
      "A door that opens when you look at it and press E, and ignores you when you look away.",
    visual: {
      name: "On Collision node",
      at: [addNode("On Collision")],
      panel: "Node list",
      na: "Our editor has no ray traces. Closest alternative: use On Collision to react when the player touches the door.",
      steps: [
        ["Add a door tile in your project.", "Create ▸ Platformer ▸ Assets"],
        [
          "Add On Collision and Destroy, then connect them.",
          "Node ▸ On Collision ▸ Add node",
        ],
        ["Press Play and walk into the door.", "Create toolbar ▸ Play"],
      ],
      check: "The door disappears when the player touches it.",
      mistakes: [["The door never opens.", "Connect On Collision to Destroy."]],
    },
    unity: {
      name: "Physics.Raycast",
      at: [
        [
          "Project",
          "Right-click",
          "Create",
          "Scripting",
          "MonoBehaviour Script",
        ],
        ["Inspector", "Add Component", "your script"],
      ],
      panel: "Project and Inspector",
      docs: U + "ScriptReference/Physics.Raycast.html",
      steps: [
        [
          "Give the door a Box Collider and a Door script with an Open() method.",
          "Inspector ▸ Add Component ▸ Box Collider",
        ],
        [
          "Add an Interact script to the camera.",
          "Inspector ▸ Add Component ▸ Interact",
          {
            code: [
              "csharp",
              "using UnityEngine;\nusing UnityEngine.InputSystem;\n\npublic class Interact : MonoBehaviour\n{\n    void Update()\n    {\n        if (!Keyboard.current.eKey.wasPressedThisFrame) return;\n        if (Physics.Raycast(transform.position, transform.forward, out var hit, 3f)\n            && hit.collider.TryGetComponent(out Door door))\n            door.Open();\n    }\n}",
            ],
          },
        ],
        ["Press Play, look at the door and press E.", "Toolbar ▸ Play"],
      ],
      check: "The door opens only when you look at it within 3 m.",
      mistakes: [
        [
          "Nothing is hit.",
          "Cast from the camera forward and make the distance long enough.",
        ],
      ],
    },
    unreal: {
      name: "Line Trace By Channel",
      at: [
        ["Event Graph", "Right-click", "Line Trace By Channel"],
        ["Content Browser", "Add", "Blueprints", "Blueprint Interface"],
      ],
      panel: "Blueprint Event Graph",
      docs: UE("using-a-single-line-trace-raycast-by-channel-in-unreal-engine"),
      steps: [
        [
          "Create BPI_Interact with a function Interact.",
          "Content Browser ▸ Add ▸ Blueprints ▸ Blueprint Interface",
        ],
        [
          "In BP_Door, add the interface (Class Settings ▸ Interfaces) and implement Interact to rotate the door.",
          "Class Settings ▸ Details ▸ Interfaces ▸ Add",
        ],
        [
          "In BP_Player, on IA_Interact, trace from the camera.",
          "Event Graph ▸ Right-click ▸ Line Trace By Channel",
          {
            code: [
              "blueprint",
              "IA_Interact (Started)\n  → Line Trace By Channel (Start = Camera World Location,\n                          End = Start + Camera Forward × 300)\n  → Break Hit Result → Hit Actor\n  → Does Implement Interface (BPI_Interact) → Branch\n  → Interact (Message)",
            ],
          },
        ],
        ["Press Play and look at the door.", "Level Editor toolbar ▸ Play"],
      ],
      check:
        "Looking at the door and pressing E opens it; looking away does nothing.",
      mistakes: [
        [
          "The trace misses.",
          "Turn on Draw Debug Type: For Duration to see the line.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "RayCast3D",
      at: [
        ["Scene dock", "Camera3D", "+", "RayCast3D"],
        ["Inspector", "Target Position"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "classes/class_raycast3d.html",
      steps: [
        [
          "Add a RayCast3D as a child of the player's Camera3D. Set Target Position to (0, 0, -3).",
          "Scene dock ▸ Camera3D ▸ + ▸ RayCast3D",
        ],
        [
          "Give the door a script with an open() function.",
          "Inspector ▸ Script ▸ New Script",
        ],
        [
          "Check the ray in the player script.",
          "Inspector ▸ Script",
          {
            code: [
              "gdscript",
              '@onready var ray: RayCast3D = $Camera3D/RayCast3D\n\nfunc _unhandled_input(event):\n\tif event.is_action_pressed("interact") and ray.is_colliding():\n\t\tvar target = ray.get_collider()\n\t\tif target.has_method("open"):\n\t\t\ttarget.open()',
            ],
          },
        ],
        [
          "Run and press the interact key while looking at the door.",
          "Run bar ▸ Run Current Scene (F6)",
        ],
      ],
      check: "The door opens only while the ray hits it.",
      mistakes: [
        [
          "is_colliding() is always false.",
          "Point Target Position forward (negative Z) and make sure the door has a collision shape.",
        ],
      ],
    },
    q: [
      "choice",
      "What decides whether the door opens?",
      [
        "Whether the trace hits an actor that can be interacted with",
        "Whether the door is visible anywhere on screen",
        "The time since the game started",
      ],
      0,
      "The trace returns the hit actor; you check it supports interaction before calling it.",
      3,
    ],
  },

  "unreal-engine-5-blueprints-4": {
    task: "Debug an overlap with a breakpoint",
    goal: "Pause the game on an overlap event and see which actor caused it.",
    why: "Breakpoints show you what really happens instead of guessing. You can see each value at the exact moment the event fires.",
    result:
      "You can name the actor that triggered the overlap and fix a wrong trigger.",
    visual: {
      name: "Show Text node",
      at: [addNode("Show Text")],
      panel: "Node list and Inspector",
      na: "Our editor has no breakpoints. Closest alternative: connect a Show Text node to the event to see when it fires.",
      steps: [
        [
          "Add Show Text and connect On Collision to it.",
          "Node ▸ Show Text ▸ Add node",
        ],
        ["Type a message in the Inspector.", "Inspector ▸ Node text or name"],
        ["Press Play and touch an object.", "Create toolbar ▸ Play"],
      ],
      check: "The message appears exactly when the collision happens.",
      mistakes: [["No text appears.", "Connect the event to Show Text."]],
    },
    unity: {
      name: "Debugger breakpoint",
      at: [
        ["Code editor", "Click left of the line number"],
        ["Code editor", "Attach to Unity"],
      ],
      panel: "Your code editor (Visual Studio or Rider) and Console",
      docs: U + "Manual/managed-code-debugging.html",
      steps: [
        [
          "Open the script with OnTriggerEnter2D.",
          "Project ▸ double-click the script",
        ],
        [
          "Set a breakpoint on the first line inside OnTriggerEnter2D.",
          "Code editor ▸ click left of the line number",
        ],
        [
          "Attach the debugger and press Play.",
          "Code editor ▸ Attach to Unity",
        ],
        [
          "When it pauses, hover other.name to read who entered.",
          "Code editor ▸ Locals / Watch",
          {
            code: [
              "csharp",
              'void OnTriggerEnter2D(Collider2D other)\n{\n    Debug.Log($"Entered by {other.name}"); // breakpoint here\n}',
            ],
          },
        ],
      ],
      check: "The game pauses and you can read other.name.",
      mistakes: [
        [
          "The breakpoint is never hit.",
          "Enable Debug mode (the bug icon in the status bar) and attach the debugger first.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Toggle Breakpoint",
      at: [
        ["Event Graph", "Right-click node", "Toggle Breakpoint (F9)"],
        ["Tools", "Debug", "Blueprint Debugger"],
      ],
      panel: "Blueprint Event Graph and Blueprint Debugger",
      docs: UE("blueprint-debugging-in-unreal-engine"),
      steps: [
        [
          "Open the Blueprint that has Event ActorBeginOverlap.",
          "Content Browser ▸ double-click the Blueprint",
        ],
        [
          "Right-click the event node and choose Toggle Breakpoint.",
          "Event Graph ▸ Right-click node ▸ Toggle Breakpoint (F9)",
          { see: "A red dot appears on the node." },
        ],
        ["Press Play and trigger the overlap.", "Level Editor toolbar ▸ Play"],
        [
          "Hover the Other Actor pin to read its value.",
          "Event Graph ▸ Other Actor pin",
          {
            code: [
              "blueprint",
              "Event ActorBeginOverlap (Other Actor) → Print String (Get Display Name (Other Actor))",
            ],
          },
        ],
      ],
      check:
        "Execution pauses on the node and Other Actor shows the actor's name.",
      mistakes: [
        [
          "The breakpoint is skipped.",
          "Select the right object instance in the debug filter dropdown on the Blueprint toolbar.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Breakpoint",
      at: [
        ["Script editor", "Click left of the line number"],
        ["Bottom panel", "Debugger", "Stack Variables"],
      ],
      panel: "Script editor and Debugger panel",
      docs: G + "tutorials/scripting/debug/overview_of_debugging_tools.html",
      steps: [
        ["Open the script with _on_body_entered.", "Scene dock ▸ script icon"],
        [
          "Click left of the first line to set a breakpoint.",
          "Script editor ▸ click left of the line number",
          { see: "A red dot appears." },
        ],
        ["Run and trigger the overlap.", "Run bar ▸ Run Current Scene (F6)"],
        [
          "Read body in Stack Variables.",
          "Bottom panel ▸ Debugger ▸ Stack Variables",
          {
            code: [
              "gdscript",
              'func _on_body_entered(body):\n\tprint("Entered by ", body.name) # breakpoint here',
            ],
          },
        ],
      ],
      check: "The game pauses and you can read the body's name.",
      mistakes: [
        [
          "The breakpoint is ignored.",
          "Make sure the signal is connected so the function actually runs.",
        ],
      ],
    },
    q: [
      "choice",
      "What is a breakpoint for?",
      [
        "Pausing the game at one line or node so you can inspect values",
        "Making the game run faster",
        "Deleting a broken node",
      ],
      0,
      "A breakpoint pauses execution so you can read variables at that moment.",
      2,
    ],
  },

  "game-design-basics-1": {
    task: "Design a core loop",
    goal: "Write a verb, a goal and a reward for a 20-second game, then build it as a tiny prototype.",
    why: "The core loop is what the player does again and again. If it is fun in 20 seconds, the rest of the game has something solid to grow from.",
    result:
      "A one-line loop (e.g. “jump → reach coin → score”) and a playable 20-second prototype.",
    practice: ["Open Create to prototype", "/create"],
    visual: {
      name: "Clicker template",
      at: [["Create", "Clicker"], addNode("Add Score")],
      panel: "Create and Node list",
      steps: [
        ["Write your loop: verb → goal → reward.", "Your notes"],
        ["Open the Clicker template.", "Create ▸ Clicker"],
        [
          "Add On Click → Add Score so each click gives a reward.",
          "Node ▸ On Click ▸ Add node",
        ],
        [
          "Play for 20 seconds and note if you want to keep going.",
          "Create toolbar ▸ Play",
        ],
      ],
      code: ["nodes", "On Click → Add Score (1)"],
      check: "One action gives a clear reward you can repeat.",
      mistakes: [
        [
          "The loop has no goal.",
          "Add a target score so the player knows what to aim for.",
        ],
      ],
    },
    unity: {
      name: "Gray-box prototype",
      at: [["Hierarchy", "Right-click", "2D Object", "Sprites", "Square"]],
      panel: "Hierarchy and Scene view",
      steps: [
        ["Write your loop on paper: verb → goal → reward.", "Your notes"],
        [
          "Block out the goal with squares (no art).",
          "Hierarchy ▸ Right-click ▸ 2D Object ▸ Sprites ▸ Square",
        ],
        [
          "Reuse your movement and coin scripts for the verb and reward.",
          "Inspector ▸ Add Component",
        ],
        ["Play for 20 seconds.", "Toolbar ▸ Play"],
      ],
      check: "You can describe the loop in one line and play it.",
      mistakes: [
        [
          "The prototype keeps growing.",
          "Cut anything that isn't the verb, the goal or the reward.",
        ],
      ],
    },
    unreal: {
      name: "Gray-box prototype",
      at: [["Quickly Add to the Project", "Place Actors", "Shapes", "Cube"]],
      panel: "Level viewport and Place Actors",
      steps: [
        ["Write the loop on paper.", "Your notes"],
        [
          "Start from the Third Person template.",
          "Unreal Project Browser ▸ Games ▸ Third Person",
        ],
        [
          "Block out the goal with cubes.",
          "Quickly Add to the Project ▸ Place Actors ▸ Shapes ▸ Cube",
        ],
        ["Play for 20 seconds.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The loop is playable with gray shapes.",
      mistakes: [
        ["Time goes into art.", "Use plain shapes until the loop is fun."],
      ],
      v: false,
    },
    godot: {
      name: "Gray-box prototype",
      at: [["Scene dock", "+", "ColorRect"]],
      panel: "Scene dock and 2D viewport",
      steps: [
        ["Write the loop on paper.", "Your notes"],
        [
          "Block out shapes with ColorRect nodes.",
          "Scene dock ▸ + ▸ ColorRect",
        ],
        [
          "Reuse your movement and coin scenes.",
          "Scene dock ▸ Instantiate Child Scene",
        ],
        ["Play for 20 seconds.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The loop is playable with plain shapes.",
      mistakes: [["No reward.", "Show the score so the reward is visible."]],
    },
    q: [
      "choice",
      "Which is a complete core loop?",
      [
        "Jump → reach coin → score goes up",
        "A cool title screen",
        "A long story intro",
      ],
      0,
      "A loop has a repeatable action, a goal and a reward.",
      1,
    ],
  },

  "game-design-basics-2": {
    task: "Change one rule and watch feedback",
    goal: "Change one rule in your prototype and check that players notice the change through feedback.",
    why: "Rules only matter if players can see their effect. Feedback (sound, text, motion) connects an action to its result.",
    result:
      "A prototype with one changed rule and visible feedback when it applies.",
    visual: {
      name: "Show Text node",
      at: [addNode("Show Text"), addNode("Play Sound")],
      panel: "Node list and Inspector",
      steps: [
        [
          "Change one rule, e.g. coins give 2 points.",
          "Inspector ▸ Add Score value",
        ],
        [
          "Add Play Sound and Show Text when it happens.",
          "Node ▸ Play Sound ▸ Add node",
        ],
        [
          "Connect On Collision to both.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        [
          "Ask a partner to play and say what they notice.",
          "Create toolbar ▸ Play",
        ],
      ],
      code: [
        "nodes",
        'On Collision → Add Score (2)\nOn Collision → Play Sound\nOn Collision → Show Text ("+2")',
      ],
      check: "Your partner notices the new rule without being told.",
      mistakes: [
        [
          "The change is invisible.",
          "Add sound or text exactly when the rule applies.",
        ],
      ],
    },
    unity: {
      name: "Audio Source",
      at: [
        ["Inspector", "Add Component", "Audio Source"],
        ["Hierarchy", "Right-click", "UI", "Text - TextMeshPro"],
      ],
      panel: "Inspector and Hierarchy",
      docs: U + "Manual/class-AudioSource.html",
      steps: [
        [
          "Change one value in a script (e.g. score per coin).",
          "Inspector ▸ script field",
        ],
        [
          "Add an Audio Source to the coin and assign a clip.",
          "Inspector ▸ Add Component ▸ Audio Source",
        ],
        [
          "Show the score on screen.",
          "Hierarchy ▸ Right-click ▸ UI ▸ Text - TextMeshPro",
        ],
        ["Let someone play and narrate.", "Toolbar ▸ Play"],
      ],
      code: [
        "csharp",
        "AudioSource.PlayClipAtPoint(pickupClip, transform.position);",
      ],
      check: "The player reacts to the new rule.",
      mistakes: [
        [
          "Sound cut off on Destroy.",
          "Use AudioSource.PlayClipAtPoint so the sound outlives the coin.",
        ],
      ],
    },
    unreal: {
      name: "Play Sound 2D",
      at: [
        ["Event Graph", "Right-click", "Play Sound 2D"],
        ["Content Browser", "Add", "User Interface", "Widget Blueprint"],
      ],
      panel: "Event Graph and Content Browser",
      steps: [
        [
          "Change one rule (e.g. score per coin).",
          "Blueprint ▸ My Blueprint ▸ Variables",
        ],
        [
          "Play a sound when the rule applies.",
          "Event Graph ▸ Right-click ▸ Play Sound 2D",
        ],
        [
          "Show the score in a Widget Blueprint.",
          "Content Browser ▸ Add ▸ User Interface ▸ Widget Blueprint",
        ],
        ["Let someone play and narrate.", "Level Editor toolbar ▸ Play"],
      ],
      code: [
        "blueprint",
        "On Coin Collected → Play Sound 2D (S_Pickup) → Set Score (Score + 2)",
      ],
      check: "The player notices the changed rule.",
      mistakes: [
        ["No feedback.", "Add sound or text at the moment the rule applies."],
      ],
    },
    godot: {
      name: "AudioStreamPlayer",
      at: [
        ["Scene dock", "+", "AudioStreamPlayer"],
        ["Scene dock", "+", "Label"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "classes/class_audiostreamplayer.html",
      steps: [
        ["Change one rule in the script.", "Script editor"],
        [
          "Add an AudioStreamPlayer and set Stream to a sound.",
          "Scene dock ▸ + ▸ AudioStreamPlayer",
        ],
        ["Add a Label for the score.", "Scene dock ▸ + ▸ Label"],
        ["Let someone play and narrate.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      code: [
        "gdscript",
        '$PickupSound.play()\n$ScoreLabel.text = "Score: %d" % score',
      ],
      check: "The player notices the changed rule.",
      mistakes: [
        [
          "The sound doesn't play after queue_free().",
          "Play the sound from a node that isn't freed.",
        ],
      ],
    },
    q: [
      "truefalse",
      "True or false: changing a rule is enough even if nothing on screen shows it.",
      ["True", "False"],
      1,
      "Players need feedback to connect an action with its result.",
      2,
    ],
  },

  "game-design-basics-3": {
    task: "Run a playtest",
    goal: "Watch three people play, note where they hesitate, and fix the first unclear rule.",
    why: "You know how your game works, so you can't see what's confusing. Playtesters show you.",
    result: "Notes from three playtests and one fix you tested.",
    visual: {
      name: "Export to Web",
      at: [["Create", "Your project", "Export to Web"]],
      panel: "Create toolbar",
      steps: [
        [
          "Export your project so testers can play.",
          "Create toolbar ▸ Export to Web",
        ],
        ["Watch without helping. Note each pause.", "Your notes"],
        ["Fix the first unclear rule.", "Inspector"],
        ["Test again.", "Create toolbar ▸ Play"],
      ],
      check: "Fewer hesitations at the place you fixed.",
      mistakes: [
        [
          "You explain the game while they play.",
          "Stay quiet; confusion is the data.",
        ],
      ],
    },
    unity: {
      name: "Build Profiles",
      at: [
        ["File", "Build Profiles"],
        ["File", "Build And Run"],
      ],
      panel: "Build Profiles window",
      docs: U + "Manual/build-profiles.html",
      steps: [
        ["Make a build testers can run.", "File ▸ Build Profiles ▸ Build"],
        ["Watch three people play without helping.", "Your notes"],
        ["Fix the first unclear rule.", "Inspector"],
        ["Run again.", "Toolbar ▸ Play"],
      ],
      check: "Testers get further at the fixed spot.",
      mistakes: [
        [
          "Only friends test.",
          "Include at least one person who hasn't seen the game.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Package Project",
      at: [["Platforms", "Windows", "Package Project"]],
      panel: "Main toolbar Platforms menu",
      docs: UE("packaging-your-project"),
      steps: [
        ["Package a build.", "Platforms ▸ Windows ▸ Package Project"],
        ["Watch three people play.", "Your notes"],
        ["Fix the first unclear rule.", "Blueprint editor"],
        ["Play again.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The fixed spot no longer causes hesitation.",
      mistakes: [
        ["Feedback is vague.", "Write down exact moments, not opinions."],
      ],
    },
    godot: {
      name: "Export",
      at: [["Project", "Export…"]],
      panel: "Export dialog",
      docs: G + "tutorials/export/exporting_projects.html",
      steps: [
        [
          "Export a build (install export templates if asked).",
          "Project ▸ Export… ▸ Add… ▸ Windows Desktop",
        ],
        ["Watch three people play.", "Your notes"],
        ["Fix the first unclear rule.", "Script editor"],
        ["Run again.", "Run bar ▸ Run Project (F5)"],
      ],
      check: "The fixed spot plays more smoothly.",
      mistakes: [
        [
          "Export fails.",
          "Download export templates from Editor ▸ Manage Export Templates.",
        ],
      ],
    },
    q: [
      "choice",
      "What should you do while someone playtests?",
      [
        "Watch quietly and write down where they hesitate",
        "Explain every rule as they play",
        "Play the hard parts for them",
      ],
      0,
      "Their confusion shows you what to fix.",
      2,
    ],
  },

  "godot-4-fundamentals-1": {
    task: "Build a node tree",
    goal: "Build a Player scene from nodes: a body, a sprite and a collision shape.",
    why: "Everything in Godot is a tree of nodes. Knowing which node does what lets you build any object.",
    result:
      "A saved player.tscn with CharacterBody2D ▸ Sprite2D + CollisionShape2D.",
    practice: [
      "Practise in Code Practice: Move with input",
      "/code-lab?track=godot&exercise=godot-1",
    ],
    visual: {
      name: "Project nodes",
      at: [["Create", "Platformer"], addNode("Collider")],
      panel: "Create graph",
      notes: "Our editor builds objects from blocks instead of a node tree.",
      steps: [
        [
          "Open a Platformer project and look at the node graph.",
          "Create ▸ Platformer",
        ],
        ["Add a Collider node.", "Node ▸ Collider ▸ Add node"],
        ["Press Play.", "Create toolbar ▸ Play"],
      ],
      check: "The player is visible and solid.",
      mistakes: [["The player isn't solid.", "Add the Collider node."]],
    },
    unity: {
      name: "GameObject hierarchy",
      at: [
        ["Hierarchy", "Right-click", "Create Empty"],
        ["Inspector", "Add Component", "Sprite Renderer"],
      ],
      panel: "Hierarchy and Inspector",
      notes: "Unity uses GameObjects with components instead of a node tree.",
      steps: [
        [
          "Create an empty GameObject named Player.",
          "Hierarchy ▸ Right-click ▸ Create Empty",
        ],
        [
          "Add Sprite Renderer, Rigidbody 2D and Box Collider 2D.",
          "Inspector ▸ Add Component",
        ],
        ["Save it as a prefab.", "Hierarchy ▸ drag ▸ Project window"],
      ],
      check: "One Player object holds a sprite, body and collider.",
      mistakes: [
        [
          "The collider is on a different object.",
          "Keep the collider on the same object as the Rigidbody 2D or its children.",
        ],
      ],
    },
    unreal: {
      name: "Components",
      at: [
        ["Content Browser", "Add", "Blueprint Class", "Pawn"],
        ["Components", "Add"],
      ],
      panel: "Blueprint Components panel",
      notes: "Unreal Actors hold a tree of components.",
      steps: [
        [
          "Create a Pawn Blueprint.",
          "Content Browser ▸ Add ▸ Blueprint Class ▸ Pawn",
        ],
        [
          "Add a Box Collision as root, then a Static Mesh child.",
          "Components ▸ Add ▸ Box Collision",
        ],
        ["Compile and place it in the level.", "Blueprint toolbar ▸ Compile"],
      ],
      check: "The component tree shows collision with the mesh under it.",
      mistakes: [
        [
          "The mesh moves without the collision.",
          "Make the collision the root component.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "CharacterBody2D",
      at: [
        ["Scene", "New Scene", "Other Node", "CharacterBody2D"],
        ["Scene dock", "+", "Sprite2D"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "getting_started/step_by_step/nodes_and_scenes.html",
      steps: [
        [
          "Create a new scene with a CharacterBody2D root named Player.",
          "Scene ▸ New Scene ▸ Other Node ▸ CharacterBody2D",
        ],
        [
          "Add a Sprite2D child and drag icon.svg into its Texture.",
          "Scene dock ▸ + ▸ Sprite2D",
        ],
        [
          "Add a CollisionShape2D child and set Shape to New CapsuleShape2D.",
          "Scene dock ▸ + ▸ CollisionShape2D",
          { see: "The yellow warning on the body disappears." },
        ],
        ["Save as player.tscn.", "Scene ▸ Save Scene (Ctrl+S)"],
      ],
      code: [
        "gdscript",
        "# Tree:\n# Player (CharacterBody2D)\n# ├─ Sprite2D\n# └─ CollisionShape2D",
      ],
      check:
        "player.tscn has the body with sprite and shape children, and no warning icon.",
      mistakes: [
        [
          "Yellow warning triangle on Player.",
          "Add a CollisionShape2D child with a Shape.",
        ],
      ],
    },
    q: [
      "choice",
      "Which node makes the Godot player solid?",
      ["CollisionShape2D", "Sprite2D", "Label"],
      0,
      "The collision shape gives the body its solid outline.",
      3,
    ],
  },

  "godot-4-fundamentals-2": {
    task: "Connect a signal",
    goal: "Connect a Button's pressed signal so pressing it changes a Label.",
    why: "Signals let nodes tell each other something happened without tight coupling. Buttons, timers and areas all use them.",
    result: "A button that updates a label every time you press it.",
    practice: [
      "Practise in Code Practice: Connect a signal",
      "/code-lab?track=godot&exercise=godot-2",
    ],
    visual: {
      name: "Button node",
      at: [addNode("Button"), addNode("Show Text")],
      panel: "Node list and graph",
      steps: [
        ["Add a Button and a Show Text node.", "Node ▸ Button ▸ Add node"],
        [
          "Add On Click and connect it to Show Text.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        ["Press Play and click.", "Create toolbar ▸ Play"],
      ],
      code: ["nodes", 'On Click → Show Text ("Pressed!")'],
      check: "Clicking shows the text.",
      mistakes: [["Nothing happens.", "Connect On Click to the action."]],
    },
    unity: {
      name: "On Click ()",
      at: [
        ["Hierarchy", "Right-click", "UI", "Button - TextMeshPro"],
        ["Inspector", "Button", "On Click ()", "+"],
      ],
      panel: "Hierarchy and Inspector",
      docs: "https://docs.unity3d.com/Packages/com.unity.ugui@2.0/manual/script-Button.html",
      steps: [
        [
          "Create a Button.",
          "Hierarchy ▸ Right-click ▸ UI ▸ Button - TextMeshPro",
        ],
        [
          "Write a method that changes a label.",
          "Project ▸ Create ▸ Scripting ▸ MonoBehaviour Script",
          {
            code: [
              "csharp",
              'using TMPro;\nusing UnityEngine;\n\npublic class Counter : MonoBehaviour\n{\n    [SerializeField] TMP_Text label;\n    int count;\n    public void Press() => label.text = $"Pressed {++count}";\n}',
            ],
          },
        ],
        [
          "Add an On Click () entry and pick Counter.Press.",
          "Inspector ▸ Button ▸ On Click () ▸ +",
        ],
        ["Press Play and click.", "Toolbar ▸ Play"],
      ],
      check: "Each click increases the number on the label.",
      mistakes: [
        [
          "Press isn't in the list.",
          "Make the method public and drag the object with Counter into the slot.",
        ],
      ],
    },
    unreal: {
      name: "On Clicked",
      at: [
        ["Content Browser", "Add", "User Interface", "Widget Blueprint"],
        ["Details panel", "Events", "On Clicked"],
      ],
      panel: "Widget Designer and Graph",
      docs: UE("umg-ui-designer-quick-start-guide-in-unreal-engine"),
      steps: [
        [
          "Create a Widget Blueprint with a Button and a Text.",
          "Content Browser ▸ Add ▸ User Interface ▸ Widget Blueprint",
        ],
        [
          "Select the Button and click + next to On Clicked.",
          "Details panel ▸ Events ▸ On Clicked",
          {
            code: [
              "blueprint",
              'On Clicked (Button) → Set Text (Text = "Pressed")',
            ],
          },
        ],
        [
          "Add the widget to the viewport on BeginPlay.",
          "Level Blueprint ▸ Create Widget ▸ Add to Viewport",
        ],
        ["Play and click.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Clicking changes the text.",
      mistakes: [
        [
          "Mouse can't click.",
          "Set Show Mouse Cursor on the Player Controller.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "pressed signal",
      at: [
        ["Scene dock", "+", "Button"],
        ["Node dock", "Signals", "pressed", "Connect"],
      ],
      panel: "Scene dock and Node dock",
      docs: G + "getting_started/step_by_step/signals.html",
      steps: [
        [
          "Add a Button and a Label under a Control.",
          "Scene dock ▸ + ▸ Button",
        ],
        [
          "Select the Button and connect pressed to the root script.",
          "Node dock ▸ Signals ▸ pressed ▸ Connect",
          { see: "A green connection icon appears next to the function." },
        ],
        [
          "Change the label in the new function.",
          "Script editor",
          {
            code: [
              "gdscript",
              'var count := 0\n\nfunc _on_button_pressed():\n\tcount += 1\n\t$Label.text = "Pressed %d" % count',
            ],
          },
        ],
        ["Run and click.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Each press increases the number on the label.",
      mistakes: [
        [
          "Function never runs.",
          "The function name must match the one created by Connect.",
        ],
      ],
    },
    q: [
      "choice",
      "What does a signal do?",
      [
        "Tells other nodes that something happened",
        "Draws a sprite",
        "Saves the scene",
      ],
      0,
      "Signals announce events like pressed or body_entered.",
      2,
    ],
  },

  "godot-4-fundamentals-3": {
    task: "Move and jump with CharacterBody2D",
    goal: "Make the player jump when you press Space, and run with the arrow keys.",
    why: "Run and jump are the base of every platformer. move_and_slide handles slopes and floors for you.",
    result:
      "A player that runs, jumps only when on the floor and lands smoothly.",
    practice: [
      "Practise in Code Practice: Jump on command",
      "/code-lab?track=unity&exercise=unity-3",
    ],
    visual: {
      name: "Jump node",
      at: [addNode("On Key Pressed"), addNode("Jump")],
      panel: "Node list and Inspector",
      steps: [
        [
          "Add On Key Pressed and Jump, then connect them.",
          "Node ▸ Jump ▸ Add node",
        ],
        ["Set Jump height in the Inspector.", "Inspector ▸ Jump height"],
        [
          "Press Play and press Space.",
          "Create toolbar ▸ Play",
          { see: "The player jumps and lands." },
        ],
      ],
      code: ["nodes", "On Key Pressed (Space) → Jump (310)"],
      check: "Space makes the player jump.",
      mistakes: [["The jump is tiny.", "Increase Jump height."]],
    },
    unity: {
      name: "Rigidbody 2D",
      at: [
        ["Inspector", "Add Component", "Rigidbody 2D"],
        ["Inspector", "Add Component", "your Jump script"],
      ],
      panel: "Inspector",
      docs: U + "ScriptReference/Rigidbody2D.AddForce.html",
      steps: [
        ["Select Player with a Rigidbody 2D.", "Hierarchy ▸ Player"],
        [
          "Add a Jump script.",
          "Inspector ▸ Add Component ▸ Jump",
          {
            code: [
              "csharp",
              "using UnityEngine;\nusing UnityEngine.InputSystem;\n\npublic class Jump : MonoBehaviour\n{\n    [SerializeField] float force = 7f;\n    Rigidbody2D body;\n    void Awake() => body = GetComponent<Rigidbody2D>();\n    void Update()\n    {\n        bool grounded = Mathf.Abs(body.linearVelocity.y) < 0.01f;\n        if (grounded && Keyboard.current.spaceKey.wasPressedThisFrame)\n            body.AddForce(Vector2.up * force, ForceMode2D.Impulse);\n    }\n}",
            ],
          },
        ],
        ["Press Play and press Space.", "Toolbar ▸ Play"],
      ],
      check: "Space jumps once per press, not in mid-air.",
      mistakes: [["Infinite jumps.", "Only jump when grounded."]],
    },
    unreal: {
      name: "Jump",
      at: [
        ["Content Browser", "Add", "Input", "Input Action"],
        ["Event Graph", "Right-click", "Jump"],
      ],
      panel: "Event Graph",
      docs: UE("setting-up-character-movement"),
      steps: [
        [
          "Create IA_Jump (Digital) and map Space Bar in your mapping context.",
          "Content Browser ▸ Add ▸ Input ▸ Input Action",
        ],
        [
          "Call Jump on Started and Stop Jumping on Completed.",
          "Event Graph ▸ Right-click ▸ Jump",
          {
            code: [
              "blueprint",
              "IA_Jump (Started) → Jump\nIA_Jump (Completed) → Stop Jumping",
            ],
          },
        ],
        [
          "Set Jump Z Velocity on Character Movement.",
          "Components ▸ Character Movement ▸ Details ▸ Jump Z Velocity",
        ],
        ["Play and press Space.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The character jumps and lands.",
      mistakes: [
        ["No jump.", "Make sure IA_Jump is in the mapping context you added."],
      ],
    },
    godot: {
      name: "CharacterBody2D",
      at: [
        ["Scene dock", "Player", "Inspector", "Script"],
        ["Project", "Project Settings", "Input Map"],
      ],
      panel: "Script editor and Input Map",
      docs: G + "classes/class_characterbody2d.html",
      steps: [
        ["Open the Player script.", "Scene dock ▸ Player ▸ script icon"],
        [
          "Add the jump.",
          "Script editor",
          {
            code: [
              "gdscript",
              'extends CharacterBody2D\n\nconst SPEED = 300.0\nconst JUMP_VELOCITY = -400.0\n\nfunc _physics_process(delta):\n\tif not is_on_floor():\n\t\tvelocity += get_gravity() * delta\n\tif Input.is_action_just_pressed("ui_accept") and is_on_floor():\n\t\tvelocity.y = JUMP_VELOCITY\n\tvelocity.x = Input.get_axis("ui_left", "ui_right") * SPEED\n\tmove_and_slide()',
            ],
          },
        ],
        [
          "Run and press Space.",
          "Run bar ▸ Run Current Scene (F6)",
          { see: "The player jumps only from the floor." },
        ],
      ],
      check: "Space jumps only when the player is on the floor.",
      mistakes: [
        [
          "The player jumps down.",
          "In Godot 2D, up is negative Y; use a negative jump velocity.",
        ],
      ],
    },
    q: [
      "spot",
      "The Godot player can jump forever in the air. What's missing?",
      ["A check for is_on_floor()", "A Sprite2D", "A Label"],
      0,
      "Only allow the jump when is_on_floor() is true.",
      2,
      'if Input.is_action_just_pressed("ui_accept"):\n\tvelocity.y = JUMP_VELOCITY',
    ],
  },

  "2d-game-art-animation-1": {
    task: "Test a character silhouette",
    goal: "Fill your character in solid black and check it is still recognisable in the game.",
    why: "Players read shapes before details. A strong silhouette stays clear when the character is small or moving fast.",
    result:
      "A black-silhouette version of your sprite that you have tested in-game at real size.",
    visual: {
      name: "Assets panel",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets panel and scene preview",
      steps: [
        ["Open your project and pick your character.", "Create ▸ Assets"],
        ["Generate or place a dark version of the sprite.", "Create ▸ Assets"],
        ["Press Play and check it at game size.", "Create toolbar ▸ Play"],
      ],
      check: "You can tell what the character is from its outline alone.",
      mistakes: [
        ["Shapes merge.", "Make arms, weapon or ears stick out from the body."],
      ],
    },
    unity: {
      name: "Sprite Renderer Color",
      at: [
        ["Hierarchy", "Player"],
        ["Inspector", "Sprite Renderer", "Color"],
      ],
      panel: "Inspector",
      docs: U + "Manual/sprite/renderer/sprite-renderer-reference.html",
      steps: [
        ["Select the player.", "Hierarchy ▸ Player"],
        [
          "Set Sprite Renderer ▸ Color to black.",
          "Inspector ▸ Sprite Renderer ▸ Color",
        ],
        ["Press Play and view it at game size.", "Toolbar ▸ Play"],
        [
          "Set the colour back to white when done.",
          "Inspector ▸ Sprite Renderer ▸ Color",
        ],
      ],
      check: "The black shape is still readable in the Game view.",
      mistakes: [
        ["You only check zoomed in.", "Look in the Game view at real size."],
      ],
    },
    unreal: {
      name: "Paper2D Sprite",
      at: [
        [
          "Content Browser",
          "Right-click texture",
          "Sprite Actions",
          "Create Sprite",
        ],
        ["Details panel", "Sprite Color"],
      ],
      panel: "Content Browser and Details",
      docs: UE("paper-2d-overview-in-unreal-engine"),
      steps: [
        [
          "Create a sprite from your texture (Paper2D plugin).",
          "Content Browser ▸ Right-click texture ▸ Sprite Actions ▸ Create Sprite",
        ],
        [
          "Place it and set Sprite Color to black.",
          "Details panel ▸ Sprite Color",
        ],
        ["Play and check it at game size.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The outline is readable in play.",
      mistakes: [
        [
          "Sprite Actions is missing.",
          "Enable the Paper2D plugin in Edit ▸ Plugins.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Modulate",
      at: [
        ["Scene dock", "Sprite2D"],
        ["Inspector", "CanvasItem", "Visibility", "Modulate"],
      ],
      panel: "Inspector",
      docs: G + "classes/class_canvasitem.html",
      steps: [
        ["Select the Sprite2D.", "Scene dock ▸ Sprite2D"],
        [
          "Set Modulate to black.",
          "Inspector ▸ CanvasItem ▸ Visibility ▸ Modulate",
        ],
        ["Run and check it at game size.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The silhouette reads clearly.",
      mistakes: [
        [
          "You forget to reset Modulate.",
          "Set it back to white after the test.",
        ],
      ],
    },
    q: [
      "choice",
      "Why test a silhouette in solid black?",
      [
        "To check the shape is readable without colour or detail",
        "To save memory",
        "To make it load faster",
      ],
      0,
      "Readable shapes stay clear at small sizes and high speed.",
      2,
    ],
  },

  "2d-game-art-animation-2": {
    task: "Plan keyframes for a jump",
    goal: "Plan the key poses of a jump (anticipation, take-off, peak, landing) and set them as keyframes.",
    why: "Keyframes are the poses that tell the story. Getting them right first makes the in-betweens easy.",
    result: "A four-key jump animation that plays in the engine.",
    visual: {
      name: "Animation",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets panel",
      na: "Our editor has no keyframe timeline. Closest alternative: draw the four key poses on paper and test the timing by changing Jump height.",
      steps: [
        ["Sketch four poses: crouch, push, peak, land.", "Your notes"],
        ["Change Jump height and watch the timing.", "Inspector ▸ Jump height"],
        ["Press Play.", "Create toolbar ▸ Play"],
      ],
      check: "You can point to each pose's moment in the jump.",
      mistakes: [["No anticipation.", "Add a short crouch before take-off."]],
    },
    unity: {
      name: "Animation window",
      at: [
        ["Window", "Animation", "Animation"],
        ["Animation window", "Create"],
      ],
      panel: "Animation window",
      docs: U + "Manual/AnimationEditorGuide.html",
      steps: [
        [
          "Select the player and open the Animation window.",
          "Window ▸ Animation ▸ Animation",
        ],
        ["Click Create and save Jump.anim.", "Animation window ▸ Create"],
        [
          "Press Record, then set a sprite or transform at 0, 0.1, 0.3 and 0.5 s.",
          "Animation window ▸ Record",
        ],
        ["Press Play in the Animation window.", "Animation window ▸ Play"],
      ],
      check: "The four poses play in order.",
      mistakes: [
        ["Keys change everything.", "Turn off Record when you are done."],
      ],
    },
    unreal: {
      name: "Flipbook",
      at: [
        ["Content Browser", "Right-click sprites", "Create Flipbook"],
        ["Flipbook editor", "Keyframes"],
      ],
      panel: "Flipbook editor",
      docs: UE("paper-2d-flipbooks-in-unreal-engine"),
      steps: [
        [
          "Select the four pose sprites and create a Flipbook.",
          "Content Browser ▸ Right-click sprites ▸ Create Flipbook",
        ],
        [
          "Set Frames Run per keyframe for timing.",
          "Flipbook editor ▸ Details ▸ Keyframes",
        ],
        ["Preview in the Flipbook editor.", "Flipbook editor ▸ Viewport"],
      ],
      check: "The jump plays with clear key poses.",
      mistakes: [
        [
          "Frames in the wrong order.",
          "Reorder keyframes in the Details list.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "AnimationPlayer",
      at: [
        ["Scene dock", "+", "AnimationPlayer"],
        ["Bottom panel", "Animation", "New"],
      ],
      panel: "Animation panel",
      docs: G + "tutorials/animation/introduction.html",
      steps: [
        ["Add an AnimationPlayer.", "Scene dock ▸ + ▸ AnimationPlayer"],
        ["Create an animation named jump.", "Bottom panel ▸ Animation ▸ New"],
        [
          "Key the Sprite2D frame or position at four times (click the key icon in the Inspector).",
          "Inspector ▸ key icon",
        ],
        ["Play the animation.", "Animation panel ▸ Play"],
      ],
      code: ["gdscript", '$AnimationPlayer.play("jump")'],
      check: "The key poses play in order.",
      mistakes: [
        [
          "Keys aren't added.",
          "Select the AnimationPlayer first so the key icons appear.",
        ],
      ],
    },
    q: [
      "choice",
      "Which pose comes right before take-off?",
      ["Anticipation (a crouch)", "Landing", "Peak"],
      0,
      "Anticipation prepares the viewer for the movement.",
      1,
    ],
  },

  "2d-game-art-animation-3": {
    task: "Pack sprites into an atlas",
    goal: "Combine many small sprites into one sprite atlas so the game draws them efficiently.",
    why: "One atlas means fewer texture switches and draw calls, which keeps the frame rate steady on weaker devices.",
    result:
      "One atlas holding your character and item sprites, used in the game.",
    visual: {
      name: "Assets panel",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets panel",
      na: "Our editor packs its own assets automatically. Closest alternative: keep sprites the same size and style so they pack well when exported.",
      steps: [
        ["Open Assets and review your sprites.", "Create ▸ Assets"],
        ["Remove sprites you don't use.", "Create ▸ Assets"],
        ["Press Play to confirm nothing is missing.", "Create toolbar ▸ Play"],
      ],
      check: "Only the sprites you use remain.",
      mistakes: [["Unused art.", "Delete sprites the game doesn't show."]],
    },
    unity: {
      name: "Sprite Atlas",
      at: [
        ["Project", "Right-click", "Create", "2D", "Sprite Atlas"],
        ["Inspector", "Objects for Packing", "+"],
      ],
      panel: "Project and Inspector",
      docs: U + "Manual/sprite/atlas/atlas-landing.html",
      steps: [
        [
          "Create a Sprite Atlas.",
          "Project ▸ Right-click ▸ Create ▸ 2D ▸ Sprite Atlas",
        ],
        [
          "Add your sprite folder to Objects for Packing.",
          "Inspector ▸ Objects for Packing ▸ +",
        ],
        [
          "Click Pack Preview.",
          "Inspector ▸ Pack Preview",
          { see: "All sprites appear on one texture." },
        ],
        ["Press Play.", "Toolbar ▸ Play"],
      ],
      check: "The atlas preview shows all sprites on one texture.",
      mistakes: [
        [
          "Atlas not used.",
          "Set Edit ▸ Project Settings ▸ Editor ▸ Sprite Packer Mode to Sprite Atlas V2 - Enabled.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Extract Sprites",
      at: [
        [
          "Content Browser",
          "Right-click texture",
          "Sprite Actions",
          "Extract Sprites",
        ],
      ],
      panel: "Content Browser",
      docs: UE("paper-2d-sprites-in-unreal-engine"),
      steps: [
        ["Put all frames on one sprite-sheet texture.", "Your art tool"],
        [
          "Import it and extract sprites.",
          "Content Browser ▸ Right-click texture ▸ Sprite Actions ▸ Extract Sprites",
        ],
        [
          "Use the extracted sprites in a Flipbook.",
          "Content Browser ▸ Create Flipbook",
        ],
      ],
      check: "Many sprites come from one texture.",
      mistakes: [
        [
          "Blurry pixels.",
          "Right-click the texture ▸ Sprite Actions ▸ Apply Paper2D Texture Settings.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "AtlasTexture",
      at: [
        ["Inspector", "Texture", "New AtlasTexture"],
        ["Bottom panel", "SpriteFrames"],
      ],
      panel: "Inspector and SpriteFrames panel",
      docs: G + "classes/class_atlastexture.html",
      steps: [
        ["Put frames on one sprite sheet.", "Your art tool"],
        [
          "Add an AnimatedSprite2D and create New SpriteFrames.",
          "Inspector ▸ Sprite Frames ▸ New SpriteFrames",
        ],
        [
          "Use Add frames from sprite sheet.",
          "Bottom panel ▸ SpriteFrames ▸ grid icon",
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "All frames come from one sheet.",
      mistakes: [
        [
          "Frames cut wrong.",
          "Set the horizontal and vertical frame counts to match the sheet.",
        ],
      ],
    },
    q: [
      "choice",
      "Why pack sprites into an atlas?",
      [
        "Fewer texture switches, so drawing is faster",
        "It makes sprites larger",
        "It adds animation automatically",
      ],
      0,
      "One texture can be drawn in fewer batches.",
      1,
    ],
  },

  "2d-game-art-animation-4": {
    task: "Review animation in-engine",
    goal: "Play your animation in the real game and fix one timing or scale problem.",
    why: "Art that looks good in an art tool can feel wrong in motion. Reviewing it in the game shows its real speed, size and lighting.",
    result:
      "An animation that plays at the right speed and size in the game, with one fix noted.",
    visual: {
      name: "Play",
      at: [["Create", "Your project", "Play"]],
      panel: "Create toolbar and scene preview",
      steps: [
        ["Press Play and watch the character move.", "Create toolbar ▸ Play"],
        [
          "Change Move or Jump value if motion feels off.",
          "Inspector ▸ Move value",
        ],
        ["Play again and compare.", "Create toolbar ▸ Play"],
      ],
      check: "Motion and art feel in sync.",
      mistakes: [["Feet slide.", "Lower Move value to match the walk cycle."]],
    },
    unity: {
      name: "Animator",
      at: [
        ["Window", "Animation", "Animator"],
        ["Animation window", "Samples"],
      ],
      panel: "Animator and Animation windows",
      docs: U + "Manual/AnimatorControllers.html",
      steps: [
        ["Press Play and watch the Game view.", "Toolbar ▸ Play"],
        [
          "Adjust a clip's Speed in the Animator state.",
          "Window ▸ Animation ▸ Animator ▸ select state ▸ Speed",
        ],
        ["Play again.", "Toolbar ▸ Play"],
      ],
      check: "The animation speed matches the movement speed.",
      mistakes: [
        ["Edits in Play mode are lost.", "Stop Play mode before editing."],
      ],
    },
    unreal: {
      name: "Flipbook",
      at: [
        ["Content Browser", "Flipbook"],
        ["Details panel", "Frames Per Second"],
      ],
      panel: "Flipbook editor Details",
      steps: [
        ["Play and watch the character.", "Level Editor toolbar ▸ Play"],
        [
          "Change Frames Per Second in the Flipbook.",
          "Flipbook editor ▸ Details ▸ Frames Per Second",
        ],
        ["Play again.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The flipbook timing feels right in play.",
      mistakes: [
        ["Sprite too small.", "Check Pixels Per Unit on the sprites."],
      ],
      v: false,
    },
    godot: {
      name: "SpriteFrames speed",
      at: [["Bottom panel", "SpriteFrames", "Speed (FPS)"]],
      panel: "SpriteFrames panel",
      docs: G + "tutorials/2d/2d_sprite_animation.html",
      steps: [
        ["Run and watch the animation.", "Run bar ▸ Run Current Scene (F6)"],
        [
          "Change the animation's FPS.",
          "Bottom panel ▸ SpriteFrames ▸ Speed (FPS)",
        ],
        ["Run again.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Timing matches the movement.",
      mistakes: [
        ["Animation doesn't loop.", "Turn on Loop for the animation."],
      ],
    },
    q: [
      "truefalse",
      "True or false: if an animation looks right in the art tool, it will look right in the game.",
      ["True", "False"],
      1,
      "Speed, size and lighting in the game can change how it reads.",
      1,
    ],
  },

  "publishing-monetization-1": {
    task: "Prepare a store listing",
    goal: "Write a store listing: name, short description, 5 screenshots and a capsule image.",
    why: "Players decide in seconds. Clear screenshots and a one-line hook decide whether they click.",
    result:
      "A ready-to-upload listing with text and images at the store's sizes.",
    visual: {
      name: "Export to Web",
      at: [["Create", "Your project", "Export to Web"]],
      panel: "Create toolbar",
      steps: [
        [
          "Play your game and take 5 screenshots of real gameplay.",
          "Create toolbar ▸ Play",
        ],
        ["Write a one-line hook and a short description.", "Your notes"],
        [
          "Export a build to link from the listing.",
          "Create toolbar ▸ Export to Web",
        ],
      ],
      check: "Your listing shows the game in one line and 5 screenshots.",
      mistakes: [["Screenshots show menus.", "Show moments of play."]],
    },
    unity: {
      name: "Player Settings",
      at: [
        ["Edit", "Project Settings", "Player"],
        ["Window", "General", "Recorder"],
      ],
      panel: "Project Settings ▸ Player",
      docs: U + "Manual/class-PlayerSettings.html",
      steps: [
        [
          "Set Company Name, Product Name and Version.",
          "Edit ▸ Project Settings ▸ Player",
        ],
        ["Set the Default Icon.", "Edit ▸ Project Settings ▸ Player ▸ Icon"],
        ["Capture gameplay screenshots in the Game view.", "Toolbar ▸ Play"],
        ["Write the hook and description.", "Your notes"],
      ],
      code: ["csharp", 'ScreenCapture.CaptureScreenshot("shot1.png");'],
      check: "Name, icon and 5 screenshots are ready.",
      mistakes: [
        [
          "Wrong name in the build.",
          "Product Name sets the built game's name.",
        ],
      ],
    },
    unreal: {
      name: "Project Description",
      at: [
        ["Edit", "Project Settings", "Project", "Description"],
        ["Edit", "Project Settings", "Platforms", "Windows", "Game Icon"],
      ],
      panel: "Project Settings",
      docs: UE("packaging-your-project"),
      steps: [
        [
          "Fill in Project Name, Company and Version.",
          "Edit ▸ Project Settings ▸ Project ▸ Description",
        ],
        [
          "Set the game icon.",
          "Edit ▸ Project Settings ▸ Platforms ▸ Windows ▸ Game Icon",
        ],
        [
          "Take screenshots during Play (console: HighResShot 1).",
          "Level Editor toolbar ▸ Play",
        ],
        ["Write the hook and description.", "Your notes"],
      ],
      check: "Project info and screenshots are ready.",
      mistakes: [
        [
          "Screenshot folder unknown.",
          "HighResShot saves to Saved/Screenshots.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Application Config",
      at: [["Project", "Project Settings", "Application", "Config"]],
      panel: "Project Settings",
      docs: G + "tutorials/export/exporting_projects.html",
      steps: [
        [
          "Set Name, Description and Icon.",
          "Project ▸ Project Settings ▸ Application ▸ Config",
        ],
        ["Run and capture screenshots.", "Run bar ▸ Run Project (F5)"],
        ["Write the hook and description.", "Your notes"],
      ],
      code: [
        "gdscript",
        'get_viewport().get_texture().get_image().save_png("user://shot1.png")',
      ],
      check: "Name, icon and screenshots are ready.",
      mistakes: [
        ["Icon missing in export.", "Also set the icon in the export preset."],
      ],
    },
    q: [
      "choice",
      "What should store screenshots show?",
      [
        "Real moments of gameplay",
        "Only the title menu",
        "The settings screen",
      ],
      0,
      "Players want to see what they will do.",
      3,
    ],
  },

  "publishing-monetization-2": {
    task: "Plan a release",
    goal: "Make a release checklist with a date, a build version, and test steps.",
    why: "Releases fail on small things: a wrong version, a missing file. A checklist catches them.",
    result:
      "A dated checklist and a versioned build you tested from a clean install.",
    visual: {
      name: "Export to Web",
      at: [["Create", "Your project", "Export to Web"]],
      panel: "Create toolbar",
      steps: [
        ["Pick a date and version number.", "Your notes"],
        ["Export the build.", "Create toolbar ▸ Export to Web"],
        [
          "Open the exported game on another device and play it.",
          "Exported game-web.zip",
        ],
      ],
      check: "The build plays on another device.",
      mistakes: [
        [
          "Never tested the export.",
          "Always play the exported file before release.",
        ],
      ],
    },
    unity: {
      name: "Version",
      at: [
        ["Edit", "Project Settings", "Player", "Version"],
        ["File", "Build Profiles"],
      ],
      panel: "Project Settings and Build Profiles",
      steps: [
        [
          "Set the Version (e.g. 1.0.0).",
          "Edit ▸ Project Settings ▸ Player ▸ Version",
        ],
        ["Build the release.", "File ▸ Build Profiles ▸ Build"],
        ["Install it on a clean machine and test.", "Your checklist"],
      ],
      code: ["csharp", 'Debug.Log("Version " + Application.version);'],
      check: "The build shows the right version and runs on a clean machine.",
      mistakes: [
        [
          "Debug build released.",
          "Turn off Development Build before the final build.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Build Configuration",
      at: [
        ["Platforms", "Windows", "Shipping"],
        ["Platforms", "Windows", "Package Project"],
      ],
      panel: "Platforms menu",
      steps: [
        [
          "Set Project Version.",
          "Edit ▸ Project Settings ▸ Project ▸ Description ▸ Project Version",
        ],
        ["Choose Shipping configuration.", "Platforms ▸ Windows ▸ Shipping"],
        [
          "Package and test on a clean machine.",
          "Platforms ▸ Windows ▸ Package Project",
        ],
      ],
      check: "A Shipping build with the right version runs.",
      mistakes: [
        ["Development build shipped.", "Select Shipping before packaging."],
      ],
      v: false,
    },
    godot: {
      name: "Export preset",
      at: [
        ["Project", "Export…"],
        ["Project", "Project Settings", "Application", "Config", "Version"],
      ],
      panel: "Export dialog",
      steps: [
        [
          "Set the version.",
          "Project ▸ Project Settings ▸ Application ▸ Config ▸ Version",
        ],
        [
          "Export with Export With Debug unticked.",
          "Project ▸ Export… ▸ Export Project",
        ],
        ["Test on a clean machine.", "Your checklist"],
      ],
      check: "The release build runs with the right version.",
      mistakes: [["Debug export shipped.", "Untick Export With Debug."]],
      v: false,
    },
    q: [
      "choice",
      "What's the best final check before release?",
      [
        "Install and play the build on a clean machine",
        "Run it once in the editor",
        "Read the code again",
      ],
      0,
      "A clean install catches missing files.",
      3,
    ],
  },

  "publishing-monetization-3": {
    task: "Choose a pricing model",
    goal: "Choose premium, free with ads, or free with purchases, and set it up for one item.",
    why: "Pricing shapes design. A premium game sells the whole experience; free games must earn trust before asking for money.",
    result:
      "A written pricing choice with reasons and one priced item or store price.",
    visual: {
      name: "Pricing",
      at: [["Create", "Your project", "Export to Web"]],
      panel: "Create toolbar",
      na: "Our editor has no store or in-app purchase tools. Closest alternative: export to Web and set the price on your store page (e.g. itch.io).",
      steps: [
        ["Write your model and why.", "Your notes"],
        ["Export the build.", "Create toolbar ▸ Export to Web"],
        ["Set the price on your store page.", "Store dashboard"],
      ],
      check: "The price and model are clear to players.",
      mistakes: [["Price hidden.", "Show what players get for the price."]],
    },
    unity: {
      name: "In-App Purchasing",
      at: [
        ["Window", "Package Manager", "Unity Registry", "In-App Purchasing"],
      ],
      panel: "Package Manager",
      docs: "https://docs.unity.com/ugs/en-us/manual/iap/manual/overview",
      steps: [
        ["Write your model and why.", "Your notes"],
        [
          "If you sell items, install In-App Purchasing.",
          "Window ▸ Package Manager ▸ Unity Registry ▸ In-App Purchasing",
        ],
        ["Define one product ID that matches your store.", "IAP Catalog"],
      ],
      check: "One product is defined, or a premium price is set in the store.",
      mistakes: [
        [
          "IDs don't match.",
          "Use the exact product ID from the store dashboard.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Online Subsystem",
      at: [["Edit", "Plugins", "Online Platform"]],
      panel: "Plugins window",
      notes: "Unreal sells through each platform's online subsystem.",
      steps: [
        ["Write your model and why.", "Your notes"],
        [
          "Enable your store's Online Subsystem plugin.",
          "Edit ▸ Plugins ▸ Online Platform",
        ],
        ["Set the price on the store dashboard.", "Store dashboard"],
      ],
      check: "The store page shows your chosen price model.",
      mistakes: [
        [
          "Plugin wrong for store.",
          "Enable the subsystem for the platform you ship on.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Store plugin",
      at: [["AssetLib", "Search", "billing"]],
      panel: "AssetLib",
      na: "Godot has no built-in purchases. Closest alternative: an official store plugin (e.g. the Google Play Billing plugin) or a premium price on the store page.",
      steps: [
        ["Write your model and why.", "Your notes"],
        [
          "For in-app items, add your platform's billing plugin.",
          "AssetLib ▸ Search ▸ billing",
        ],
        ["Or set a premium price on the store page.", "Store dashboard"],
      ],
      check: "Your price model is set on the store.",
      mistakes: [["Mixing too many models.", "Pick one model to start."]],
    },
    q: [
      "choice",
      "In a free game with purchases, what must come first?",
      [
        "Earning the player's trust with a fun free experience",
        "Showing a purchase screen at launch",
        "Removing the tutorial",
      ],
      0,
      "Players buy when they already enjoy the game.",
      1,
    ],
  },

  "publishing-monetization-4": {
    task: "Support players after launch",
    goal: "Add a way for players to report bugs and include the game version in each report.",
    why: "Reports with a version number tell you which build has the bug. Quick replies keep players playing.",
    result:
      "An in-game Report a bug button that opens your support page with the version filled in.",
    visual: {
      name: "Button node",
      at: [addNode("Button"), addNode("Show Text")],
      panel: "Node list",
      steps: [
        [
          "Add a Button and Show Text with your support link.",
          "Node ▸ Button ▸ Add node",
        ],
        ["Write the version in the text.", "Inspector ▸ Node text or name"],
        ["Play and click.", "Create toolbar ▸ Play"],
      ],
      check: "Players can see where to report problems.",
      mistakes: [["No version.", "Include the version in the text."]],
    },
    unity: {
      name: "Application.OpenURL",
      at: [
        ["Hierarchy", "Right-click", "UI", "Button - TextMeshPro"],
        ["Inspector", "Button", "On Click ()"],
      ],
      panel: "Hierarchy and Inspector",
      docs: U + "ScriptReference/Application.OpenURL.html",
      steps: [
        [
          "Add a Report a bug button.",
          "Hierarchy ▸ Right-click ▸ UI ▸ Button - TextMeshPro",
        ],
        [
          "Open your support page with the version.",
          "Inspector ▸ Button ▸ On Click ()",
          {
            code: [
              "csharp",
              'public void Report() =>\n    Application.OpenURL("https://example.com/support?version=" + Application.version);',
            ],
          },
        ],
        ["Play and click it.", "Toolbar ▸ Play"],
      ],
      check: "The browser opens with the version in the address.",
      mistakes: [["Method missing in On Click.", "Make it public."]],
    },
    unreal: {
      name: "Launch URL",
      at: [
        ["Widget Blueprint", "Details panel", "On Clicked"],
        ["Event Graph", "Right-click", "Launch URL"],
      ],
      panel: "Widget Blueprint",
      steps: [
        [
          "Add a Report a bug button to a widget.",
          "Content Browser ▸ Add ▸ User Interface ▸ Widget Blueprint",
        ],
        [
          "On Clicked, call Launch URL.",
          "Event Graph ▸ Right-click ▸ Launch URL",
          {
            code: [
              "blueprint",
              'On Clicked → Launch URL ("https://example.com/support?version=" + Project Version)',
            ],
          },
        ],
        ["Play and click.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The support page opens.",
      mistakes: [["No version.", "Append the project version to the URL."]],
      v: false,
    },
    godot: {
      name: "OS.shell_open",
      at: [
        ["Scene dock", "+", "Button"],
        ["Node dock", "Signals", "pressed"],
      ],
      panel: "Scene dock and Node dock",
      docs: G + "classes/class_os.html",
      steps: [
        ["Add a Report a bug Button.", "Scene dock ▸ + ▸ Button"],
        [
          "Connect pressed and open the URL.",
          "Node dock ▸ Signals ▸ pressed ▸ Connect",
          {
            code: [
              "gdscript",
              'func _on_report_pressed():\n\tvar version = ProjectSettings.get_setting("application/config/version")\n\tOS.shell_open("https://example.com/support?version=%s" % version)',
            ],
          },
        ],
        ["Run and click.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The support page opens with the version.",
      mistakes: [["Version is empty.", "Set Application ▸ Config ▸ Version."]],
    },
    q: [
      "choice",
      "Why include the version in bug reports?",
      [
        "So you know which build has the bug",
        "To make the report longer",
        "Stores require it in every report",
      ],
      0,
      "The version tells you which build to test.",
      2,
    ],
  },
};

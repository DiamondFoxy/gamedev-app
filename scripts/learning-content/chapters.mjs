// Chapters: "Your first 2D game" (2d-1..8) and "Your first 3D game" (3d-1..8).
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

export const chapters = {
  "2d-1": {
    goal: "Write three player rules and build a loop that reads input, updates and draws every frame.",
    result:
      "A one-line loop and a running project where pressing a key changes what you see.",
    prompt: "What happens in one frame of a game loop?",
    distractor2: "Save the game, then quit",
    practice: ["Open Create", "/create"],
    visual: {
      name: "Play",
      at: [
        ["Create", "Platformer"],
        ["Create", "Your project", "Play"],
      ],
      panel: "Create toolbar",
      steps: [
        ["Open the Platformer template.", "Create ▸ Platformer"],
        ["Write three rules for the player.", "Your notes"],
        [
          "Press Play and press a key.",
          "Create toolbar ▸ Play",
          { see: "The scene changes every frame in response." },
        ],
      ],
      check: "Input changes the scene while it runs.",
      mistakes: [["Nothing reacts.", "Connect an event node to an action."]],
    },
    unity: {
      name: "Update()",
      at: [newScript, ["Inspector", "Add Component", "your script"]],
      panel: "Project and Inspector",
      docs: U + "Manual/execution-order.html",
      steps: [
        ["Create a script named Loop.", newScript.join(" ▸ ")],
        [
          "Print the frame count in Update.",
          "Code editor",
          {
            code: [
              "csharp",
              'void Update()\n{\n    Debug.Log("Frame " + Time.frameCount);\n}',
            ],
          },
        ],
        ["Attach it and Play.", "Toolbar ▸ Play"],
      ],
      check: "The Console logs a new frame every update.",
      mistakes: [["No log.", "Attach the script to an object in the scene."]],
    },
    unreal: {
      name: "Event Tick",
      at: [["Event Graph", "Event Tick"]],
      panel: "Event Graph",
      docs: UE("events-in-unreal-engine"),
      steps: [
        [
          "Open the Level Blueprint.",
          "Toolbar ▸ Blueprints ▸ Open Level Blueprint",
        ],
        [
          "From Event Tick, print Delta Seconds.",
          "Event Graph ▸ Event Tick",
          { code: ["blueprint", "Event Tick (Delta Seconds) → Print String"] },
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "A message prints every frame.",
      mistakes: [
        ["Screen floods.", "Untick Print to Screen and use the Output Log."],
      ],
    },
    godot: {
      name: "_process",
      at: [["Inspector", "Script", "New Script"]],
      panel: "Script editor",
      docs: G + "tutorials/scripting/idle_and_physics_processing.html",
      steps: [
        ["Attach a script to a node.", "Inspector ▸ Script ▸ New Script"],
        [
          "Print in _process.",
          "Script editor",
          {
            code: [
              "gdscript",
              "func _process(delta):\n\tprint(Engine.get_process_frames())",
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Output shows a new frame number every frame.",
      mistakes: [
        ["Nothing prints.", "Make sure the node is in the running scene."],
      ],
    },
  },
  "2d-2": {
    goal: "Draw a ground tile and place a player sprite above it at chosen coordinates.",
    result:
      "A ground and a player sprite in place, visible in the running game.",
    prompt: "What is the visible image of the player called?",
    distractor2: "The input map",
    practice: ["Open the Platformer template", "/create"],
    visual: {
      name: "Assets panel",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets panel and scene preview",
      steps: [
        ["Open a Platformer project.", "Create ▸ Platformer"],
        [
          "Drag a tile and a character into the scene.",
          "Create ▸ Assets ▸ drag into scene",
        ],
        ["Press Play.", "Create toolbar ▸ Play"],
      ],
      check: "Ground and player are visible.",
      mistakes: [
        ["Asset placed off-screen.", "Drop it inside the preview area."],
      ],
    },
    unity: {
      name: "Sprite Renderer",
      at: [
        ["Hierarchy", "Right-click", "2D Object", "Sprites", "Square"],
        ["Inspector", "Transform", "Position"],
      ],
      panel: "Hierarchy and Inspector",
      docs: U + "Manual/sprite/renderer/sprite-renderer-reference.html",
      steps: [
        [
          "Create a Square named Ground.",
          "Hierarchy ▸ Right-click ▸ 2D Object ▸ Sprites ▸ Square",
        ],
        [
          "Set its Position to (0, -2, 0) and Scale X to 10.",
          "Inspector ▸ Transform",
        ],
        [
          "Create a Player square at (0, 1, 0).",
          "Inspector ▸ Transform ▸ Position",
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "A wide ground and a player above it show in the Game view.",
      mistakes: [
        ["Sprite invisible.", "Keep Z at 0 and in front of the camera."],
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
        ["Details panel", "Transform", "Location"],
      ],
      panel: "Content Browser and Details",
      docs: UE("paper-2d-sprites-in-unreal-engine"),
      steps: [
        ["Import ground and player images.", "Content Browser ▸ Import"],
        [
          "Create sprites from them.",
          "Content Browser ▸ Right-click texture ▸ Sprite Actions ▸ Create Sprite",
        ],
        [
          "Drag both into the level and set their Location.",
          "Details panel ▸ Transform ▸ Location",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Both sprites are visible.",
      mistakes: [
        ["Sprite edge-on.", "View from the side (sprites face +Y by default)."],
      ],
      v: false,
    },
    godot: {
      name: "Sprite2D",
      at: [
        ["Scene dock", "+", "Sprite2D"],
        ["Inspector", "Node2D", "Transform", "Position"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "classes/class_sprite2d.html",
      steps: [
        [
          "Add a Sprite2D for the ground and one for the player.",
          "Scene dock ▸ + ▸ Sprite2D",
        ],
        ["Drag images into Texture.", "Inspector ▸ Texture"],
        ["Set Position for each.", "Inspector ▸ Node2D ▸ Transform ▸ Position"],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Both sprites are visible.",
      mistakes: [
        ["Off-screen.", "Godot 2D origin is top-left; Y grows downward."],
      ],
    },
  },
  "2d-3": {
    goal: "Move the player with speed × elapsed time so it travels the same distance at any frame rate.",
    result:
      "A player that moves the same distance per second at 30 or 144 FPS.",
    prompt: "How do you make movement the same at every frame rate?",
    distractor2: "Use a bigger sprite",
    practice: [
      "Practise in Code Practice: Move a 2D character",
      "/code-lab?track=unity&exercise=unity-1",
    ],
    visual: {
      name: "Move node",
      at: [addNode("Move")],
      panel: "Node list and Inspector",
      steps: [
        ["Add On Key Pressed → Move.", "Node ▸ Move ▸ Add node"],
        ["Set Move value to 4, then 8.", "Inspector ▸ Move value"],
        ["Play and compare distance in one second.", "Create toolbar ▸ Play"],
      ],
      check: "Doubling Move value doubles distance per second.",
      mistakes: [
        [
          "Uneven movement.",
          "Our editor already uses elapsed time; check nothing else moves the player.",
        ],
      ],
    },
    unity: {
      name: "Time.deltaTime",
      at: [newScript, ["Inspector", "your script", "Speed"]],
      panel: "Code editor and Inspector",
      docs: U + "ScriptReference/Time-deltaTime.html",
      steps: [
        ["Create a Mover script.", newScript.join(" ▸ ")],
        [
          "Multiply speed by Time.deltaTime.",
          "Code editor",
          {
            code: [
              "csharp",
              "[SerializeField] float speed = 3f;\nvoid Update()\n{\n    float x = (Keyboard.current.dKey.isPressed ? 1 : 0) - (Keyboard.current.aKey.isPressed ? 1 : 0);\n    transform.position += new Vector3(x * speed * Time.deltaTime, 0, 0);\n}",
            ],
          },
        ],
        ["Play and hold D for one second.", "Toolbar ▸ Play"],
      ],
      check: "The player moves about 3 units per second.",
      mistakes: [["Speed depends on FPS.", "Multiply by Time.deltaTime."]],
    },
    unreal: {
      name: "Delta Seconds",
      at: [
        ["Event Graph", "Event Tick"],
        ["Event Graph", "Right-click", "Add Actor World Offset"],
      ],
      panel: "Event Graph",
      steps: [
        [
          "From Event Tick, multiply Speed × Delta Seconds.",
          "Event Graph ▸ Event Tick",
        ],
        [
          "Feed it into Add Actor World Offset.",
          "Event Graph ▸ Right-click ▸ Add Actor World Offset",
          {
            code: [
              "blueprint",
              "Event Tick (Delta Seconds) → Add Actor World Offset (X = Speed × Delta Seconds)",
            ],
          },
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Speed is the same with t.MaxFPS 30 and 120.",
      mistakes: [["Uses a fixed number.", "Always multiply by Delta Seconds."]],
    },
    godot: {
      name: "delta",
      at: [["Script editor"], ["Inspector", "Script", "New Script"]],
      panel: "Script editor",
      docs: G + "tutorials/scripting/idle_and_physics_processing.html",
      steps: [
        ["Attach a script to the player.", "Inspector ▸ Script ▸ New Script"],
        [
          "Multiply by delta.",
          "Script editor",
          {
            code: [
              "gdscript",
              '@export var speed := 200.0\nfunc _process(delta):\n\tposition.x += Input.get_axis("ui_left", "ui_right") * speed * delta',
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Movement speed is steady.",
      mistakes: [["Jittery.", "Multiply by delta."]],
    },
  },
  "2d-4": {
    goal: "Add a collider to the ground and the player so the player stops on the ground.",
    result: "A player that lands on solid ground instead of falling through.",
    prompt: "What makes the ground solid?",
    distractor2: "The ground's colour",
    practice: ["Open the Platformer template", "/create"],
    visual: {
      name: "Collider node",
      at: [addNode("Collider")],
      panel: "Node list",
      steps: [
        ["Open a Platformer project.", "Create ▸ Platformer"],
        ["Add Gravity and Collider nodes.", "Node ▸ Collider ▸ Add node"],
        [
          "Press Play.",
          "Create toolbar ▸ Play",
          { see: "The player lands on the platform." },
        ],
      ],
      check: "The player lands on the platform instead of falling through it.",
      mistakes: [["Falls through.", "Add the Collider node."]],
    },
    unity: {
      name: "Box Collider 2D",
      at: [["Inspector", "Add Component", "Box Collider 2D"]],
      panel: "Inspector",
      docs:
        U +
        "Manual/2d-physics/collider/box-collider/box-collider-2d-reference.html",
      steps: [
        [
          "Select Ground; add Box Collider 2D.",
          "Inspector ▸ Add Component ▸ Box Collider 2D",
        ],
        [
          "Leave Is Trigger unchecked.",
          "Inspector ▸ Box Collider 2D ▸ Is Trigger",
        ],
        [
          "Give Player a Box Collider 2D and a Rigidbody 2D.",
          "Inspector ▸ Add Component ▸ Rigidbody 2D",
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      code: ["csharp", "GetComponent<BoxCollider2D>().isTrigger = false;"],
      check: "The player stops falling when its collider reaches the ground.",
      mistakes: [
        [
          "Falls through.",
          "Use 2D colliders on both objects and keep Is Trigger off.",
        ],
      ],
    },
    unreal: {
      name: "Box Collision",
      at: [
        ["Actor Blueprint", "Components", "Add", "Box Collision"],
        ["Details panel", "Collision", "Collision Presets", "BlockAll"],
      ],
      panel: "Components and Details",
      docs: UE("collision-in-unreal-engine---overview"),
      steps: [
        [
          "Open the platform Actor Blueprint.",
          "Content Browser ▸ double-click",
        ],
        [
          "Add a Box Collision and fit it to the mesh.",
          "Components ▸ Add ▸ Box Collision",
        ],
        [
          "Set Collision Presets to BlockAll.",
          "Details panel ▸ Collision ▸ Collision Presets",
        ],
        ["Play with a character.", "Level Editor toolbar ▸ Play"],
      ],
      code: [
        "blueprint",
        "Box Collision → Set Collision Profile Name (BlockAll)",
      ],
      check: "The character stops on the box instead of passing through.",
      mistakes: [
        ["Overlap instead of block.", "Use a blocking preset for ground."],
      ],
      v: false,
    },
    godot: {
      name: "CollisionShape2D",
      at: [
        ["Scene dock", "StaticBody2D", "+", "CollisionShape2D"],
        ["Inspector", "Shape", "New RectangleShape2D"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "classes/class_collisionshape2d.html",
      steps: [
        [
          "Add a StaticBody2D for the platform.",
          "Scene dock ▸ + ▸ StaticBody2D",
        ],
        [
          "Add a CollisionShape2D child.",
          "Scene dock ▸ StaticBody2D ▸ + ▸ CollisionShape2D",
        ],
        [
          "Set Shape to New RectangleShape2D and resize it.",
          "Inspector ▸ Shape ▸ New RectangleShape2D",
        ],
        ["Run with a moving body.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The moving body stops at the platform.",
      mistakes: [["Shape missing.", "Assign a Shape resource."]],
    },
  },
  "2d-5": {
    goal: "Collect a coin that adds one point once, then disappears.",
    result: "A score that goes up by exactly one per coin.",
    prompt: "How do you stop a coin from being counted twice?",
    distractor2: "Make the coin bigger",
    practice: [
      "Practise in Code Practice: Collect a coin",
      "/code-lab?track=unity&exercise=unity-2",
    ],
    visual: {
      name: "Add Score node",
      at: [addNode("On Collision"), addNode("Add Score")],
      panel: "Node list",
      steps: [
        [
          "Add On Collision → Add Score and On Collision → Destroy.",
          "Node ▸ Add Score ▸ Add node",
        ],
        ["Add a Score Label.", "Node ▸ Score Label ▸ Add node"],
        ["Play and collect a coin.", "Create toolbar ▸ Play"],
      ],
      check: "Score +1 per coin; coin disappears.",
      mistakes: [["Score keeps rising.", "Connect Destroy."]],
    },
    unity: {
      name: "OnTriggerEnter2D",
      at: [["Inspector", "Circle Collider 2D", "Is Trigger"], newScript],
      panel: "Inspector and Code editor",
      docs: U + "ScriptReference/MonoBehaviour.OnTriggerEnter2D.html",
      steps: [
        [
          "Give the coin a trigger collider.",
          "Inspector ▸ Circle Collider 2D ▸ Is Trigger",
        ],
        [
          "Add score once and destroy.",
          "Code editor",
          {
            code: [
              "csharp",
              'bool collected;\nvoid OnTriggerEnter2D(Collider2D other)\n{\n    if (collected || !other.CompareTag("Player")) return;\n    collected = true;\n    Score.Add(1);\n    Destroy(gameObject);\n}',
            ],
          },
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "Score rises by one per coin.",
      mistakes: [["Never triggers.", "The player needs a Rigidbody 2D."]],
    },
    unreal: {
      name: "On Component Begin Overlap",
      at: [["Details panel", "Events", "On Component Begin Overlap"]],
      panel: "Details panel and Event Graph",
      steps: [
        [
          "Select the coin's collision; add On Component Begin Overlap.",
          "Details panel ▸ Events ▸ On Component Begin Overlap",
        ],
        [
          "Add score and Destroy Actor.",
          "Event Graph",
          {
            code: [
              "blueprint",
              "On Component Begin Overlap → Cast To BP_Player → Add Score (+1) → Destroy Actor",
            ],
          },
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Score +1 per coin.",
      mistakes: [["No overlap.", "Enable Generate Overlap Events on both."]],
    },
    godot: {
      name: "body_entered",
      at: [["Node dock", "Signals", "body_entered"]],
      panel: "Node dock",
      steps: [
        [
          "Connect the coin Area2D's body_entered.",
          "Node dock ▸ Signals ▸ body_entered ▸ Connect",
        ],
        [
          "Add score and free.",
          "Script editor",
          {
            code: [
              "gdscript",
              'func _on_body_entered(body):\n\tif body.is_in_group("player"):\n\t\tGame.score += 1\n\t\tqueue_free()',
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Score +1 per coin.",
      mistakes: [["Signal not firing.", "Check collision layers and masks."]],
    },
  },
  "2d-6": {
    goal: "Make an enemy patrol between two points and turn around at each end.",
    result: "An enemy walking back and forth between two markers.",
    prompt: "What should the enemy do at the edge of its patrol?",
    distractor2: "Stop forever",
    visual: {
      name: "Bounce node",
      at: [addNode("Bounce"), addNode("Move")],
      panel: "Node list",
      steps: [
        ["Add Move and Bounce to the enemy logic.", "Node ▸ Bounce ▸ Add node"],
        [
          "Connect On Start → Move and On Collision → Bounce.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "The enemy reverses at walls.",
      mistakes: [["Walks off.", "Place walls at both ends."]],
    },
    unity: {
      name: "Patrol script",
      at: [newScript],
      panel: "Code editor",
      steps: [
        ["Create a Patrol script.", newScript.join(" ▸ ")],
        [
          "Reverse at the edges.",
          "Code editor",
          {
            code: [
              "csharp",
              "[SerializeField] float left = -3, right = 3, speed = 2;\nint dir = 1;\nvoid Update()\n{\n    transform.position += Vector3.right * dir * speed * Time.deltaTime;\n    if (transform.position.x <= left || transform.position.x >= right) dir *= -1;\n}",
            ],
          },
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "The enemy turns at each edge.",
      mistakes: [["Stuck flipping.", "Clamp the position after reversing."]],
    },
    unreal: {
      name: "Branch on distance",
      at: [
        ["Event Graph", "Event Tick"],
        ["Event Graph", "Right-click", "Branch"],
      ],
      panel: "Event Graph",
      steps: [
        [
          "On Tick, add Direction × Speed × Delta Seconds to location.",
          "Event Graph ▸ Event Tick",
        ],
        [
          "Branch when X ≤ Left or ≥ Right; flip Direction.",
          "Event Graph ▸ Right-click ▸ Branch",
          {
            code: [
              "blueprint",
              "Branch (X ≤ Left OR X ≥ Right) → Set Direction (Direction × −1)",
            ],
          },
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The enemy patrols.",
      mistakes: [
        [
          "Jitters at edge.",
          "Set position back inside the range when flipping.",
        ],
      ],
    },
    godot: {
      name: "Patrol script",
      at: [["Script editor"]],
      panel: "Script editor",
      steps: [
        ["Attach a script to the enemy.", "Inspector ▸ Script ▸ New Script"],
        [
          "Reverse at the edges.",
          "Script editor",
          {
            code: [
              "gdscript",
              "@export var left := 100.0\n@export var right := 400.0\nvar dir := 1\nfunc _process(delta):\n\tposition.x += dir * 100 * delta\n\tif position.x <= left or position.x >= right:\n\t\tdir *= -1",
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The enemy patrols.",
      mistakes: [["Never turns.", "Check left < right."]],
    },
  },
  "2d-7": {
    goal: "Play a sound when a coin is collected and show the score on screen.",
    result: "A pickup sound and an on-screen score that updates.",
    prompt: "When should the pickup sound play?",
    distractor2: "Only at game start",
    visual: {
      name: "Score Label node",
      at: [addNode("Score Label"), addNode("Play Sound")],
      panel: "Node list",
      steps: [
        ["Add Score Label.", "Node ▸ Score Label ▸ Add node"],
        ["Connect On Collision → Play Sound.", "Node ▸ Play Sound ▸ Add node"],
        ["Play and collect.", "Create toolbar ▸ Play"],
      ],
      check: "Sound plays and score updates.",
      mistakes: [["Sound repeats.", "Only trigger from the collision event."]],
    },
    unity: {
      name: "TextMeshPro",
      at: [
        ["Hierarchy", "Right-click", "UI", "Text - TextMeshPro"],
        ["Inspector", "Add Component", "Audio Source"],
      ],
      panel: "Hierarchy and Inspector",
      steps: [
        [
          "Create a score text.",
          "Hierarchy ▸ Right-click ▸ UI ▸ Text - TextMeshPro",
        ],
        [
          "Update it and play a sound on pickup.",
          "Code editor",
          {
            code: [
              "csharp",
              'scoreText.text = $"Score: {score}";\nAudioSource.PlayClipAtPoint(pickup, transform.position);',
            ],
          },
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "Score text updates with a sound.",
      mistakes: [["TMP Importer prompt.", "Click Import TMP Essentials."]],
    },
    unreal: {
      name: "Widget Blueprint",
      at: [
        ["Content Browser", "Add", "User Interface", "Widget Blueprint"],
        ["Event Graph", "Right-click", "Play Sound 2D"],
      ],
      panel: "Content Browser and Event Graph",
      steps: [
        [
          "Create a HUD widget with a score Text.",
          "Content Browser ▸ Add ▸ User Interface ▸ Widget Blueprint",
        ],
        ["Bind the text to Score.", "Widget Designer ▸ Text ▸ Bind"],
        [
          "Play Sound 2D on pickup.",
          "Event Graph ▸ Right-click ▸ Play Sound 2D",
        ],
      ],
      check: "Score shows and the sound plays.",
      mistakes: [
        ["HUD not visible.", "Create Widget → Add to Viewport on BeginPlay."],
      ],
    },
    godot: {
      name: "Label",
      at: [
        ["Scene dock", "+", "CanvasLayer"],
        ["Scene dock", "+", "Label"],
      ],
      panel: "Scene dock",
      steps: [
        ["Add a CanvasLayer with a Label.", "Scene dock ▸ + ▸ CanvasLayer"],
        [
          "Update it and play a sound on pickup.",
          "Script editor",
          {
            code: [
              "gdscript",
              '$HUD/Label.text = "Score: %d" % score\n$PickupSound.play()',
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Score and sound work.",
      mistakes: [["Label moves with the camera.", "Put it in a CanvasLayer."]],
    },
  },
  "2d-8": {
    goal: "End the game with a win screen at the target score and a lose screen at 0 health.",
    result: "Clear win and lose screens with a restart button.",
    prompt: "What triggers the win state?",
    distractor2: "Pressing Escape",
    visual: {
      name: "Game Over Screen node",
      at: [addNode("Game Over Screen"), addNode("Compare")],
      panel: "Node list",
      steps: [
        [
          "Add Compare (score ≥ 10) → If → Game Over Screen (You win!).",
          "Node ▸ Game Over Screen ▸ Add node",
        ],
        ["Set the message.", "Inspector ▸ Node text or name"],
        ["Play to 10 points.", "Create toolbar ▸ Play"],
      ],
      check: "The win screen appears at 10.",
      mistakes: [["Shows at start.", "Check the Compare direction."]],
    },
    unity: {
      name: "SceneManager",
      at: [["File", "Build Profiles", "Scene List"], newScript],
      panel: "Build Profiles and Code editor",
      docs: U + "ScriptReference/SceneManagement.SceneManager.LoadScene.html",
      steps: [
        [
          "Create Win and Lose scenes and add them to the Scene List.",
          "File ▸ Build Profiles ▸ Scene List",
        ],
        [
          "Load them on the condition.",
          "Code editor",
          {
            code: [
              "csharp",
              'if (score >= target) SceneManager.LoadScene("Win");\nelse if (health <= 0) SceneManager.LoadScene("Lose");',
            ],
          },
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "The right end screen appears.",
      mistakes: [["Scene not loaded.", "Add it to the Scene List."]],
      v: false,
    },
    unreal: {
      name: "Open Level",
      at: [["Event Graph", "Right-click", "Open Level (by Name)"]],
      panel: "Event Graph",
      steps: [
        ["Create Win and Lose levels.", "File ▸ New Level"],
        [
          "Branch on the condition and Open Level.",
          "Event Graph ▸ Right-click ▸ Open Level (by Name)",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The end level opens.",
      mistakes: [["Wrong level name.", "Use the exact asset name."]],
    },
    godot: {
      name: "change_scene_to_file",
      at: [["Script editor"]],
      panel: "Script editor",
      steps: [
        ["Create win.tscn and lose.tscn.", "Scene ▸ New Scene"],
        [
          "Change scene on the condition.",
          "Script editor",
          {
            code: [
              "gdscript",
              'if score >= target:\n\tget_tree().change_scene_to_file("res://win.tscn")',
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Project (F5)"],
      ],
      check: "The end screen appears.",
      mistakes: [["Path wrong.", "Copy the path from the FileSystem dock."]],
    },
  },
  "3d-1": {
    goal: "Place a camera looking at a cube and identify the X, Y and Z axes.",
    result: "A 3D scene where you can name each axis on screen.",
    prompt: "How many coordinates does a 3D position have?",
    distractor2: "Only Z",
    visual: {
      name: "3D",
      at: [["Create", "Platformer"]],
      panel: "Create",
      na: "Our editor is 2D (X and Y). Closest alternative: plan depth (Z) on paper while using X and Y in the Platformer.",
      steps: [
        ["Open a Platformer project.", "Create ▸ Platformer"],
        ["Note X (left/right) and Y (up/down) as you move.", "Scene preview"],
        ["Sketch where Z (depth) would go.", "Your notes"],
      ],
      check: "You can name all three axes.",
      mistakes: [
        ["Mixing Y and Z.", "Y is up in Unity and Godot; Z is up in Unreal."],
      ],
    },
    unity: {
      name: "Main Camera",
      at: [
        ["Hierarchy", "Right-click", "3D Object", "Cube"],
        ["Hierarchy", "Main Camera", "Inspector", "Transform"],
      ],
      panel: "Hierarchy and Inspector",
      steps: [
        [
          "Create a 3D project (Universal 3D) and add a Cube.",
          "Hierarchy ▸ Right-click ▸ 3D Object ▸ Cube",
        ],
        [
          "Set the camera to (0, 3, -8) looking at the cube.",
          "Hierarchy ▸ Main Camera ▸ Inspector ▸ Transform",
        ],
        [
          "Use the Scene gizmo to see X (red), Y (green), Z (blue).",
          "Scene view ▸ gizmo",
        ],
      ],
      check: "The Game view shows the cube; you can name the axes.",
      mistakes: [
        [
          "Cube not visible.",
          "The camera looks along +Z; put the cube in front.",
        ],
      ],
    },
    unreal: {
      name: "Camera Actor",
      at: [
        [
          "Quickly Add to the Project",
          "Place Actors",
          "All Classes",
          "Camera Actor",
        ],
      ],
      panel: "Place Actors and Details",
      steps: [
        [
          "Place a Cube and a Camera Actor.",
          "Quickly Add to the Project ▸ Place Actors ▸ All Classes ▸ Camera Actor",
        ],
        [
          "Pilot the camera to frame the cube.",
          "Viewport ▸ Right-click camera ▸ Pilot",
        ],
        ["Read X (red), Y (green), Z (blue, up).", "Viewport ▸ axis gizmo"],
      ],
      check: "You can name the axes; Z is up in Unreal.",
      mistakes: [["Assuming Y is up.", "Unreal uses Z up."]],
      v: false,
    },
    godot: {
      name: "Camera3D",
      at: [
        ["Scene dock", "+", "Camera3D"],
        ["Scene dock", "+", "MeshInstance3D"],
      ],
      panel: "Scene dock and Inspector",
      steps: [
        [
          "Add a MeshInstance3D (BoxMesh) and a Camera3D.",
          "Scene dock ▸ + ▸ Camera3D",
        ],
        [
          "Position the camera at (0, 3, 8) looking at the box.",
          "Inspector ▸ Transform",
        ],
        ["Use Preview in the viewport.", "3D viewport ▸ Preview"],
      ],
      check: "The camera shows the box.",
      mistakes: [
        ["Black screen.", "Add a DirectionalLight3D or WorldEnvironment."],
      ],
    },
  },
  "3d-2": {
    goal: "Give the floor and a pickup different shapes and materials.",
    result: "A blue floor and a gold pickup, each with its own material.",
    prompt: "What controls how a surface looks?",
    distractor2: "The collider",
    visual: {
      name: "Assets",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets panel",
      na: "Our editor has no 3D materials. Closest alternative: choose differently coloured tiles and items in Assets.",
      steps: [
        ["Pick a floor tile and an item.", "Create ▸ Assets"],
        ["Make them clearly different colours.", "Create ▸ Assets"],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "Floor and pickup look different.",
      mistakes: [["Similar colours.", "Use contrasting colours."]],
    },
    unity: {
      name: "Material",
      at: [
        ["Project", "Right-click", "Create", "Material"],
        ["Inspector", "Base Map"],
      ],
      panel: "Project and Inspector",
      docs: U + "Manual/Materials.html",
      steps: [
        ["Create two materials.", "Project ▸ Right-click ▸ Create ▸ Material"],
        ["Set Base Map colour to blue and gold.", "Inspector ▸ Base Map"],
        ["Drag each onto its object.", "Scene view"],
      ],
      check: "Floor is blue; pickup is gold.",
      mistakes: [["Pink material.", "Use URP/Lit materials in a URP project."]],
    },
    unreal: {
      name: "Material",
      at: [
        ["Content Browser", "Add", "Material"],
        ["Details panel", "Materials", "Element 0"],
      ],
      panel: "Content Browser and Details",
      steps: [
        [
          "Create two materials with a Constant3Vector → Base Color.",
          "Content Browser ▸ Add ▸ Material",
        ],
        ["Assign them.", "Details panel ▸ Materials ▸ Element 0"],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Different colours.",
      mistakes: [["Changes not visible.", "Apply and Save the material."]],
    },
    godot: {
      name: "StandardMaterial3D",
      at: [
        ["Inspector", "Surface Material Override", "New StandardMaterial3D"],
      ],
      panel: "Inspector",
      docs: G + "tutorials/3d/standard_material_3d.html",
      steps: [
        ["Select the floor mesh.", "Scene dock ▸ MeshInstance3D"],
        [
          "Add a New StandardMaterial3D and set Albedo Color.",
          "Inspector ▸ Surface Material Override ▸ New StandardMaterial3D",
        ],
        ["Repeat for the pickup.", "Inspector"],
      ],
      check: "Different colours.",
      mistakes: [
        ["Shared material changes both.", "Make Unique before editing."],
      ],
    },
  },
  "3d-3": {
    goal: "Turn WASD into movement and normalise the direction so diagonals aren't faster.",
    result: "A player that moves at the same speed in every direction.",
    prompt: "How do you stop diagonal movement being faster?",
    distractor2: "Lower the frame rate",
    practice: [
      "Practise in Code Practice: Apply a movement vector",
      "/code-lab?track=unreal&exercise=unreal-3",
    ],
    visual: {
      name: "Move node",
      at: [["Create", "Top-down collector"], addNode("Move")],
      panel: "Create and Inspector",
      steps: [
        ["Open Top-down collector.", "Create ▸ Top-down collector"],
        ["Set Move value.", "Inspector ▸ Move value"],
        ["Play and compare diagonal vs straight.", "Create toolbar ▸ Play"],
      ],
      check: "Diagonal speed matches straight speed.",
      mistakes: [
        ["Diagonal faster.", "Report it: movement should be normalised."],
      ],
    },
    unity: {
      name: "Vector3.normalized",
      at: [newScript],
      panel: "Code editor",
      docs: U + "ScriptReference/Vector3-normalized.html",
      steps: [
        ["Read WASD into a direction.", "Code editor"],
        [
          "Normalise before moving.",
          "Code editor",
          {
            code: [
              "csharp",
              "Vector3 dir = new Vector3(x, 0, z);\nif (dir.sqrMagnitude > 1) dir.Normalize();\ncontroller.Move(dir * speed * Time.deltaTime);",
            ],
          },
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "Same speed diagonally.",
      mistakes: [["Normalising zero.", "Only normalise when length > 1."]],
    },
    unreal: {
      name: "Add Movement Input",
      at: [["Event Graph", "Right-click", "Add Movement Input"]],
      panel: "Event Graph",
      steps: [
        [
          "Feed IA_Move X and Y into two Add Movement Input calls.",
          "Event Graph ▸ Right-click ▸ Add Movement Input",
        ],
        [
          "Character Movement clamps input to length 1.",
          "Components ▸ Character Movement",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Same speed diagonally.",
      mistakes: [
        [
          "Using Add Actor World Offset.",
          "Use Add Movement Input for characters.",
        ],
      ],
    },
    godot: {
      name: "Input.get_vector",
      at: [["Script editor"]],
      panel: "Script editor",
      docs: G + "classes/class_input.html#class-input-method-get-vector",
      steps: [
        [
          "Use get_vector (it limits length to 1).",
          "Script editor",
          {
            code: [
              "gdscript",
              'var input := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")\nvelocity = Vector3(input.x, velocity.y, input.y) * SPEED',
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Same speed diagonally.",
      mistakes: [
        [
          "Using two get_axis calls.",
          "get_vector handles the diagonal for you.",
        ],
      ],
    },
  },
  "3d-4": {
    goal: "Drop an object with and without a floor collider and compare the results.",
    result: "One object that lands on the floor, one that falls forever.",
    prompt: "What stops a falling object at the floor?",
    distractor2: "A brighter light",
    visual: {
      name: "Gravity node",
      at: [addNode("Gravity"), addNode("Collider")],
      panel: "Node list",
      steps: [
        ["Add Gravity.", "Node ▸ Gravity ▸ Add node"],
        ["Play without Collider, then with.", "Create toolbar ▸ Play"],
        ["Compare.", "Your notes"],
      ],
      check: "With Collider, the player lands.",
      mistakes: [["No difference.", "Make sure Gravity is connected."]],
    },
    unity: {
      name: "Rigidbody",
      at: [
        ["Inspector", "Add Component", "Rigidbody"],
        ["Inspector", "Box Collider"],
      ],
      panel: "Inspector",
      docs: U + "Manual/class-Rigidbody.html",
      steps: [
        [
          "Add a Rigidbody to a Sphere above the floor.",
          "Inspector ▸ Add Component ▸ Rigidbody",
        ],
        ["Play with the floor's Box Collider on.", "Toolbar ▸ Play"],
        [
          "Disable the floor collider and play again.",
          "Inspector ▸ Box Collider ▸ checkbox",
        ],
      ],
      check: "It lands with the collider and falls through without.",
      mistakes: [["Sphere doesn't fall.", "Untick Is Kinematic."]],
    },
    unreal: {
      name: "Simulate Physics",
      at: [
        ["Details panel", "Physics", "Simulate Physics"],
        ["Details panel", "Collision", "Collision Presets"],
      ],
      panel: "Details panel",
      steps: [
        [
          "Place a Sphere; tick Simulate Physics.",
          "Details panel ▸ Physics ▸ Simulate Physics",
        ],
        ["Play with the floor set to BlockAll.", "Level Editor toolbar ▸ Play"],
        [
          "Set the floor to NoCollision and compare.",
          "Details panel ▸ Collision ▸ Collision Presets",
        ],
      ],
      check: "Lands with collision; falls without.",
      mistakes: [["Mobility Static.", "Set the sphere's Mobility to Movable."]],
    },
    godot: {
      name: "RigidBody3D",
      at: [
        ["Scene dock", "+", "RigidBody3D"],
        ["Scene dock", "+", "CollisionShape3D"],
      ],
      panel: "Scene dock",
      steps: [
        [
          "Add a RigidBody3D with a mesh and CollisionShape3D.",
          "Scene dock ▸ + ▸ RigidBody3D",
        ],
        ["Run with a StaticBody3D floor.", "Run bar ▸ Run Current Scene (F6)"],
        [
          "Disable the floor's shape and compare.",
          "Inspector ▸ CollisionShape3D ▸ Disabled",
        ],
      ],
      check: "Lands with collision; falls without.",
      mistakes: [["Body sleeps.", "Untick Sleeping."]],
    },
  },
  "3d-5": {
    goal: "Make a pickup trigger that counts without blocking the player.",
    result: "Pickups you walk through that increase a counter.",
    prompt: "Which collider type counts a pickup without blocking?",
    distractor2: "A camera",
    visual: {
      name: "On Collision node",
      at: [["Create", "Top-down collector"], addNode("On Collision")],
      panel: "Create and Node list",
      steps: [
        ["Open Top-down collector.", "Create ▸ Top-down collector"],
        [
          "Wire On Collision → Add Score and Destroy.",
          "Node ▸ On Collision ▸ Add node",
        ],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "Items count and disappear.",
      mistakes: [["Counts twice.", "Destroy on pickup."]],
    },
    unity: {
      name: "Is Trigger",
      at: [["Inspector", "Sphere Collider", "Is Trigger"]],
      panel: "Inspector",
      steps: [
        [
          "Tick Is Trigger on the pickup.",
          "Inspector ▸ Sphere Collider ▸ Is Trigger",
        ],
        [
          "Use OnTriggerEnter.",
          "Code editor",
          {
            code: [
              "csharp",
              'void OnTriggerEnter(Collider other)\n{\n    if (!other.CompareTag("Player")) return;\n    Pickups.collected++;\n    Destroy(gameObject);\n}',
            ],
          },
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "You walk through and the count rises.",
      mistakes: [
        [
          "No event.",
          "One of the two needs a Rigidbody or CharacterController.",
        ],
      ],
    },
    unreal: {
      name: "OverlapAllDynamic",
      at: [
        [
          "Details panel",
          "Collision",
          "Collision Presets",
          "OverlapAllDynamic",
        ],
      ],
      panel: "Details panel",
      steps: [
        [
          "Set the pickup's collision to OverlapAllDynamic.",
          "Details panel ▸ Collision ▸ Collision Presets",
        ],
        [
          "Handle On Component Begin Overlap.",
          "Details panel ▸ Events ▸ On Component Begin Overlap",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Walk through and count.",
      mistakes: [["Blocks the player.", "Use an overlap preset."]],
    },
    godot: {
      name: "Area3D",
      at: [
        ["Scene dock", "+", "Area3D"],
        ["Node dock", "Signals", "body_entered"],
      ],
      panel: "Scene dock and Node dock",
      steps: [
        ["Make the pickup an Area3D.", "Scene dock ▸ + ▸ Area3D"],
        [
          "Connect body_entered and count.",
          "Node dock ▸ Signals ▸ body_entered ▸ Connect",
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Walk through and count.",
      mistakes: [["Never fires.", "Check Monitoring is on."]],
    },
  },
  "3d-6": {
    goal: "Make an enemy follow the player when they come within a detection radius.",
    result: "An enemy that idles, then chases when you get close.",
    prompt: "How does the enemy decide to chase?",
    distractor2: "It chases a random object",
    visual: {
      name: "Compare node",
      at: [addNode("Compare"), addNode("If")],
      panel: "Node list",
      steps: [
        [
          "Add Compare (distance ≤ radius) → If → Move.",
          "Node ▸ Compare ▸ Add node",
        ],
        ["Set the radius in the Inspector.", "Inspector ▸ Compare value"],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "The enemy moves when you are close.",
      mistakes: [["Always chasing.", "Lower the radius."]],
    },
    unity: {
      name: "NavMeshAgent",
      at: [
        ["Inspector", "Add Component", "Nav Mesh Agent"],
        ["Inspector", "Add Component", "NavMesh Surface"],
      ],
      panel: "Inspector",
      docs: U + "Manual/nav-CreateNavMeshAgent.html",
      steps: [
        [
          "Bake a NavMesh Surface.",
          "Inspector ▸ Add Component ▸ NavMesh Surface ▸ Bake",
        ],
        [
          "Add a Nav Mesh Agent to the enemy.",
          "Inspector ▸ Add Component ▸ Nav Mesh Agent",
        ],
        [
          "Chase within a radius.",
          "Code editor",
          {
            code: [
              "csharp",
              "if (Vector3.Distance(transform.position, player.position) <= radius)\n    agent.SetDestination(player.position);",
            ],
          },
        ],
      ],
      check: "The enemy chases within the radius.",
      mistakes: [["Agent errors.", "Bake the NavMesh first."]],
      v: false,
    },
    unreal: {
      name: "AI MoveTo",
      at: [["Event Graph", "Right-click", "AI MoveTo"]],
      panel: "Event Graph",
      steps: [
        [
          "Add a Nav Mesh Bounds Volume.",
          "Place Actors ▸ Volumes ▸ Nav Mesh Bounds Volume",
        ],
        [
          "Branch on Get Distance To ≤ Radius.",
          "Event Graph ▸ Right-click ▸ Branch",
        ],
        [
          "Call AI MoveTo (Target Actor = player).",
          "Event Graph ▸ Right-click ▸ AI MoveTo",
        ],
      ],
      check: "The enemy chases within range.",
      mistakes: [["No movement.", "Press P to check the green navmesh."]],
    },
    godot: {
      name: "NavigationAgent3D",
      at: [["Scene dock", "+", "NavigationAgent3D"]],
      panel: "Scene dock",
      steps: [
        [
          "Bake a NavigationRegion3D.",
          "Scene dock ▸ NavigationRegion3D ▸ Bake NavigationMesh",
        ],
        [
          "Add a NavigationAgent3D to the enemy.",
          "Scene dock ▸ + ▸ NavigationAgent3D",
        ],
        [
          "Chase within radius.",
          "Script editor",
          {
            code: [
              "gdscript",
              "if global_position.distance_to(player.global_position) <= radius:\n\t$NavigationAgent3D.target_position = player.global_position",
            ],
          },
        ],
      ],
      check: "The enemy chases within range.",
      mistakes: [
        ["Stuck.", "Move toward get_next_path_position() each frame."],
      ],
    },
  },
  "3d-7": {
    goal: "Place a key light near the goal and show a coins counter in the HUD.",
    result: "A lit goal and a HUD reading Coins: 0/5.",
    prompt: "Where do players see the coin count?",
    distractor2: "In the project settings",
    visual: {
      name: "Score Label node",
      at: [addNode("Score Label")],
      panel: "Node list",
      steps: [
        ["Add a Score Label.", "Node ▸ Score Label ▸ Add node"],
        ["Place a bright item near the goal.", "Create ▸ Assets"],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "Score is visible; goal stands out.",
      mistakes: [["HUD covers the action.", "Keep it in a corner."]],
    },
    unity: {
      name: "Point Light + UI Text",
      at: [
        ["Hierarchy", "Right-click", "Light", "Point Light"],
        ["Hierarchy", "Right-click", "UI", "Text - TextMeshPro"],
      ],
      panel: "Hierarchy",
      steps: [
        [
          "Add a Point Light at the goal.",
          "Hierarchy ▸ Right-click ▸ Light ▸ Point Light",
        ],
        [
          "Add a HUD text.",
          "Hierarchy ▸ Right-click ▸ UI ▸ Text - TextMeshPro",
        ],
        [
          "Update it.",
          "Code editor",
          { code: ["csharp", 'hud.text = $"Coins: {count}/{total}";'] },
        ],
      ],
      check: "Lit goal and correct counter.",
      mistakes: [["Light too dim.", "Raise Intensity or Range."]],
    },
    unreal: {
      name: "Point Light + Widget",
      at: [
        ["Quickly Add to the Project", "Place Actors", "Lights", "Point Light"],
        ["Content Browser", "Add", "User Interface", "Widget Blueprint"],
      ],
      panel: "Place Actors and Content Browser",
      steps: [
        [
          "Place a Point Light at the goal.",
          "Quickly Add to the Project ▸ Place Actors ▸ Lights ▸ Point Light",
        ],
        [
          "Make a HUD widget with Coins text.",
          "Content Browser ▸ Add ▸ User Interface ▸ Widget Blueprint",
        ],
        [
          "Add to Viewport on BeginPlay.",
          "Event Graph ▸ Create Widget ▸ Add to Viewport",
        ],
      ],
      check: "Lit goal and counter.",
      mistakes: [["Widget missing.", "Call Add to Viewport."]],
    },
    godot: {
      name: "OmniLight3D + Label",
      at: [
        ["Scene dock", "+", "OmniLight3D"],
        ["Scene dock", "+", "Label"],
      ],
      panel: "Scene dock",
      steps: [
        ["Add an OmniLight3D at the goal.", "Scene dock ▸ + ▸ OmniLight3D"],
        ["Add a CanvasLayer + Label.", "Scene dock ▸ + ▸ Label"],
        [
          "Update it.",
          "Script editor",
          {
            code: [
              "gdscript",
              '$HUD/Label.text = "Coins: %d/%d" % [count, total]',
            ],
          },
        ],
      ],
      check: "Lit goal and counter.",
      mistakes: [["Label in 3D.", "Put it in a CanvasLayer."]],
    },
  },
  "3d-8": {
    goal: "Package the game and check a fresh build starts, reaches the goal and can be shared.",
    result: "A tested build file and a short sharing checklist.",
    prompt: "What should you do before sharing a build?",
    distractor2: "Share the editor project folder only",
    visual: {
      name: "Export to Web",
      at: [["Create", "Your project", "Export to Web"]],
      panel: "Create toolbar",
      steps: [
        ["Export.", "Create toolbar ▸ Export to Web"],
        ["Open the exported file and reach the goal.", "Browser"],
        ["Share the file.", "Your notes"],
      ],
      check: "The exported build works.",
      mistakes: [["Untested export.", "Play the exported file first."]],
    },
    unity: {
      name: "Build Profiles",
      at: [["File", "Build Profiles"]],
      panel: "Build Profiles",
      steps: [
        ["Add scenes to the Scene List.", "File ▸ Build Profiles ▸ Scene List"],
        ["Build.", "File ▸ Build Profiles ▸ Build"],
        ["Run the build and reach the goal.", "Build folder"],
      ],
      check: "The build starts and can be finished.",
      mistakes: [["Missing scene.", "Add it to the Scene List."]],
      v: false,
    },
    unreal: {
      name: "Package Project",
      at: [["Platforms", "Windows", "Package Project"]],
      panel: "Platforms menu",
      steps: [
        ["Set Game Default Map.", "Edit ▸ Project Settings ▸ Maps & Modes"],
        ["Package.", "Platforms ▸ Windows ▸ Package Project"],
        ["Run and finish.", "Packaged folder"],
      ],
      check: "The package runs.",
      mistakes: [["Black screen.", "Set Game Default Map."]],
    },
    godot: {
      name: "Export",
      at: [["Project", "Export…"]],
      panel: "Export dialog",
      steps: [
        ["Set Main Scene.", "Project ▸ Project Settings ▸ Application ▸ Run"],
        ["Export.", "Project ▸ Export… ▸ Export Project"],
        ["Run and finish.", "Export folder"],
      ],
      check: "The export runs.",
      mistakes: [["Templates missing.", "Editor ▸ Manage Export Templates."]],
    },
  },
};

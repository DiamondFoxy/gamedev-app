// Tutorials: Shaders & VFX, Enemy AI, Multiplayer, Mobile, UI/UX, Optimization, Portfolio.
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
const shaderGraph = [
  "Project",
  "Right-click",
  "Create",
  "Shader Graph",
  "URP",
  "Unlit Shader Graph",
];
const noVisual = (what, alt) => ({
  name: what,
  at: [["Create", "Your project", "Play"]],
  panel: "Create toolbar",
  na: `Our editor has no ${what}. Closest alternative: ${alt}`,
  steps: [
    ["Open your project.", "Create ▸ Platformer"],
    ["Apply the alternative described above.", "Inspector"],
    ["Press Play and observe.", "Create toolbar ▸ Play"],
  ],
  check: "You can describe how the idea would apply to your project.",
  mistakes: [
    [
      "Skipping the idea.",
      "Try it in Unity, Unreal or Godot using their tabs.",
    ],
  ],
});

export default {
  "shaders-vfx-1": {
    task: "Show texture coordinates",
    goal: "Make a shader that colours a surface with its UV coordinates (red = U, green = V).",
    why: "UVs tell a shader where it is on a surface. Seeing them as colour makes every later texture trick easier.",
    result:
      "A quad that fades from black to red left-to-right and to green bottom-to-top.",
    visual: noVisual(
      "shaders",
      "change sprite colours with Assets to see how colour changes a surface.",
    ),
    unity: {
      name: "UV node",
      at: [shaderGraph, ["Shader Graph", "Right-click", "Create Node", "UV"]],
      panel: "Project window and Shader Graph",
      docs: "https://docs.unity3d.com/Packages/com.unity.shadergraph@17.0/manual/UV-Node.html",
      steps: [
        ["Create an Unlit Shader Graph.", shaderGraph.join(" ▸ ")],
        [
          "Add a UV node and connect it to Base Color.",
          "Shader Graph ▸ Right-click ▸ Create Node ▸ UV",
        ],
        [
          "Save, make a material from it and put it on a Quad.",
          "Project ▸ Right-click shader ▸ Create ▸ Material",
        ],
        [
          "Look at the Scene view.",
          "Scene view",
          { see: "Black, red, green and yellow corners." },
        ],
      ],
      check: "The quad shows a red-green gradient.",
      mistakes: [
        ["Pink material.", "Use a URP Shader Graph in a URP project."],
      ],
      v: false,
    },
    unreal: {
      name: "TexCoord",
      at: [
        ["Content Browser", "Add", "Material"],
        ["Material Graph", "Right-click", "TexCoord"],
      ],
      panel: "Material Editor",
      docs: UE("coordinates-material-expressions-in-unreal-engine"),
      steps: [
        ["Create a Material.", "Content Browser ▸ Add ▸ Material"],
        [
          "Add TexCoord and connect it to Base Color.",
          "Material Graph ▸ Right-click ▸ TexCoord",
        ],
        [
          "Apply and save; put it on a plane.",
          "Material Editor toolbar ▸ Apply",
        ],
      ],
      code: ["blueprint", "TexCoord[0] → Base Color"],
      check: "The plane shows a red-green gradient.",
      mistakes: [
        ["Gradient wrong way.", "UV origin can be top-left; that's expected."],
      ],
    },
    godot: {
      name: "UV",
      at: [
        ["Inspector", "Material", "New ShaderMaterial"],
        ["Inspector", "Shader", "New Shader"],
      ],
      panel: "Inspector and Shader editor",
      docs: G + "tutorials/shaders/your_first_shader/your_first_2d_shader.html",
      steps: [
        [
          "On a Sprite2D or ColorRect, create a New ShaderMaterial.",
          "Inspector ▸ Material ▸ New ShaderMaterial",
        ],
        [
          "Create a New Shader and write:",
          "Inspector ▸ Shader ▸ New Shader",
          {
            code: [
              "gdscript",
              "shader_type canvas_item;\n\nvoid fragment() {\n\tCOLOR = vec4(UV, 0.0, 1.0);\n}",
            ],
          },
        ],
        ["Look at the 2D view.", "2D viewport"],
      ],
      check: "The rectangle shows a red-green gradient.",
      mistakes: [
        ["Shader errors.", "Start the file with shader_type canvas_item;"],
      ],
    },
    q: [
      "choice",
      "In a UV gradient, what does red show?",
      ["The U (horizontal) coordinate", "The light colour", "The depth"],
      0,
      "Red = U, green = V.",
      2,
    ],
  },

  "shaders-vfx-2": {
    task: "Animate a shader parameter",
    goal: "Scroll a texture over time using a Time input in the shader.",
    why: "Time-driven shaders animate water, lava and energy fields cheaply on the GPU without any script.",
    result: "A surface whose texture scrolls smoothly and loops.",
    visual: noVisual(
      "shaders",
      "use Every X Seconds with Move to animate an object.",
    ),
    unity: {
      name: "Time node",
      at: [
        shaderGraph,
        ["Shader Graph", "Right-click", "Create Node", "Tiling And Offset"],
      ],
      panel: "Shader Graph",
      docs: "https://docs.unity3d.com/Packages/com.unity.shadergraph@17.0/manual/Time-Node.html",
      steps: [
        [
          "Add Time, Multiply and Tiling And Offset nodes.",
          "Shader Graph ▸ Right-click ▸ Create Node",
        ],
        [
          "Feed Time × speed into Offset; feed the result into Sample Texture 2D UV.",
          "Shader Graph",
        ],
        ["Connect to Base Color, save and view.", "Shader Graph ▸ Save Asset"],
      ],
      code: [
        "text",
        "Time → Multiply (0.2) → Tiling And Offset.Offset → Sample Texture 2D.UV → Base Color",
      ],
      check: "The texture scrolls in the Scene view.",
      mistakes: [
        [
          "Scene view not animating.",
          "Turn on Always Refresh in the Scene view effects menu.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Panner",
      at: [["Material Graph", "Right-click", "Panner"]],
      panel: "Material Editor",
      docs: UE("animation-material-expressions-in-unreal-engine"),
      steps: [
        [
          "Add a Panner and set Speed X to 0.1.",
          "Material Graph ▸ Right-click ▸ Panner",
        ],
        ["Connect Panner to the Texture Sample UVs.", "Material Graph"],
        ["Apply and view.", "Material Editor toolbar ▸ Apply"],
      ],
      code: [
        "blueprint",
        "TexCoord → Panner (Speed 0.1, 0) → Texture Sample.UVs → Base Color",
      ],
      check: "The texture scrolls.",
      mistakes: [
        ["Texture stretches at edges.", "Set the texture's tiling to Wrap."],
      ],
    },
    godot: {
      name: "TIME",
      at: [["Inspector", "Material", "ShaderMaterial", "Shader"]],
      panel: "Shader editor",
      docs: G + "tutorials/shaders/shader_reference/canvas_item_shader.html",
      steps: [
        ["Open the shader.", "Inspector ▸ Material ▸ ShaderMaterial ▸ Shader"],
        [
          "Offset UV by TIME.",
          "Shader editor",
          {
            code: [
              "gdscript",
              "shader_type canvas_item;\nuniform float speed = 0.2;\n\nvoid fragment() {\n\tCOLOR = texture(TEXTURE, fract(UV + vec2(TIME * speed, 0.0)));\n}",
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The texture scrolls and loops.",
      mistakes: [["Edges smear.", "Use fract() or set texture repeat."]],
    },
    q: [
      "choice",
      "What drives a scrolling shader without scripts?",
      [
        "A time value added to the UV offset",
        "The player's score",
        "The audio volume",
      ],
      0,
      "Time increases every frame, moving the UVs.",
      2,
    ],
  },

  "shaders-vfx-3": {
    task: "Build a particle burst",
    goal: "Make a burst of 30 sparks when a coin is collected.",
    why: "Particles turn a simple event into a satisfying moment, which makes rewards feel rewarding.",
    result: "A spark burst that plays once at the coin's position.",
    visual: noVisual(
      "particle system",
      "pair Play Sound and Show Text to celebrate a pickup.",
    ),
    unity: {
      name: "Particle System",
      at: [
        ["Hierarchy", "Right-click", "Effects", "Particle System"],
        ["Inspector", "Particle System", "Emission", "Bursts"],
      ],
      panel: "Hierarchy and Inspector",
      docs: U + "Manual/PartSysEmissionModule.html",
      steps: [
        [
          "Create a Particle System.",
          "Hierarchy ▸ Right-click ▸ Effects ▸ Particle System",
        ],
        [
          "Untick Looping, set Rate over Time to 0, add a Burst of 30.",
          "Inspector ▸ Particle System ▸ Emission ▸ Bursts ▸ +",
        ],
        [
          "Set Start Lifetime 0.5 and Start Speed 4. Save it as a prefab.",
          "Inspector ▸ Particle System",
        ],
        [
          "Spawn it when the coin is collected.",
          "Code editor",
          {
            code: [
              "csharp",
              "[SerializeField] ParticleSystem sparks;\n// in OnTriggerEnter2D:\nInstantiate(sparks, transform.position, Quaternion.identity);",
            ],
          },
        ],
      ],
      check: "A short spark burst plays when you collect a coin.",
      mistakes: [["Effect never ends.", "Set Stop Action to Destroy."]],
    },
    unreal: {
      name: "Niagara System",
      at: [
        ["Content Browser", "Add", "FX", "Niagara System"],
        ["Event Graph", "Right-click", "Spawn System at Location"],
      ],
      panel: "Content Browser and Niagara editor",
      docs: UE("creating-visual-effects-in-niagara-for-unreal-engine"),
      steps: [
        [
          "Create a Niagara System from the Simple Sprite Burst template.",
          "Content Browser ▸ Add ▸ FX ▸ Niagara System",
        ],
        [
          "Set Spawn Burst Instantaneous Count to 30.",
          "Niagara editor ▸ Emitter ▸ Spawn Burst Instantaneous",
        ],
        [
          "On coin collect, spawn it.",
          "Event Graph ▸ Right-click ▸ Spawn System at Location",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Sparks burst at the coin.",
      mistakes: [["System loops.", "Use a burst template, not a looping one."]],
      v: false,
    },
    godot: {
      name: "GPUParticles2D",
      at: [
        ["Scene dock", "+", "GPUParticles2D"],
        ["Inspector", "Process Material", "New ParticleProcessMaterial"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "tutorials/2d/particle_systems_2d.html",
      steps: [
        [
          "Add GPUParticles2D with a New ParticleProcessMaterial.",
          "Scene dock ▸ + ▸ GPUParticles2D",
        ],
        ["Set Amount 30, One Shot on, Explosiveness 1.", "Inspector ▸ Time"],
        [
          "Trigger it when collected.",
          "Script editor",
          { code: ["gdscript", "$Sparks.restart()"] },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Sparks burst once.",
      mistakes: [
        [
          "Particles fall straight down.",
          "Set Direction and Spread in the process material.",
        ],
      ],
    },
    q: [
      "choice",
      "Which setting makes all particles appear at once?",
      [
        "A burst (Explosiveness 1 / Burst count)",
        "Looping",
        "Simulation Space",
      ],
      0,
      "A burst emits all particles in one moment.",
      2,
    ],
  },

  "shaders-vfx-4": {
    task: "Set a VFX budget",
    goal: "Measure how much your effects cost and set a particle limit that keeps 60 FPS.",
    why: "Effects are easy to overdo. A budget keeps the game smooth on the weakest device you support.",
    result:
      "A written limit (e.g. max 300 particles on screen) and a test that proves it holds 60 FPS.",
    visual: noVisual(
      "profiler",
      "keep spawned objects few and remove them with Destroy.",
    ),
    unity: {
      name: "Profiler",
      at: [
        ["Window", "Analysis", "Profiler"],
        ["Game view", "Stats"],
      ],
      panel: "Profiler window and Game view Stats",
      docs: U + "Manual/Profiler.html",
      steps: [
        ["Open the Profiler and press Play.", "Window ▸ Analysis ▸ Profiler"],
        ["Trigger many effects at once.", "Game view"],
        [
          "Check the CPU and Rendering frame time.",
          "Profiler ▸ CPU Usage / Rendering",
        ],
        [
          "Lower Max Particles until frame time stays under 16.6 ms.",
          "Inspector ▸ Particle System ▸ Max Particles",
        ],
      ],
      check: "Frame time stays under 16.6 ms with effects playing.",
      mistakes: [
        [
          "Profiling in the Editor only.",
          "Confirm with a development build on the target device.",
        ],
      ],
    },
    unreal: {
      name: "stat Niagara",
      at: [
        ["Viewport", "Console (`)", "stat Niagara"],
        ["Viewport", "Console (`)", "stat unit"],
      ],
      panel: "Console and viewport",
      docs: UE("stat-commands-in-unreal-engine"),
      steps: [
        ["Play and open the console.", "Level Editor toolbar ▸ Play ▸ ` key"],
        ["Run stat unit and stat Niagara.", "Console ▸ stat Niagara"],
        [
          "Trigger many effects; lower spawn counts until frame time is under 16.6 ms.",
          "Niagara editor ▸ Spawn",
        ],
      ],
      check: "Frame time stays under 16.6 ms.",
      mistakes: [
        ["GPU-bound effects ignored.", "Also check GPU time in stat unit."],
      ],
    },
    godot: {
      name: "Monitors",
      at: [
        ["Bottom panel", "Debugger", "Monitors"],
        ["Bottom panel", "Debugger", "Visual Profiler"],
      ],
      panel: "Debugger panel",
      docs: G + "tutorials/scripting/debug/the_profiler.html",
      steps: [
        [
          "Run and open Debugger ▸ Monitors.",
          "Bottom panel ▸ Debugger ▸ Monitors",
        ],
        ["Tick Time ▸ FPS and Process time.", "Monitors"],
        [
          "Trigger many effects; lower Amount until FPS holds 60.",
          "Inspector ▸ Amount",
        ],
      ],
      code: ["gdscript", "print(Engine.get_frames_per_second())"],
      check: "FPS stays at 60.",
      mistakes: [
        ["Testing on a fast PC only.", "Test on your slowest target device."],
      ],
    },
    q: [
      "choice",
      "What frame time keeps 60 FPS?",
      ["Under about 16.6 ms", "Under 100 ms", "Over 33 ms"],
      0,
      "1000 ms ÷ 60 ≈ 16.6 ms.",
      4,
    ],
  },

  "enemy-ai-behavior-trees-1": {
    task: "Design enemy states",
    goal: "Give an enemy three states (Patrol, Chase, Return) and switch between them.",
    why: "States make behaviour readable for players and easy to debug for you.",
    result:
      "An enemy that patrols, chases when it sees you, and returns when it loses you.",
    practice: ["Open Create to prototype a patrol", "/create"],
    visual: {
      name: "If node",
      at: [addNode("If"), addNode("Set Variable")],
      panel: "Node list",
      steps: [
        [
          "Store the state in Set Variable (state = patrol).",
          "Node ▸ Set Variable ▸ Add node",
        ],
        [
          "Use Compare + If to switch to chase when close.",
          "Node ▸ If ▸ Add node",
        ],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "The enemy switches state at the right time.",
      mistakes: [["Never switches.", "Check the Compare value."]],
    },
    unity: {
      name: "enum state machine",
      at: [newScript, ["Inspector", "Add Component", "Nav Mesh Agent"]],
      panel: "Code editor and Inspector",
      docs: U + "Manual/nav-AgentPatrol.html",
      steps: [
        [
          "Add a NavMesh Surface and bake it.",
          "Inspector ▸ Add Component ▸ NavMesh Surface ▸ Bake",
        ],
        [
          "Give the enemy a Nav Mesh Agent.",
          "Inspector ▸ Add Component ▸ Nav Mesh Agent",
        ],
        [
          "Write the state machine.",
          "Code editor",
          {
            code: [
              "csharp",
              "enum State { Patrol, Chase, Return }\nState state;\n\nvoid Update()\n{\n    float d = Vector3.Distance(transform.position, player.position);\n    state = d < 8 ? State.Chase : state == State.Chase ? State.Return : state;\n    switch (state)\n    {\n        case State.Chase: agent.SetDestination(player.position); break;\n        case State.Return: agent.SetDestination(home);\n            if (agent.remainingDistance < 0.5f) state = State.Patrol; break;\n        case State.Patrol: /* next waypoint */ break;\n    }\n}",
            ],
          },
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "The enemy chases within 8 m and returns home after.",
      mistakes: [
        ["Agent doesn't move.", "Bake the NavMesh (AI Navigation package)."],
      ],
      v: false,
    },
    unreal: {
      name: "Behavior Tree",
      at: [
        ["Content Browser", "Add", "Artificial Intelligence", "Behavior Tree"],
        ["Content Browser", "Add", "Artificial Intelligence", "Blackboard"],
      ],
      panel: "Content Browser and Behavior Tree editor",
      docs: UE("behavior-tree-in-unreal-engine---quick-start-guide"),
      steps: [
        [
          "Create a Behavior Tree and a Blackboard.",
          "Content Browser ▸ Add ▸ Artificial Intelligence ▸ Behavior Tree",
        ],
        [
          "Add a Selector with Chase, Return and Patrol branches.",
          "Behavior Tree editor ▸ drag from Root ▸ Selector",
        ],
        [
          "Run the tree from the AI Controller.",
          "AI Controller ▸ Event OnPossess ▸ Run Behavior Tree",
        ],
        [
          "Add a Nav Mesh Bounds Volume and Play.",
          "Place Actors ▸ Volumes ▸ Nav Mesh Bounds Volume",
        ],
      ],
      check: "The enemy patrols, chases and returns.",
      mistakes: [
        [
          "Enemy stands still.",
          "Add a Nav Mesh Bounds Volume (press P to see it).",
        ],
      ],
    },
    godot: {
      name: "NavigationAgent3D",
      at: [
        ["Scene dock", "+", "NavigationAgent3D"],
        ["Scene dock", "+", "NavigationRegion3D"],
      ],
      panel: "Scene dock",
      docs: G + "tutorials/navigation/navigation_introduction_3d.html",
      notes:
        "Godot has no built-in behaviour tree editor; a match-based state machine is the usual approach.",
      steps: [
        [
          "Add a NavigationRegion3D and bake a mesh.",
          "Scene dock ▸ + ▸ NavigationRegion3D ▸ Bake NavigationMesh",
        ],
        [
          "Add a NavigationAgent3D to the enemy.",
          "Scene dock ▸ + ▸ NavigationAgent3D",
        ],
        [
          "Write the state machine.",
          "Script editor",
          {
            code: [
              "gdscript",
              "enum State { PATROL, CHASE, RETURN }\nvar state := State.PATROL\n\nfunc _physics_process(delta):\n\tvar near := global_position.distance_to(player.global_position) < 8.0\n\tmatch state:\n\t\tState.PATROL, State.RETURN:\n\t\t\tif near: state = State.CHASE\n\t\tState.CHASE:\n\t\t\tif not near: state = State.RETURN\n\t\t\t$NavigationAgent3D.target_position = player.global_position",
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The enemy changes state correctly.",
      mistakes: [["Agent never moves.", "Bake the navigation mesh."]],
    },
    q: [
      "choice",
      "Why split AI into states?",
      [
        "Each state has one clear job, so behaviour is readable and easy to debug",
        "States make the enemy faster",
        "Engines can't run AI without states",
      ],
      0,
      "Clear states are easier to read, tune and debug.",
      1,
    ],
  },

  "enemy-ai-behavior-trees-2": {
    task: "Store clues on a blackboard",
    goal: "Store the player's last known location so the enemy searches there after losing sight.",
    why: "A blackboard is the AI's memory. Remembering the last sighting makes enemies feel smart, not psychic.",
    result: "An enemy that walks to where it last saw you before giving up.",
    visual: {
      name: "Set Variable node",
      at: [addNode("Set Variable")],
      panel: "Node list",
      steps: [
        [
          "Store a value when the player is seen.",
          "Node ▸ Set Variable ▸ Add node",
        ],
        ["Read it later with Get Variable.", "Node ▸ Get Variable ▸ Add node"],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "The stored value is used after the event.",
      mistakes: [["Name mismatch.", "Use identical names."]],
    },
    unity: {
      name: "Field as memory",
      at: [newScript],
      panel: "Code editor",
      notes:
        "Unity has no built-in blackboard; a field (or the Behavior package's Blackboard) does the job.",
      steps: [
        [
          "Add a lastSeen field.",
          "Code editor",
          {
            code: [
              "csharp",
              "Vector3? lastSeen;\n\nvoid Update()\n{\n    if (CanSee(player)) lastSeen = player.position;\n    else if (lastSeen.HasValue)\n    {\n        agent.SetDestination(lastSeen.Value);\n        if (agent.remainingDistance < 0.5f) lastSeen = null;\n    }\n}",
            ],
          },
        ],
        ["Play, break line of sight and watch.", "Toolbar ▸ Play"],
      ],
      check: "The enemy goes to your last position, then stops searching.",
      mistakes: [
        [
          "Enemy always knows where you are.",
          "Only update lastSeen while it can see you.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Blackboard Key",
      at: [
        ["Blackboard editor", "New Key", "Vector"],
        ["Event Graph", "Right-click", "Set Blackboard Value as Vector"],
      ],
      panel: "Blackboard editor",
      docs: UE("behavior-tree-in-unreal-engine---user-guide"),
      steps: [
        [
          "Add a Vector key LastKnownLocation.",
          "Blackboard editor ▸ New Key ▸ Vector",
        ],
        [
          "Set it when the player is seen.",
          "AI Controller ▸ Event Graph",
          {
            code: [
              "blueprint",
              "On Target Perception Updated (Successfully Sensed)\n  → Get Blackboard → Set Value as Vector (LastKnownLocation, Stimulus Location)",
            ],
          },
        ],
        [
          "Add a Move To task using LastKnownLocation.",
          "Behavior Tree ▸ Tasks ▸ Move To",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The enemy moves to your last known location.",
      mistakes: [["Key never set.", "Check the key name matches exactly."]],
      v: false,
    },
    godot: {
      name: "Variable as memory",
      at: [["Script editor"]],
      panel: "Script editor",
      na: "Godot has no built-in blackboard. Closest alternative: a variable in the enemy script or a shared Dictionary.",
      steps: [
        ["Add var last_seen = null.", "Script editor"],
        [
          "Set it while the player is visible; move there otherwise.",
          "Script editor",
          {
            code: [
              "gdscript",
              "if can_see(player):\n\tlast_seen = player.global_position\nelif last_seen != null:\n\t$NavigationAgent3D.target_position = last_seen",
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The enemy searches your last position.",
      mistakes: [["Searches forever.", "Clear last_seen on arrival."]],
    },
    q: [
      "choice",
      "What should the enemy remember after losing sight?",
      [
        "The player's last known location",
        "The player's current location at all times",
        "Nothing",
      ],
      0,
      "Using the last sighting is fair and believable.",
      1,
    ],
  },

  "enemy-ai-behavior-trees-3": {
    task: "Build a selector",
    goal: "Build a selector that tries Attack, then Chase, then Patrol, and runs the first that can run.",
    why: "A selector is a priority list. It keeps the most important behaviour on top without tangled if-statements.",
    result:
      "An enemy that attacks in range, chases when visible, and patrols otherwise.",
    visual: {
      name: "If node",
      at: [addNode("If")],
      panel: "Node list",
      steps: [
        ["Chain If nodes in priority order.", "Node ▸ If ▸ Add node"],
        [
          "Connect each to its action.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "The highest-priority valid action runs.",
      mistakes: [["Wrong priority.", "Put the most important check first."]],
    },
    unity: {
      name: "Priority checks",
      at: [newScript],
      panel: "Code editor",
      steps: [
        [
          "Order checks by priority.",
          "Code editor",
          {
            code: [
              "csharp",
              "void Tick()\n{\n    if (InAttackRange()) Attack();\n    else if (CanSee(player)) Chase();\n    else Patrol();\n}",
            ],
          },
        ],
        ["Call Tick in Update.", "Code editor"],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "Attack wins over chase, chase over patrol.",
      mistakes: [["Patrol overrides chase.", "Put patrol last."]],
    },
    unreal: {
      name: "Selector",
      at: [
        ["Behavior Tree editor", "Root", "Selector"],
        [
          "Behavior Tree editor",
          "Right-click node",
          "Add Decorator",
          "Blackboard",
        ],
      ],
      panel: "Behavior Tree editor",
      docs: UE("behavior-tree-node-reference-composites-in-unreal-engine"),
      steps: [
        [
          "Add a Selector under Root.",
          "Behavior Tree editor ▸ Root ▸ Selector",
        ],
        [
          "Add Attack, Chase, Patrol children left to right.",
          "Behavior Tree editor",
        ],
        [
          "Add Blackboard decorators to Attack and Chase.",
          "Right-click node ▸ Add Decorator ▸ Blackboard",
        ],
        ["Play and watch the tree highlight.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The left-most valid branch runs.",
      mistakes: [["Order wrong.", "Children run left to right."]],
    },
    godot: {
      name: "Priority checks",
      at: [["Script editor"]],
      panel: "Script editor",
      na: "Godot has no built-in behaviour tree. Closest alternative: priority if/elif checks, or a behaviour tree add-on from the AssetLib.",
      steps: [
        [
          "Write the checks in priority order.",
          "Script editor",
          {
            code: [
              "gdscript",
              "func tick():\n\tif in_attack_range():\n\t\tattack()\n\telif can_see(player):\n\t\tchase()\n\telse:\n\t\tpatrol()",
            ],
          },
        ],
        ["Call tick() in _physics_process.", "Script editor"],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Attack > Chase > Patrol.",
      mistakes: [["Patrol first.", "Put it last."]],
    },
    q: [
      "choice",
      "In a selector, which child runs?",
      [
        "The first one (by priority) that can succeed",
        "All of them at once",
        "A random one",
      ],
      0,
      "A selector tries children in order until one succeeds.",
      1,
    ],
  },

  "enemy-ai-behavior-trees-4": {
    task: "Tune perception",
    goal: "Give the enemy a sight range and angle, and tune them so sneaking feels fair.",
    why: "Perception decides when the enemy notices you. Fair, readable values make stealth fun.",
    result: "An enemy that sees you only inside a cone in front of it.",
    visual: noVisual(
      "perception",
      "use On Collision with a larger collider as a simple detection zone.",
    ),
    unity: {
      name: "View cone check",
      at: [newScript],
      panel: "Code editor and Scene view Gizmos",
      steps: [
        [
          "Check distance and angle.",
          "Code editor",
          {
            code: [
              "csharp",
              "[SerializeField] float range = 10, angle = 60;\nbool CanSee(Transform t)\n{\n    Vector3 to = t.position - transform.position;\n    return to.magnitude < range\n        && Vector3.Angle(transform.forward, to) < angle / 2\n        && !Physics.Linecast(transform.position, t.position, obstacles);\n}",
            ],
          },
        ],
        ["Draw the cone with OnDrawGizmos.", "Scene view ▸ Gizmos"],
        ["Play and sneak around it.", "Toolbar ▸ Play"],
      ],
      check:
        "The enemy notices you only inside its cone with clear line of sight.",
      mistakes: [["Sees through walls.", "Add the Linecast obstacle check."]],
    },
    unreal: {
      name: "AIPerception",
      at: [
        ["AI Controller", "Components", "Add", "AIPerception"],
        ["Details panel", "AI Perception", "Senses Config", "AI Sight config"],
      ],
      panel: "AI Controller Components and Details",
      docs: UE("ai-perception-in-unreal-engine"),
      steps: [
        [
          "Add an AIPerception component to the AI Controller.",
          "Components ▸ Add ▸ AIPerception",
        ],
        [
          "Add AI Sight config; set Sight Radius and Peripheral Vision Half Angle.",
          "Details panel ▸ AI Perception ▸ Senses Config",
        ],
        [
          "Show perception debug: press ' then 4 during Play.",
          "Level Editor toolbar ▸ Play",
        ],
      ],
      check: "The enemy senses you only within the cone.",
      mistakes: [
        [
          "Never senses.",
          "Tick Detect Neutrals / set affiliation, or the player won't be seen.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "RayCast3D + angle",
      at: [["Scene dock", "+", "RayCast3D"]],
      panel: "Scene dock and Script editor",
      steps: [
        ["Add a RayCast3D on the enemy's head.", "Scene dock ▸ + ▸ RayCast3D"],
        [
          "Check range, angle and ray.",
          "Script editor",
          {
            code: [
              "gdscript",
              "func can_see(t: Node3D) -> bool:\n\tvar to := t.global_position - global_position\n\tif to.length() > 10.0: return false\n\tif rad_to_deg((-global_basis.z).angle_to(to)) > 30.0: return false\n\t$RayCast3D.target_position = $RayCast3D.to_local(t.global_position)\n\t$RayCast3D.force_raycast_update()\n\treturn $RayCast3D.get_collider() == t",
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The enemy sees you only in front and in range.",
      mistakes: [
        [
          "Ray hits the enemy itself.",
          "Add the enemy to the ray's exceptions.",
        ],
      ],
    },
    q: [
      "choice",
      "What makes stealth feel fair?",
      [
        "Readable sight range and angle that don't see through walls",
        "Enemies that always know where you are",
        "Random detection",
      ],
      0,
      "Players need clear, consistent rules.",
      1,
    ],
  },

  "multiplayer-basics-1": {
    task: "Decide who has authority",
    goal: "Make the server decide the score so clients can't cheat it.",
    why: "If every player decides shared values, they disagree or cheat. One authority keeps the game fair.",
    result:
      "A score that only the server changes; clients see the server's value.",
    visual: noVisual(
      "multiplayer",
      "write down which values a server would own (score, health) and which a player may control (input).",
    ),
    unity: {
      name: "NetworkObject",
      at: [
        [
          "Window",
          "Package Manager",
          "Unity Registry",
          "Netcode for GameObjects",
        ],
        ["Inspector", "Add Component", "NetworkObject"],
      ],
      panel: "Package Manager and Inspector",
      docs: "https://docs-multiplayer.unity3d.com/netcode/current/basics/networkobject/",
      steps: [
        [
          "Install Netcode for GameObjects.",
          "Window ▸ Package Manager ▸ Unity Registry ▸ Netcode for GameObjects",
        ],
        [
          "Add a NetworkManager and NetworkObject.",
          "Inspector ▸ Add Component ▸ NetworkObject",
        ],
        [
          "Only change score on the server.",
          "Code editor",
          {
            code: [
              "csharp",
              "public class Score : NetworkBehaviour\n{\n    public NetworkVariable<int> value = new();\n    public void Add(int amount)\n    {\n        if (!IsServer) return; // server is the authority\n        value.Value += amount;\n    }\n}",
            ],
          },
        ],
        ["Start Host and a Client to test.", "NetworkManager ▸ Start Host"],
      ],
      check: "Clients see the server's score and can't change it locally.",
      mistakes: [
        [
          "Client changes are lost.",
          "Clients must ask the server (an RPC) to change shared state.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Has Authority",
      at: [["Event Graph", "Right-click", "Switch Has Authority"]],
      panel: "Event Graph",
      docs: UE("networking-overview-for-unreal-engine"),
      steps: [
        [
          "Before changing score, add Switch Has Authority.",
          "Event Graph ▸ Right-click ▸ Switch Has Authority",
        ],
        [
          "Change score only on Authority.",
          "Event Graph",
          {
            code: [
              "blueprint",
              "On Coin Collected → Switch Has Authority\n  Authority → Set Score (Score + 1)\n  Remote → (do nothing)",
            ],
          },
        ],
        [
          "Play as Listen Server with 2 players.",
          "Play ▸ ⋮ ▸ Net Mode ▸ Play As Listen Server",
        ],
      ],
      check: "Only the server changes the score.",
      mistakes: [["Score differs per player.", "Make Score replicated."]],
    },
    godot: {
      name: "Multiplayer authority",
      at: [["Script editor"], ["Debug", "Customize Run Instances…"]],
      panel: "Script editor and Debug menu",
      docs: G + "tutorials/networking/high_level_multiplayer.html",
      steps: [
        [
          "Check multiplayer.is_server() before changing score.",
          "Script editor",
          {
            code: [
              "gdscript",
              "func add_score(amount: int):\n\tif not multiplayer.is_server():\n\t\treturn\n\tscore += amount",
            ],
          },
        ],
        ["Run two instances.", "Debug ▸ Customize Run Instances…"],
        ["Host on one, join on the other.", "Run bar ▸ Run Project (F5)"],
      ],
      check: "Only the server changes score.",
      mistakes: [["Both change score.", "Gate changes with is_server()."]],
      v: false,
    },
    q: [
      "choice",
      "Who should decide the shared score?",
      [
        "The server (authority)",
        "Each client on its own",
        "Whoever has the fastest PC",
      ],
      0,
      "One authority prevents disagreement and cheating.",
      3,
    ],
  },

  "multiplayer-basics-2": {
    task: "Replicate state",
    goal: "Make a door's open state sync from the server to every player.",
    why: "Replication sends the authority's state to everyone, so all players see the same world.",
    result:
      "A door that opens for every connected player when the server opens it.",
    visual: noVisual(
      "network replication",
      "plan which values every player must see the same.",
    ),
    unity: {
      name: "NetworkVariable",
      at: [["Inspector", "Add Component", "NetworkObject"], newScript],
      panel: "Inspector and Code editor",
      docs: "https://docs-multiplayer.unity3d.com/netcode/current/basics/networkvariable/",
      steps: [
        [
          "Add NetworkObject to the door.",
          "Inspector ▸ Add Component ▸ NetworkObject",
        ],
        [
          "Sync the open state.",
          "Code editor",
          {
            code: [
              "csharp",
              "public class Door : NetworkBehaviour\n{\n    public NetworkVariable<bool> open = new();\n    public override void OnNetworkSpawn() =>\n        open.OnValueChanged += (_, now) => Animate(now);\n}",
            ],
          },
        ],
        [
          "Set open.Value on the server; test with Host + Client.",
          "NetworkManager ▸ Start Host",
        ],
      ],
      check: "The client sees the door open when the host opens it.",
      mistakes: [
        [
          "Client sets the value.",
          "Only the server writes NetworkVariables by default.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "RepNotify",
      at: [
        ["My Blueprint", "Variables", "IsOpen"],
        ["Details panel", "Replication", "RepNotify"],
      ],
      panel: "My Blueprint and Details",
      docs: UE("replicate-actor-properties-in-unreal-engine"),
      steps: [
        [
          "Tick Replicates on the door Blueprint.",
          "Class Defaults ▸ Details panel ▸ Replication ▸ Replicates",
        ],
        [
          "Add bool IsOpen with Replication: RepNotify.",
          "Details panel ▸ Replication ▸ RepNotify",
        ],
        [
          "Animate the door in OnRep_IsOpen.",
          "My Blueprint ▸ Functions ▸ OnRep_IsOpen",
        ],
        [
          "Play as Listen Server with 2 players.",
          "Play ▸ ⋮ ▸ Net Mode ▸ Play As Listen Server",
        ],
      ],
      check: "Both players see the door open.",
      mistakes: [
        ["Door opens only on server.", "Tick Replicates on the actor."],
      ],
    },
    godot: {
      name: "MultiplayerSynchronizer",
      at: [
        ["Scene dock", "+", "MultiplayerSynchronizer"],
        ["Bottom panel", "Replication"],
      ],
      panel: "Scene dock and Replication panel",
      docs: G + "classes/class_multiplayersynchronizer.html",
      steps: [
        [
          "Add a MultiplayerSynchronizer to the door.",
          "Scene dock ▸ + ▸ MultiplayerSynchronizer",
        ],
        [
          "Add the is_open property in the Replication panel.",
          "Bottom panel ▸ Replication ▸ Add property",
        ],
        [
          "Run two instances and open the door on the server.",
          "Debug ▸ Customize Run Instances…",
        ],
      ],
      code: [
        "gdscript",
        '@export var is_open := false:\n\tset(value):\n\t\tis_open = value\n\t\t$AnimationPlayer.play("open" if value else "close")',
      ],
      check: "All instances see the door open.",
      mistakes: [
        [
          "Property not syncing.",
          "Use an exported property and add it in Replication.",
        ],
      ],
    },
    q: [
      "choice",
      "What does replication do?",
      [
        "Sends the authority's state to all players",
        "Lets each player keep their own version",
        "Speeds up the game",
      ],
      0,
      "Everyone sees the same state.",
      2,
    ],
  },

  "multiplayer-basics-3": {
    task: "Test with latency",
    goal: "Play your multiplayer game with 150 ms simulated latency and fix one thing that feels wrong.",
    why: "Your local test has no delay, but real players do. Simulating latency reveals jitter and lag early.",
    result: "A note of what broke at 150 ms and one fix you tested.",
    visual: noVisual(
      "network simulation",
      "note how a 150 ms delay would affect each action in your game.",
    ),
    unity: {
      name: "Network Simulator",
      at: [
        ["Inspector", "Unity Transport", "Debug Simulator"],
        ["Window", "Multiplayer", "Multiplayer Tools"],
      ],
      panel: "Inspector (Unity Transport)",
      docs: "https://docs-multiplayer.unity3d.com/tools/current/tools-network-simulator/",
      steps: [
        [
          "Install Multiplayer Tools.",
          "Window ▸ Package Manager ▸ Multiplayer Tools",
        ],
        [
          "Add a Network Simulator and choose a preset with ~150 ms.",
          "Inspector ▸ Add Component ▸ Network Simulator",
        ],
        ["Play as Host + Client.", "NetworkManager ▸ Start Host"],
        ["Note what feels laggy and fix one thing.", "Your notes"],
      ],
      check: "The game stays playable at 150 ms.",
      mistakes: [
        ["Movement jitters.", "Interpolate remote players' positions."],
      ],
      v: false,
    },
    unreal: {
      name: "Network Emulation",
      at: [
        [
          "Edit",
          "Editor Preferences",
          "Level Editor",
          "Play",
          "Multiplayer Options",
          "Enable Network Emulation",
        ],
      ],
      panel: "Editor Preferences",
      docs: UE("using-network-emulation-in-unreal-engine"),
      steps: [
        [
          "Enable Network Emulation and choose the Average profile.",
          "Edit ▸ Editor Preferences ▸ Level Editor ▸ Play ▸ Multiplayer Options",
        ],
        [
          "Play as Client with 2 players.",
          "Play ▸ ⋮ ▸ Net Mode ▸ Play As Client",
        ],
        ["Fix one laggy thing.", "Your notes"],
      ],
      check: "The game remains playable with emulated latency.",
      mistakes: [
        ["No delay felt.", "Apply emulation to Everyone, not just the server."],
      ],
    },
    godot: {
      name: "Latency test",
      at: [["Debug", "Customize Run Instances…"]],
      panel: "Debug menu",
      na: "Godot has no built-in latency simulator. Closest alternative: an OS-level tool (e.g. clumsy on Windows) or a timer that delays applying received state.",
      steps: [
        ["Run two instances.", "Debug ▸ Customize Run Instances…"],
        [
          "Add artificial delay before applying received positions.",
          "Script editor",
          {
            code: [
              "gdscript",
              "await get_tree().create_timer(0.15).timeout\nposition = received_position",
            ],
          },
        ],
        ["Note and fix one issue.", "Your notes"],
      ],
      check: "The game is playable with 150 ms delay.",
      mistakes: [
        ["Teleporting players.", "Interpolate toward received positions."],
      ],
    },
    q: [
      "choice",
      "Why simulate latency?",
      [
        "Real players have delay; testing it reveals lag problems early",
        "It makes the game faster",
        "To save bandwidth",
      ],
      0,
      "Local tests have no delay; real networks do.",
      1,
    ],
  },

  "multiplayer-basics-4": {
    task: "Validate a match",
    goal: "Check on the server that a player's action is allowed before applying it.",
    why: "Clients can be modified. Server-side checks stop impossible moves like collecting a coin from across the map.",
    result:
      "A server check that rejects a pickup when the player is too far away.",
    visual: noVisual(
      "server",
      "use Compare and If to check a value before acting.",
    ),
    unity: {
      name: "ServerRpc / Rpc",
      at: [newScript],
      panel: "Code editor",
      docs: "https://docs-multiplayer.unity3d.com/netcode/current/advanced-topics/message-system/rpc/",
      steps: [
        [
          "Send pickup requests to the server.",
          "Code editor",
          {
            code: [
              "csharp",
              "[Rpc(SendTo.Server)]\nvoid PickupRpc(ulong coinId, RpcParams p = default)\n{\n    var player = NetworkManager.ConnectedClients[p.Receive.SenderClientId].PlayerObject;\n    var coin = GetNetworkObject(coinId);\n    if (Vector3.Distance(player.transform.position, coin.transform.position) > 2f)\n        return; // reject impossible pickup\n    coin.Despawn();\n}",
            ],
          },
        ],
        ["Test a normal pickup.", "NetworkManager ▸ Start Host"],
        ["Test a far pickup and confirm it is rejected.", "Console"],
      ],
      check: "Far pickups are rejected.",
      mistakes: [
        [
          "Trusting the client's position.",
          "Read positions from the server's copy.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Run on Server event",
      at: [
        ["My Blueprint", "Custom Event"],
        ["Details panel", "Graph", "Replicates", "Run on Server"],
      ],
      panel: "Event Graph and Details",
      docs: UE("remote-procedure-calls-in-unreal-engine"),
      steps: [
        [
          "Add a custom event Server_Pickup set to Run on Server, Reliable.",
          "Details panel ▸ Graph ▸ Replicates ▸ Run on Server",
        ],
        [
          "Check distance before destroying.",
          "Event Graph",
          {
            code: [
              "blueprint",
              "Server_Pickup (Coin) → Get Distance To (Coin) → Branch (≤ 200)\n  True → Destroy Actor (Coin) → Add Score",
            ],
          },
        ],
        ["Play as Client and test.", "Play ▸ ⋮ ▸ Net Mode ▸ Play As Client"],
      ],
      check: "Far pickups do nothing.",
      mistakes: [["Event runs on client.", "Set Replicates to Run on Server."]],
    },
    godot: {
      name: "@rpc",
      at: [["Script editor"]],
      panel: "Script editor",
      docs:
        G +
        "tutorials/networking/high_level_multiplayer.html#remote-procedure-calls",
      steps: [
        [
          "Add a server-side RPC.",
          "Script editor",
          {
            code: [
              "gdscript",
              '@rpc("any_peer", "reliable")\nfunc request_pickup(coin_path: NodePath):\n\tif not multiplayer.is_server(): return\n\tvar coin = get_node(coin_path)\n\tvar player = get_player(multiplayer.get_remote_sender_id())\n\tif player.global_position.distance_to(coin.global_position) > 32:\n\t\treturn\n\tcoin.queue_free()',
            ],
          },
        ],
        [
          "Call it from the client with request_pickup.rpc_id(1, path).",
          "Script editor",
        ],
        ["Run two instances and test.", "Debug ▸ Customize Run Instances…"],
      ],
      check: "Far pickups are rejected.",
      mistakes: [
        ["RPC not received.", "Both peers need the same node path and script."],
      ],
    },
    q: [
      "choice",
      "Where should a pickup be validated?",
      ["On the server", "On the client that picked it up", "Nowhere"],
      0,
      "The server is the authority and can't be modified by players.",
      1,
    ],
  },

  "mobile-game-development-1": {
    task: "Design touch input",
    goal: "Add on-screen touch buttons for move and jump with thumb-sized hit areas.",
    why: "Touch has no keys. Big, well-placed buttons make mobile controls feel good.",
    result:
      "Left/right and jump buttons at least 48 dp wide that work on a phone.",
    visual: {
      name: "Button node",
      at: [addNode("Button"), addNode("On Click")],
      panel: "Node list",
      steps: [
        [
          "Add Button nodes for left, right and jump.",
          "Node ▸ Button ▸ Add node",
        ],
        [
          "Connect On Click to Move / Jump.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        ["Play on a phone or in the phone layout.", "Create toolbar ▸ Play"],
      ],
      check: "Buttons are easy to hit with a thumb.",
      mistakes: [["Buttons too small.", "Make them at least 48 dp."]],
    },
    unity: {
      name: "On-Screen Button",
      at: [
        ["Hierarchy", "Right-click", "UI", "Button - TextMeshPro"],
        ["Inspector", "Add Component", "On-Screen Button"],
      ],
      panel: "Hierarchy and Inspector",
      docs: "https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/manual/OnScreen.html",
      steps: [
        [
          "Create a UI Button for Jump.",
          "Hierarchy ▸ Right-click ▸ UI ▸ Button - TextMeshPro",
        ],
        [
          "Add On-Screen Button and set Control Path to <Keyboard>/space.",
          "Inspector ▸ Add Component ▸ On-Screen Button",
        ],
        [
          "Add an On-Screen Stick for movement.",
          "Inspector ▸ Add Component ▸ On-Screen Stick",
        ],
        [
          "Test with the Device Simulator.",
          "Window ▸ General ▸ Device Simulator",
        ],
      ],
      check: "Touching the buttons moves and jumps.",
      mistakes: [
        [
          "Buttons don't scale.",
          "Set Canvas Scaler to Scale With Screen Size.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Touch Interface",
      at: [
        [
          "Edit",
          "Project Settings",
          "Engine",
          "Input",
          "Mobile",
          "Default Touch Interface",
        ],
      ],
      panel: "Project Settings",
      docs: UE("setting-up-touch-interface-in-unreal-engine"),
      steps: [
        [
          "Set Default Touch Interface (e.g. DefaultVirtualJoysticks).",
          "Edit ▸ Project Settings ▸ Engine ▸ Input ▸ Mobile",
        ],
        [
          "Tick Always Show Touch Interface to test on desktop.",
          "Edit ▸ Project Settings ▸ Engine ▸ Input ▸ Mobile",
        ],
        ["Play in Mobile Preview.", "Play ▸ ⋮ ▸ Mobile Preview ES3.1"],
      ],
      check: "Virtual joysticks control the character.",
      mistakes: [
        ["Joysticks don't show on PC.", "Tick Always Show Touch Interface."],
      ],
      v: false,
    },
    godot: {
      name: "TouchScreenButton",
      at: [
        ["Scene dock", "+", "TouchScreenButton"],
        [
          "Project",
          "Project Settings",
          "Input Devices",
          "Pointing",
          "Emulate Touch From Mouse",
        ],
      ],
      panel: "Scene dock and Project Settings",
      docs: G + "classes/class_touchscreenbutton.html",
      steps: [
        [
          "Add TouchScreenButton nodes and set Action to ui_left, ui_right, ui_accept.",
          "Scene dock ▸ + ▸ TouchScreenButton",
        ],
        [
          "Give each a Texture Normal and a Shape.",
          "Inspector ▸ Texture Normal / Shape",
        ],
        [
          "Turn on Emulate Touch From Mouse to test on PC.",
          "Project ▸ Project Settings ▸ Input Devices ▸ Pointing",
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Touch buttons trigger the actions.",
      mistakes: [
        ["Nothing happens.", "Set the button's Action to an Input Map action."],
      ],
    },
    q: [
      "choice",
      "What's a good minimum touch target size?",
      ["About 48 dp", "8 px", "Half the screen"],
      0,
      "48 dp fits most thumbs.",
      2,
    ],
  },

  "mobile-game-development-2": {
    task: "Respect safe areas",
    goal: "Keep HUD buttons inside the phone's safe area so notches and rounded corners don't cover them.",
    why: "Notches and gesture bars hide parts of the screen. Safe-area layouts keep controls reachable on every phone.",
    result: "A HUD that stays inside the safe area on a notched phone.",
    visual: noVisual(
      "safe-area setting",
      "keep buttons away from screen edges and test in the phone layout.",
    ),
    unity: {
      name: "Screen.safeArea",
      at: [["Window", "General", "Device Simulator"], newScript],
      panel: "Device Simulator and Code editor",
      docs: U + "ScriptReference/Screen-safeArea.html",
      steps: [
        [
          "Add a SafeArea script to the HUD panel.",
          "Code editor",
          {
            code: [
              "csharp",
              "[RequireComponent(typeof(RectTransform))]\npublic class SafeArea : MonoBehaviour\n{\n    void Start()\n    {\n        var r = Screen.safeArea;\n        var rt = (RectTransform)transform;\n        rt.anchorMin = new Vector2(r.xMin / Screen.width, r.yMin / Screen.height);\n        rt.anchorMax = new Vector2(r.xMax / Screen.width, r.yMax / Screen.height);\n    }\n}",
            ],
          },
        ],
        [
          "Open the Device Simulator and pick a notched phone.",
          "Window ▸ General ▸ Device Simulator",
        ],
        ["Play and check the HUD.", "Toolbar ▸ Play"],
      ],
      check: "No HUD element sits under the notch.",
      mistakes: [
        ["Works only in portrait.", "Re-apply on orientation change."],
      ],
    },
    unreal: {
      name: "Safe Zone",
      at: [["Widget Blueprint", "Palette", "Panel", "Safe Zone"]],
      panel: "Widget Designer Palette",
      docs: UE("umg-safe-zones-in-unreal-engine"),
      steps: [
        [
          "Wrap the HUD in a Safe Zone widget.",
          "Widget Blueprint ▸ Palette ▸ Panel ▸ Safe Zone",
        ],
        [
          "Preview with a device profile.",
          "Widget Designer ▸ Screen Size dropdown",
        ],
        ["Play in Mobile Preview.", "Play ▸ ⋮ ▸ Mobile Preview ES3.1"],
      ],
      check: "The HUD stays inside the safe area.",
      mistakes: [
        ["Safe Zone ignored.", "Put the HUD inside it, not beside it."],
      ],
      v: false,
    },
    godot: {
      name: "get_display_safe_area",
      at: [["Script editor"], ["Scene dock", "+", "MarginContainer"]],
      panel: "Script editor and Scene dock",
      docs:
        G +
        "classes/class_displayserver.html#class-displayserver-method-get-display-safe-area",
      steps: [
        [
          "Wrap the HUD in a MarginContainer.",
          "Scene dock ▸ + ▸ MarginContainer",
        ],
        [
          "Set margins from the safe area.",
          "Script editor",
          {
            code: [
              "gdscript",
              'func _ready():\n\tvar safe := DisplayServer.get_display_safe_area()\n\tvar size := DisplayServer.screen_get_size()\n\tadd_theme_constant_override("margin_top", safe.position.y)\n\tadd_theme_constant_override("margin_left", safe.position.x)\n\tadd_theme_constant_override("margin_right", size.x - safe.end.x)\n\tadd_theme_constant_override("margin_bottom", size.y - safe.end.y)',
            ],
          },
        ],
        ["Export to a phone and check.", "Project ▸ Export… ▸ Android"],
      ],
      check: "The HUD avoids the notch.",
      mistakes: [
        [
          "Same on desktop.",
          "Desktop safe area equals the full screen; test on a phone.",
        ],
      ],
    },
    q: [
      "choice",
      "What hides parts of a phone screen?",
      [
        "Notches, rounded corners and gesture bars",
        "The game's sprites",
        "The audio mixer",
      ],
      0,
      "The safe area excludes those regions.",
      1,
    ],
  },

  "mobile-game-development-3": {
    task: "Profile on a device",
    goal: "Connect the profiler to a real phone and find what costs the most each frame.",
    why: "Phones are much slower than PCs. Profiling on the device shows the real bottleneck.",
    result: "A screenshot of the device profile and the top cost written down.",
    visual: noVisual(
      "device profiler",
      "export to Web and test on your phone's browser, noting any slowdowns.",
    ),
    unity: {
      name: "Profiler (device)",
      at: [
        ["File", "Build Profiles", "Development Build", "Autoconnect Profiler"],
        ["Window", "Analysis", "Profiler"],
      ],
      panel: "Build Profiles and Profiler",
      docs: U + "Manual/profiler-profiling-applications.html",
      steps: [
        [
          "Tick Development Build and Autoconnect Profiler.",
          "File ▸ Build Profiles ▸ Android",
        ],
        [
          "Build And Run to the phone.",
          "File ▸ Build Profiles ▸ Build And Run",
        ],
        [
          "Pick the device in the Profiler's target list.",
          "Window ▸ Analysis ▸ Profiler ▸ target dropdown",
        ],
        [
          "Record and find the most expensive marker.",
          "Profiler ▸ CPU Usage ▸ Hierarchy",
        ],
      ],
      check: "You can name the top cost on the device.",
      mistakes: [
        [
          "Profiler can't connect.",
          "Phone and PC must be on the same network or connected by USB.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Unreal Insights",
      at: [
        ["Tools", "Run Unreal Insights"],
        ["Platforms", "Android", "Package Project"],
      ],
      panel: "Unreal Insights",
      docs: UE("unreal-insights-in-unreal-engine"),
      steps: [
        [
          "Package a Development build for Android.",
          "Platforms ▸ Android ▸ Package Project",
        ],
        [
          "Run with -trace=cpu,gpu,frame and connect Insights.",
          "Tools ▸ Run Unreal Insights",
        ],
        [
          "Find the longest timer in a slow frame.",
          "Unreal Insights ▸ Timing Insights",
        ],
      ],
      check: "You know the top cost on the device.",
      mistakes: [
        ["Shipping build has no trace.", "Profile Development builds."],
      ],
      v: false,
    },
    godot: {
      name: "Remote debug",
      at: [
        ["Debug", "Deploy with Remote Debug"],
        ["Bottom panel", "Debugger", "Profiler"],
      ],
      panel: "Debug menu and Profiler",
      docs: G + "tutorials/scripting/debug/the_profiler.html",
      steps: [
        [
          "Enable Deploy with Remote Debug.",
          "Debug ▸ Deploy with Remote Debug",
        ],
        [
          "One-click deploy to the Android device.",
          "Run bar ▸ Remote Deploy (Android icon)",
        ],
        [
          "Start the Profiler and find the top function.",
          "Bottom panel ▸ Debugger ▸ Profiler ▸ Start",
        ],
      ],
      check: "You know the top cost on the device.",
      mistakes: [["Device not listed.", "Enable USB debugging on the phone."]],
      v: false,
    },
    q: [
      "choice",
      "Why profile on the phone, not the PC?",
      [
        "The phone's real bottleneck can differ from the PC's",
        "PCs can't run profilers",
        "It's faster to build",
      ],
      0,
      "Performance depends on the hardware.",
      4,
    ],
  },

  "mobile-game-development-4": {
    task: "Handle app lifecycle",
    goal: "Pause the game and save when the app goes to the background.",
    why: "Phones interrupt apps with calls and app switches. Pausing and saving prevents lost progress.",
    result: "A game that pauses and saves on background, and resumes paused.",
    visual: noVisual(
      "lifecycle events",
      "keep levels short so an interruption loses little progress.",
    ),
    unity: {
      name: "OnApplicationPause",
      at: [newScript],
      panel: "Code editor",
      docs: U + "ScriptReference/MonoBehaviour.OnApplicationPause.html",
      steps: [
        [
          "Handle pause.",
          "Code editor",
          {
            code: [
              "csharp",
              'void OnApplicationPause(bool paused)\n{\n    if (!paused) return;\n    Time.timeScale = 0;\n    PlayerPrefs.SetInt("score", score);\n    PlayerPrefs.Save();\n}',
            ],
          },
        ],
        ["Build to a phone.", "File ▸ Build Profiles ▸ Build And Run"],
        ["Switch apps, come back, check it's paused and saved.", "Phone"],
      ],
      check: "Progress is saved and the game is paused on return.",
      mistakes: [
        [
          "Game keeps running in the background.",
          "Set Time.timeScale = 0 on pause.",
        ],
      ],
    },
    unreal: {
      name: "Application Lifecycle Component",
      at: [
        ["Components", "Add", "Application Lifecycle"],
        ["Details panel", "Events", "Application Will Deactivate"],
      ],
      panel: "Components and Details",
      steps: [
        [
          "Add an Application Lifecycle component to the Game Mode or Player Controller.",
          "Components ▸ Add ▸ Application Lifecycle",
        ],
        [
          "Bind Application Will Deactivate to pause and save.",
          "Details panel ▸ Events",
          {
            code: [
              "blueprint",
              "Application Will Deactivate → Set Game Paused (true) → Save Game to Slot",
            ],
          },
        ],
        ["Test on device.", "Platforms ▸ Android ▸ Package Project"],
      ],
      check: "The game pauses and saves on background.",
      mistakes: [
        ["Save not written.", "Call Save Game to Slot before returning."],
      ],
      v: false,
    },
    godot: {
      name: "NOTIFICATION_APPLICATION_PAUSED",
      at: [["Script editor"]],
      panel: "Script editor",
      docs: G + "classes/class_mainloop.html",
      steps: [
        [
          "Handle notifications.",
          "Script editor",
          {
            code: [
              "gdscript",
              "func _notification(what):\n\tif what == NOTIFICATION_APPLICATION_PAUSED:\n\t\tget_tree().paused = true\n\t\tsave_game()",
            ],
          },
        ],
        ["Export to a phone.", "Project ▸ Export… ▸ Android"],
        ["Switch apps and return.", "Phone"],
      ],
      check: "The game pauses and saves.",
      mistakes: [
        [
          "Pause menu frozen too.",
          "Set the pause menu's Process Mode to When Paused.",
        ],
      ],
    },
    q: [
      "choice",
      "What should happen when the app goes to the background?",
      ["Pause and save", "Keep playing", "Delete the save"],
      0,
      "Pausing and saving protects progress.",
      1,
    ],
  },

  "ui-ux-for-games-1": {
    task: "Map a player task",
    goal: "List the steps a player takes to start a game, then cut one unnecessary step.",
    why: "Every extra click loses players. Mapping the flow shows what to cut.",
    result: "A flow from launch to play that is one step shorter.",
    visual: {
      name: "Scene list",
      at: [["Create", "Your project", "Scenes"], addNode("Change Scene")],
      panel: "Scenes and Node list",
      steps: [
        ["List your scenes from launch to play.", "Create ▸ Scenes"],
        ["Remove or merge one step.", "Create ▸ Delete scene"],
        [
          "Update Change Scene destinations and Play.",
          "Inspector ▸ Destination scene",
        ],
      ],
      check: "Fewer steps from launch to play.",
      mistakes: [["Broken links.", "Re-check each Change Scene destination."]],
    },
    unity: {
      name: "Scene List",
      at: [["File", "Build Profiles", "Scene List"]],
      panel: "Build Profiles",
      steps: [
        ["Write the flow: launch → menus → play.", "Your notes"],
        [
          "Remove or merge one menu scene.",
          "File ▸ Build Profiles ▸ Scene List",
        ],
        ["Play from the first scene.", "Toolbar ▸ Play"],
      ],
      code: [
        "csharp",
        'SceneManager.LoadScene("Game"); // skip the extra menu',
      ],
      check: "The flow is one step shorter.",
      mistakes: [
        ["Scene missing at runtime.", "Keep needed scenes in the Scene List."],
      ],
      v: false,
    },
    unreal: {
      name: "Open Level",
      at: [["Event Graph", "Right-click", "Open Level (by Name)"]],
      panel: "Event Graph",
      steps: [
        ["Write the flow.", "Your notes"],
        [
          "Remove one menu step and update Open Level.",
          "Event Graph ▸ Right-click ▸ Open Level (by Name)",
        ],
        ["Play from the startup map.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The flow is shorter.",
      mistakes: [
        ["Wrong startup map.", "Set Maps & Modes ▸ Game Default Map."],
      ],
    },
    godot: {
      name: "change_scene_to_file",
      at: [["Project", "Project Settings", "Application", "Run", "Main Scene"]],
      panel: "Project Settings",
      steps: [
        ["Write the flow.", "Your notes"],
        [
          "Remove one step and update scene changes.",
          "Script editor",
          {
            code: [
              "gdscript",
              'get_tree().change_scene_to_file("res://game.tscn")',
            ],
          },
        ],
        ["Run the project.", "Run bar ▸ Run Project (F5)"],
      ],
      check: "The flow is shorter.",
      mistakes: [
        ["Starts in the wrong scene.", "Set Application ▸ Run ▸ Main Scene."],
      ],
    },
    q: [
      "choice",
      "Why map the player's steps?",
      [
        "To find and cut unnecessary steps",
        "To add more menus",
        "To make loading longer",
      ],
      0,
      "Fewer steps keeps players engaged.",
      1,
    ],
  },

  "ui-ux-for-games-2": {
    task: "Establish visual hierarchy",
    goal: "Make the most important HUD value (health) the largest and highest-contrast item.",
    why: "Players glance at the HUD mid-action. Hierarchy tells them where to look first.",
    result: "A HUD where health is read first, score second.",
    visual: {
      name: "Health Bar node",
      at: [addNode("Health Bar"), addNode("Score Label")],
      panel: "Node list",
      steps: [
        ["Add Health Bar and Score Label.", "Node ▸ Health Bar ▸ Add node"],
        ["Make the health bar larger.", "Inspector ▸ Health Bar value"],
        ["Play and glance at the HUD.", "Create toolbar ▸ Play"],
      ],
      check: "Health is the first thing you notice.",
      mistakes: [["Everything same size.", "Make one item clearly dominant."]],
    },
    unity: {
      name: "Canvas",
      at: [
        ["Hierarchy", "Right-click", "UI", "Slider"],
        ["Hierarchy", "Right-click", "UI", "Text - TextMeshPro"],
      ],
      panel: "Hierarchy and Inspector",
      steps: [
        [
          "Add a health Slider and a score text.",
          "Hierarchy ▸ Right-click ▸ UI ▸ Slider",
        ],
        [
          "Make health larger and higher contrast.",
          "Inspector ▸ Rect Transform / Image ▸ Color",
        ],
        ["Play and glance.", "Toolbar ▸ Play"],
      ],
      check: "Health reads first.",
      mistakes: [["Low contrast.", "Use light on dark or dark on light."]],
    },
    unreal: {
      name: "Progress Bar",
      at: [["Widget Blueprint", "Palette", "Common", "Progress Bar"]],
      panel: "Widget Designer",
      steps: [
        [
          "Add a Progress Bar and a Text.",
          "Widget Blueprint ▸ Palette ▸ Common ▸ Progress Bar",
        ],
        [
          "Make the bar larger and higher contrast.",
          "Details panel ▸ Appearance",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Health reads first.",
      mistakes: [["Bar not updating.", "Bind Percent to health ÷ max."]],
    },
    godot: {
      name: "ProgressBar",
      at: [
        ["Scene dock", "+", "ProgressBar"],
        ["Scene dock", "+", "Label"],
      ],
      panel: "Scene dock and Inspector",
      steps: [
        ["Add a ProgressBar and a Label.", "Scene dock ▸ + ▸ ProgressBar"],
        [
          "Make the bar larger; increase the label font contrast.",
          "Inspector ▸ Theme Overrides",
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Health reads first.",
      mistakes: [["Label hard to read.", "Add an outline in Theme Overrides."]],
    },
    q: [
      "choice",
      "Which HUD item should usually be most prominent?",
      [
        "The one players need most often in a hurry (e.g. health)",
        "The game version",
        "The credits",
      ],
      0,
      "Hierarchy follows importance.",
      2,
    ],
  },

  "ui-ux-for-games-3": {
    task: "Support several input methods",
    goal: "Make your menu work with mouse, keyboard and gamepad.",
    why: "Players switch devices. Menus that only work with a mouse block gamepad and keyboard players.",
    result:
      "A menu you can navigate with arrows/D-pad and confirm with Enter/A.",
    visual: noVisual(
      "gamepad navigation",
      "make sure every Button can also be triggered by a key.",
    ),
    unity: {
      name: "Event System navigation",
      at: [
        ["Hierarchy", "EventSystem"],
        ["Inspector", "Button", "Navigation", "Visualize"],
      ],
      panel: "Hierarchy and Inspector",
      docs: "https://docs.unity3d.com/Packages/com.unity.ugui@2.0/manual/script-SelectableNavigation.html",
      steps: [
        [
          "Set the EventSystem's First Selected to the Play button.",
          "Hierarchy ▸ EventSystem ▸ Inspector ▸ First Selected",
        ],
        [
          "Check Navigation with Visualize.",
          "Inspector ▸ Button ▸ Navigation ▸ Visualize",
        ],
        ["Play and navigate with arrows and a gamepad.", "Toolbar ▸ Play"],
      ],
      check: "Arrows and D-pad move focus; Enter/A presses.",
      mistakes: [["Nothing selected with gamepad.", "Set First Selected."]],
    },
    unreal: {
      name: "Set Keyboard Focus",
      at: [
        ["Event Graph", "Right-click", "Set User Focus"],
        ["Widget Blueprint", "Details panel", "Navigation"],
      ],
      panel: "Widget Blueprint",
      steps: [
        [
          "On Construct, focus the Play button.",
          "Event Graph ▸ Right-click ▸ Set User Focus",
        ],
        [
          "Check Navigation rules on buttons.",
          "Widget Blueprint ▸ Details panel ▸ Navigation",
        ],
        ["Play with keyboard and gamepad.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Focus moves with D-pad.",
      mistakes: [
        ["Input mode stuck on game.", "Use Set Input Mode Game and UI."],
      ],
      v: false,
    },
    godot: {
      name: "grab_focus",
      at: [["Inspector", "Control", "Focus", "Neighbor"]],
      panel: "Inspector",
      docs: G + "tutorials/ui/gui_navigation.html",
      steps: [
        [
          "Call grab_focus on the first button.",
          "Script editor",
          { code: ["gdscript", "func _ready():\n\t$PlayButton.grab_focus()"] },
        ],
        ["Check Focus Neighbors.", "Inspector ▸ Control ▸ Focus ▸ Neighbor"],
        ["Run with keyboard and gamepad.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "ui_up/ui_down move focus; ui_accept presses.",
      mistakes: [["No focus outline.", "Set a focus style in the theme."]],
    },
    q: [
      "choice",
      "What must a gamepad menu have?",
      [
        "A focused element at start and clear navigation",
        "Mouse hover effects only",
        "Hidden buttons",
      ],
      0,
      "Without focus, a gamepad can't select anything.",
      1,
    ],
  },

  "ui-ux-for-games-4": {
    task: "Test accessibility",
    goal: "Check text size, colour contrast and subtitles, and fix one issue.",
    why: "Accessible games reach more players and are easier for everyone to read.",
    result:
      "A HUD with readable text and at least 4.5:1 contrast, plus one fix.",
    visual: {
      name: "Show Text node",
      at: [addNode("Show Text")],
      panel: "Node list and Settings",
      notes:
        "Settings ▸ Appearance in this app also has text size and a dyslexia-friendly font to compare.",
      steps: [
        [
          "Check every Show Text is readable on the background.",
          "Create toolbar ▸ Play",
        ],
        ["Raise contrast or size where it isn't.", "Inspector"],
        ["Play again.", "Create toolbar ▸ Play"],
      ],
      check: "All text is readable.",
      mistakes: [
        ["Colour-only cues.", "Add an icon or text as well as colour."],
      ],
    },
    unity: {
      name: "Text size and contrast",
      at: [
        ["Inspector", "TextMeshPro", "Font Size"],
        ["Game view", "Aspect / scale"],
      ],
      panel: "Inspector and Game view",
      steps: [
        [
          "Raise HUD Font Size to at least 28 at 1080p.",
          "Inspector ▸ TextMeshPro ▸ Font Size",
        ],
        [
          "Check text/background contrast ≥ 4.5:1 with a contrast checker.",
          "Your notes",
        ],
        ["Add a subtitles option.", "Code editor"],
        ["Play at a small window size.", "Toolbar ▸ Play"],
      ],
      check: "Text is readable at small sizes; contrast ≥ 4.5:1.",
      mistakes: [
        ["Small text on mobile.", "Test on the smallest target screen."],
      ],
    },
    unreal: {
      name: "Colorblind mode",
      at: [
        ["Event Graph", "Right-click", "Set Color Deficiency Type"],
        ["Widget Blueprint", "Details panel", "Font", "Size"],
      ],
      panel: "Event Graph and Widget Designer",
      steps: [
        [
          "Raise font sizes in widgets.",
          "Widget Blueprint ▸ Details panel ▸ Font ▸ Size",
        ],
        [
          "Preview with Set Color Deficiency Type.",
          "Event Graph ▸ Right-click ▸ Set Color Deficiency Type",
        ],
        ["Play and check readability.", "Level Editor toolbar ▸ Play"],
      ],
      check: "HUD is readable for colour-blind previews.",
      mistakes: [["Red/green only cues.", "Add shapes or labels."]],
      v: false,
    },
    godot: {
      name: "Theme font size",
      at: [
        ["Inspector", "Theme Overrides", "Font Sizes"],
        ["Project", "Project Settings", "GUI", "Theme", "Custom"],
      ],
      panel: "Inspector and Project Settings",
      steps: [
        [
          "Raise font sizes via Theme Overrides.",
          "Inspector ▸ Theme Overrides ▸ Font Sizes",
        ],
        ["Check contrast ≥ 4.5:1.", "Your notes"],
        ["Run at a small window size.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Text is readable; contrast passes.",
      mistakes: [
        [
          "Per-node overrides everywhere.",
          "Use a project Theme for consistency.",
        ],
      ],
    },
    q: [
      "choice",
      "What's the minimum recommended text contrast ratio?",
      ["4.5:1", "1.2:1", "2:1"],
      0,
      "4.5:1 is the WCAG AA level for normal text.",
      2,
    ],
  },

  "optimization-performance-1": {
    task: "Measure a baseline",
    goal: "Record the frame time in a busy scene before optimising anything.",
    why: "Without a baseline you can't tell if a change helped. Measure first, then optimise.",
    result: "A note with average and worst frame time for one scene.",
    visual: noVisual(
      "profiler",
      "play your busiest scene and note if it ever stutters.",
    ),
    unity: {
      name: "Profiler",
      at: [["Window", "Analysis", "Profiler"]],
      panel: "Profiler window",
      docs: U + "Manual/Profiler.html",
      steps: [
        ["Open the Profiler.", "Window ▸ Analysis ▸ Profiler"],
        ["Play the busiest scene for 30 s with Record on.", "Toolbar ▸ Play"],
        ["Note average and worst CPU frame time.", "Profiler ▸ CPU Usage"],
      ],
      check: "You have a written baseline.",
      mistakes: [
        ["Measuring in the Editor only.", "Confirm with a development build."],
      ],
    },
    unreal: {
      name: "stat unit",
      at: [
        ["Viewport", "Console (`)", "stat unit"],
        ["Viewport", "Console (`)", "stat fps"],
      ],
      panel: "Console",
      docs: UE("stat-commands-in-unreal-engine"),
      steps: [
        ["Play the busiest level.", "Level Editor toolbar ▸ Play"],
        ["Run stat unit.", "Console (`) ▸ stat unit"],
        ["Note Frame, Game, Draw and GPU times.", "Viewport"],
      ],
      check: "You have a written baseline.",
      mistakes: [
        ["Editor overhead.", "Use Standalone Game for cleaner numbers."],
      ],
    },
    godot: {
      name: "Profiler",
      at: [["Bottom panel", "Debugger", "Profiler"]],
      panel: "Debugger panel",
      docs: G + "tutorials/scripting/debug/the_profiler.html",
      steps: [
        ["Run the busiest scene.", "Run bar ▸ Run Current Scene (F6)"],
        [
          "Start the Profiler for 30 s.",
          "Bottom panel ▸ Debugger ▸ Profiler ▸ Start",
        ],
        ["Note Frame Time average and peak.", "Profiler graph"],
      ],
      check: "You have a written baseline.",
      mistakes: [["Profiling a quiet scene.", "Profile the busiest moment."]],
    },
    q: [
      "choice",
      "What should you do before optimising?",
      ["Measure a baseline", "Rewrite everything", "Lower all settings"],
      0,
      "A baseline shows whether a change helps.",
      3,
    ],
  },

  "optimization-performance-2": {
    task: "Find the bottleneck",
    goal: "Use the profiler to decide whether the CPU or the GPU is limiting the frame rate.",
    why: "Optimising the wrong side wastes time. Find the real bottleneck first.",
    result: "A note saying CPU- or GPU-bound, with the top cost named.",
    visual: noVisual(
      "profiler",
      "remove half the objects and see if the game runs smoother.",
    ),
    unity: {
      name: "Profiler Hierarchy",
      at: [
        ["Window", "Analysis", "Profiler"],
        ["Profiler", "CPU Usage", "Hierarchy"],
      ],
      panel: "Profiler window",
      steps: [
        ["Record a slow moment.", "Window ▸ Analysis ▸ Profiler"],
        [
          "Click a slow frame; sort Hierarchy by Total.",
          "Profiler ▸ CPU Usage ▸ Hierarchy",
        ],
        [
          "If Gfx.WaitForPresent dominates, you are GPU-bound.",
          "Profiler ▸ CPU Usage",
        ],
      ],
      check: "You can name the top cost and the bound side.",
      mistakes: [["Reading one frame only.", "Check several slow frames."]],
    },
    unreal: {
      name: "stat unit / ProfileGPU",
      at: [
        ["Viewport", "Console (`)", "stat unit"],
        ["Viewport", "Console (`)", "ProfileGPU"],
      ],
      panel: "Console",
      steps: [
        [
          "Run stat unit and compare Game, Draw and GPU.",
          "Console (`) ▸ stat unit",
        ],
        ["If GPU is highest, run ProfileGPU.", "Console (`) ▸ ProfileGPU"],
        ["Note the top pass or function.", "GPU Visualizer"],
      ],
      check: "You know which side limits the frame.",
      mistakes: [
        ["Frame ≈ GPU but you optimise Blueprints.", "Fix the GPU cost first."],
      ],
      v: false,
    },
    godot: {
      name: "Visual Profiler",
      at: [["Bottom panel", "Debugger", "Visual Profiler"]],
      panel: "Debugger panel",
      steps: [
        [
          "Start the Visual Profiler.",
          "Bottom panel ▸ Debugger ▸ Visual Profiler",
        ],
        ["Compare CPU and GPU time per frame.", "Visual Profiler graph"],
        ["Note the top item on the bound side.", "Visual Profiler list"],
      ],
      check: "You know CPU- or GPU-bound.",
      mistakes: [
        [
          "Only using the script Profiler.",
          "Rendering costs show in the Visual Profiler.",
        ],
      ],
    },
    q: [
      "choice",
      "Why find the bottleneck first?",
      [
        "Optimising the wrong side doesn't help",
        "Profilers are required by stores",
        "It makes builds smaller",
      ],
      0,
      "Fix the side that is actually slow.",
      2,
    ],
  },

  "optimization-performance-3": {
    task: "Reduce allocations",
    goal: "Reuse bullets with an object pool instead of creating and destroying them.",
    why: "Creating and destroying objects every frame causes garbage-collection stutters. Pools reuse objects.",
    result: "Shooting that creates no new objects after warm-up.",
    practice: [
      "Practise in Code Practice: Start a projectile",
      "/code-lab?track=unity&exercise=unity-5",
    ],
    visual: noVisual(
      "object pooling",
      "limit Spawn with a Timer so few objects exist at once.",
    ),
    unity: {
      name: "ObjectPool<T>",
      at: [newScript, ["Window", "Analysis", "Profiler", "Memory"]],
      panel: "Code editor and Profiler",
      docs: U + "ScriptReference/Pool.ObjectPool_1.html",
      steps: [
        [
          "Create a pool.",
          "Code editor",
          {
            code: [
              "csharp",
              "using UnityEngine.Pool;\n\nObjectPool<GameObject> pool;\nvoid Awake() => pool = new ObjectPool<GameObject>(\n    () => Instantiate(bullet),\n    b => b.SetActive(true),\n    b => b.SetActive(false));\n\npublic GameObject Fire() => pool.Get();\npublic void Return(GameObject b) => pool.Release(b);",
            ],
          },
        ],
        ["Release bullets instead of destroying them.", "Code editor"],
        [
          "Check GC Alloc in the Profiler while firing.",
          "Window ▸ Analysis ▸ Profiler ▸ CPU Usage ▸ GC Alloc",
        ],
      ],
      check: "GC Alloc stays at 0 while shooting after warm-up.",
      mistakes: [
        [
          "Pooled bullets keep old velocity.",
          "Reset state in the Get callback.",
        ],
      ],
    },
    unreal: {
      name: "Pooling actors",
      at: [["Event Graph", "Right-click", "Set Actor Hidden In Game"]],
      panel: "Event Graph",
      notes:
        "Unreal has no general Blueprint pool; reuse actors by hiding and disabling them.",
      steps: [
        [
          "Spawn 20 bullets at BeginPlay into an array.",
          "Event Graph ▸ Right-click ▸ Spawn Actor from Class",
        ],
        [
          "To fire, take a hidden one, unhide and enable it.",
          "Event Graph ▸ Right-click ▸ Set Actor Hidden In Game",
        ],
        ["On hit, hide and disable instead of Destroy.", "Event Graph"],
      ],
      check: "No new bullets spawn during play.",
      mistakes: [
        [
          "Hidden bullets still collide.",
          "Also call Set Actor Enable Collision (false).",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Reusing nodes",
      at: [["Script editor"]],
      panel: "Script editor",
      notes:
        "Godot uses reference counting for most objects, but reusing nodes still avoids instantiate costs.",
      steps: [
        [
          "Instantiate bullets once into an array.",
          "Script editor",
          {
            code: [
              "gdscript",
              "var pool: Array[Node2D] = []\nfunc _ready():\n\tfor i in 20:\n\t\tvar b = bullet_scene.instantiate()\n\t\tb.hide(); b.set_process(false)\n\t\tadd_child(b); pool.append(b)\n\nfunc fire():\n\tfor b in pool:\n\t\tif not b.visible:\n\t\t\tb.show(); b.set_process(true); return b",
            ],
          },
        ],
        ["Hide bullets instead of queue_free().", "Script editor"],
        [
          "Check Object count in Monitors.",
          "Bottom panel ▸ Debugger ▸ Monitors ▸ Object",
        ],
      ],
      check: "Object count stays flat while shooting.",
      mistakes: [["Hidden bullets still hit.", "Disable their collision too."]],
    },
    q: [
      "choice",
      "What does an object pool do?",
      [
        "Reuses objects instead of creating and destroying them",
        "Adds water to the level",
        "Groups sounds",
      ],
      0,
      "Reuse avoids allocation spikes.",
      1,
    ],
  },

  "optimization-performance-4": {
    task: "Document a regression",
    goal: "When performance gets worse, record the before/after numbers and the change that caused it.",
    why: "Written regressions stop the same slowdown coming back and help others fix it fast.",
    result: "A short report: scene, before, after, cause and fix.",
    visual: {
      name: "Project history",
      at: [["Create", "Your project", "Undo"]],
      panel: "Create toolbar",
      steps: [
        ["Note when the game started feeling slower.", "Your notes"],
        [
          "Undo recent changes one at a time and Play.",
          "Create toolbar ▸ Undo",
        ],
        ["Write down the change that caused it.", "Your notes"],
      ],
      check: "You know which change slowed the game.",
      mistakes: [["Undoing many at once.", "Undo one change per test."]],
    },
    unity: {
      name: "Profile Analyzer",
      at: [["Window", "Analysis", "Profile Analyzer"]],
      panel: "Profile Analyzer",
      docs: "https://docs.unity3d.com/Packages/com.unity.performance.profile-analyzer@1.2/manual/index.html",
      steps: [
        [
          "Save a profile before and after the change.",
          "Window ▸ Analysis ▸ Profiler ▸ Save",
        ],
        [
          "Compare them in Profile Analyzer.",
          "Window ▸ Analysis ▸ Profile Analyzer ▸ Compare",
        ],
        ["Write the report.", "Your notes"],
      ],
      check: "The report names the change and the cost.",
      mistakes: [
        ["Menu missing.", "Install Profile Analyzer from the Package Manager."],
      ],
      v: false,
    },
    unreal: {
      name: "Unreal Insights compare",
      at: [["Tools", "Run Unreal Insights"]],
      panel: "Unreal Insights",
      steps: [
        ["Capture a trace before and after.", "Tools ▸ Run Unreal Insights"],
        ["Compare frame times.", "Unreal Insights ▸ Timing Insights"],
        ["Write the report.", "Your notes"],
      ],
      check: "The report has before/after numbers.",
      mistakes: [["Different test paths.", "Repeat exactly the same actions."]],
      v: false,
    },
    godot: {
      name: "Profiler export",
      at: [
        ["Bottom panel", "Debugger", "Profiler"],
        ["Bottom panel", "Debugger", "Monitors"],
      ],
      panel: "Debugger panel",
      steps: [
        [
          "Record the Profiler before and after.",
          "Bottom panel ▸ Debugger ▸ Profiler",
        ],
        ["Note frame time for both.", "Profiler graph"],
        ["Write the report.", "Your notes"],
      ],
      check: "The report has before/after numbers.",
      mistakes: [["Guessing the cause.", "Test one change at a time."]],
    },
    q: [
      "choice",
      "What should a regression report include?",
      [
        "Before and after numbers and the change that caused it",
        "Only 'it feels slower'",
        "A screenshot of the title screen",
      ],
      0,
      "Numbers and a cause make it fixable.",
      3,
    ],
  },

  "building-a-game-dev-portfolio-1": {
    task: "Select your best projects",
    goal: "Pick 3 projects that show different skills and are playable.",
    why: "Reviewers look at a few projects briefly. Three strong, varied pieces beat ten unfinished ones.",
    result: "A list of 3 projects with the skill each one shows.",
    visual: {
      name: "Projects",
      at: [["Create", "Projects"]],
      panel: "Create",
      steps: [
        ["Open your projects list.", "Create ▸ Projects"],
        ["Pick three that work and differ.", "Your notes"],
        ["Play each once to confirm.", "Create toolbar ▸ Play"],
      ],
      check: "Three playable, different projects are chosen.",
      mistakes: [["Picking unfinished work.", "Only pick playable projects."]],
    },
    unity: {
      name: "Build",
      at: [["File", "Build Profiles"]],
      panel: "Build Profiles",
      steps: [
        ["List your projects and the skill each shows.", "Your notes"],
        ["Open each and build it.", "File ▸ Build Profiles ▸ Build"],
        ["Keep the three best.", "Your notes"],
      ],
      check: "Three playable builds.",
      mistakes: [["Builds fail.", "Fix or drop that project."]],
      v: false,
    },
    unreal: {
      name: "Package",
      at: [["Platforms", "Windows", "Package Project"]],
      panel: "Platforms menu",
      steps: [
        ["List projects and skills.", "Your notes"],
        ["Package each.", "Platforms ▸ Windows ▸ Package Project"],
        ["Keep the three best.", "Your notes"],
      ],
      check: "Three playable builds.",
      mistakes: [["Huge downloads.", "Prefer video plus a smaller build."]],
    },
    godot: {
      name: "Export",
      at: [["Project", "Export…"]],
      panel: "Export dialog",
      steps: [
        ["List projects and skills.", "Your notes"],
        ["Export each (Web is easy to share).", "Project ▸ Export… ▸ Web"],
        ["Keep the three best.", "Your notes"],
      ],
      check: "Three playable exports.",
      mistakes: [["Missing templates.", "Editor ▸ Manage Export Templates."]],
    },
    q: [
      "choice",
      "How many projects should a starter portfolio feature?",
      [
        "About three strong, varied ones",
        "Every project you've ever started",
        "One unfinished project",
      ],
      0,
      "Few, strong and varied.",
      2,
    ],
  },

  "building-a-game-dev-portfolio-2": {
    task: "Capture evidence",
    goal: "Record a 30–60 s gameplay clip and 3 screenshots for each project.",
    why: "Many reviewers won't download a build. A short clip proves the game works in seconds.",
    result: "A clip and three screenshots per project.",
    visual: {
      name: "Play",
      at: [["Create", "Your project", "Play"]],
      panel: "Create toolbar",
      steps: [
        ["Play the project.", "Create toolbar ▸ Play"],
        [
          "Record 30–60 s with your OS recorder (Win+Alt+R on Windows).",
          "Game Bar",
        ],
        ["Take 3 screenshots.", "Your OS screenshot tool"],
      ],
      check: "Clip and screenshots show real gameplay.",
      mistakes: [["Long intro.", "Start the clip in the action."]],
    },
    unity: {
      name: "Recorder",
      at: [["Window", "General", "Recorder", "Recorder Window"]],
      panel: "Recorder window",
      docs: "https://docs.unity3d.com/Packages/com.unity.recorder@5.1/manual/index.html",
      steps: [
        [
          "Install Recorder and open the window.",
          "Window ▸ General ▸ Recorder ▸ Recorder Window",
        ],
        [
          "Add a Movie recorder and an Image recorder.",
          "Recorder ▸ Add Recorder",
        ],
        ["Play and record.", "Recorder ▸ Start Recording"],
      ],
      check: "You have an MP4 and screenshots.",
      mistakes: [["Recorder missing.", "Install it from the Package Manager."]],
      v: false,
    },
    unreal: {
      name: "HighResShot",
      at: [["Viewport", "Console (`)", "HighResShot 1"]],
      panel: "Console",
      steps: [
        [
          "Play and record with your OS recorder.",
          "Level Editor toolbar ▸ Play",
        ],
        ["Take screenshots with HighResShot 1.", "Console (`) ▸ HighResShot 1"],
        [
          "Find them in Saved/Screenshots.",
          "Project folder ▸ Saved ▸ Screenshots",
        ],
      ],
      check: "Clip and screenshots captured.",
      mistakes: [
        [
          "Editor UI in shots.",
          "Press F11 for immersive mode or use Standalone Game.",
        ],
      ],
    },
    godot: {
      name: "Movie Maker",
      at: [
        ["Run bar", "Movie Maker mode"],
        ["Project", "Project Settings", "Editor", "Movie Writer"],
      ],
      panel: "Run bar and Project Settings",
      docs: G + "tutorials/animation/creating_movies.html",
      steps: [
        [
          "Set a Movie File path.",
          "Project ▸ Project Settings ▸ Editor ▸ Movie Writer",
        ],
        ["Turn on Movie Maker mode and run.", "Run bar ▸ Movie Maker mode"],
        [
          "Save screenshots from code or your OS tool.",
          "Your OS screenshot tool",
        ],
      ],
      check: "You have a clip and screenshots.",
      mistakes: [["AVI too large.", "Convert to MP4 after recording."]],
    },
    q: [
      "choice",
      "Why include a gameplay clip?",
      [
        "Reviewers can see the game work without downloading",
        "Clips replace builds entirely",
        "Stores require it",
      ],
      0,
      "A clip proves it works in seconds.",
      1,
    ],
  },

  "building-a-game-dev-portfolio-3": {
    task: "Write a case study",
    goal: "Write one page per project: goal, your role, one problem you solved and what you'd change.",
    why: "Case studies show how you think, not just what you made.",
    result: "A one-page case study for each project.",
    visual: {
      name: "Project notes",
      at: [["Create", "Your project", "Inspector", "Project name"]],
      panel: "Inspector",
      steps: [
        ["Open the project and recall its goal.", "Create ▸ Projects"],
        ["Write goal, role, problem, change.", "Your notes"],
        ["Add one screenshot.", "Your notes"],
      ],
      check: "Each case study fits on one page.",
      mistakes: [
        ["Feature list only.", "Explain one problem and how you solved it."],
      ],
    },
    unity: {
      name: "Code reference",
      at: [["Project", "Scripts"]],
      panel: "Project window",
      steps: [
        ["Pick one script that solved a real problem.", "Project ▸ Scripts"],
        ["Explain the problem and your solution.", "Your notes"],
        ["Include a short snippet.", "Your notes"],
      ],
      check: "The case study explains a real problem.",
      mistakes: [["Huge code dumps.", "Keep snippets under 15 lines."]],
    },
    unreal: {
      name: "Blueprint screenshot",
      at: [["Blueprint editor", "Event Graph"]],
      panel: "Blueprint editor",
      steps: [
        ["Pick a Blueprint that solved a problem.", "Content Browser"],
        ["Screenshot the key graph section.", "Blueprint editor ▸ Event Graph"],
        ["Explain it.", "Your notes"],
      ],
      check: "The case study explains one problem.",
      mistakes: [
        ["Unreadable graph image.", "Zoom so node titles are legible."],
      ],
    },
    godot: {
      name: "Script reference",
      at: [["FileSystem dock", "Scripts"]],
      panel: "FileSystem dock",
      steps: [
        ["Pick a script that solved a problem.", "FileSystem dock"],
        ["Explain the problem and solution.", "Your notes"],
        ["Include a short snippet.", "Your notes"],
      ],
      check: "The case study explains one problem.",
      mistakes: [["No reflection.", "Add what you would change."]],
    },
    q: [
      "choice",
      "What makes a case study useful?",
      [
        "One real problem and how you solved it",
        "A list of every feature",
        "Only screenshots",
      ],
      0,
      "It shows how you think.",
      2,
    ],
  },

  "building-a-game-dev-portfolio-4": {
    task: "Publish your portfolio",
    goal: "Publish a portfolio page with your 3 projects, clips, case studies and contact link.",
    why: "A single link is easy to share in applications and on social media.",
    result: "A live portfolio URL that loads fast and works on a phone.",
    visual: {
      name: "Export to Web",
      at: [["Create", "Your project", "Export to Web"]],
      panel: "Create toolbar",
      steps: [
        ["Export each project to Web.", "Create toolbar ▸ Export to Web"],
        ["Upload builds and clips to your portfolio host.", "Portfolio host"],
        ["Open the page on a phone.", "Phone browser"],
      ],
      check: "The page loads on a phone and links work.",
      mistakes: [["Broken links.", "Click every link after publishing."]],
    },
    unity: {
      name: "Web build",
      at: [["File", "Build Profiles", "Web", "Build"]],
      panel: "Build Profiles",
      steps: [
        ["Build each project for Web.", "File ▸ Build Profiles ▸ Web ▸ Build"],
        ["Upload builds, clips and case studies.", "Portfolio host"],
        ["Test on a phone.", "Phone browser"],
      ],
      check: "The portfolio page works.",
      mistakes: [
        [
          "Web build won't load.",
          "Check the host serves .br/.gz correctly or enable Decompression Fallback.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Video + download",
      at: [["Platforms", "Windows", "Package Project"]],
      panel: "Platforms menu",
      notes:
        "Unreal 5 has no web export; share videos and downloadable builds.",
      steps: [
        ["Package each project.", "Platforms ▸ Windows ▸ Package Project"],
        ["Upload clips and downloads.", "Portfolio host"],
        ["Test on a phone.", "Phone browser"],
      ],
      check: "The portfolio page works.",
      mistakes: [["Only downloads.", "Lead with videos."]],
    },
    godot: {
      name: "Web export",
      at: [["Project", "Export…", "Web"]],
      panel: "Export dialog",
      steps: [
        ["Export each project for Web.", "Project ▸ Export… ▸ Web"],
        ["Upload builds, clips and case studies.", "Portfolio host"],
        ["Test on a phone.", "Phone browser"],
      ],
      check: "The portfolio page works.",
      mistakes: [
        [
          "Blank web build.",
          "Turn off Thread Support or enable cross-origin isolation.",
        ],
      ],
    },
    q: [
      "choice",
      "What's the final check before sharing your portfolio?",
      [
        "Open it on a phone and click every link",
        "Make it longer",
        "Remove contact details",
      ],
      0,
      "Many reviewers open links on phones.",
      3,
    ],
  },
};

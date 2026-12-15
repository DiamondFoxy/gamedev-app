// Tutorials: C#, Pixel Art, Audio, Level Design, Game Jam, Unity 3D.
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

export default {
  "c-for-game-developers-1": {
    task: "Store state in variables",
    goal: "Store the player's health in a variable and lower it when they take damage.",
    why: "Variables are the game's memory. Health, score and ammo are all variables that change while you play.",
    result:
      "A health value you can see in the Inspector that drops by 10 each time you press H.",
    practice: [
      "Practise in Code Practice (Unity track)",
      "/code-lab?track=unity",
    ],
    visual: {
      name: "Set Variable node",
      at: [addNode("Set Variable"), addNode("Get Variable")],
      panel: "Node list and Inspector",
      steps: [
        [
          "Add a Set Variable node named health with value 100.",
          "Node ▸ Set Variable ▸ Add node",
        ],
        [
          "Connect On Start to it.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        ["Add a Health Bar node to show it.", "Node ▸ Health Bar ▸ Add node"],
        ["Press Play.", "Create toolbar ▸ Play"],
      ],
      code: [
        "nodes",
        "On Start → Set Variable (health = 100)\nHealth Bar shows health",
      ],
      check: "The health bar starts full.",
      mistakes: [
        [
          "The name differs between nodes.",
          "Use exactly the same variable name in Set and Get.",
        ],
      ],
    },
    unity: {
      name: "[SerializeField] field",
      at: [newScript, ["Inspector", "your script", "Health"]],
      panel: "Project window and Inspector",
      docs: U + "Manual/variables-in-scripts.html",
      steps: [
        ["Create a script named Health.", newScript.join(" ▸ ")],
        [
          "Add a health variable and a damage method.",
          "Code editor",
          {
            code: [
              "csharp",
              'using UnityEngine;\nusing UnityEngine.InputSystem;\n\npublic class Health : MonoBehaviour\n{\n    [SerializeField] int health = 100;\n\n    void Update()\n    {\n        if (Keyboard.current.hKey.wasPressedThisFrame)\n            TakeDamage(10);\n    }\n\n    void TakeDamage(int amount)\n    {\n        health -= amount;\n        Debug.Log("Health: " + health);\n    }\n}',
            ],
          },
        ],
        [
          "Attach it to Player and watch Health in the Inspector.",
          "Inspector ▸ Health ▸ Health",
        ],
        [
          "Press Play and press H.",
          "Toolbar ▸ Play",
          { see: "Health drops by 10 each press." },
        ],
      ],
      check: "Health drops by 10 each time you press H.",
      mistakes: [
        [
          "The field doesn't show in the Inspector.",
          "Add [SerializeField] or make it public.",
        ],
      ],
    },
    unreal: {
      name: "Blueprint variable",
      at: [
        ["My Blueprint", "Variables", "+"],
        ["Details panel", "Variable Type", "Integer"],
      ],
      panel: "My Blueprint and Details",
      docs: UE("blueprint-variables-in-unreal-engine"),
      steps: [
        [
          "Add an Integer variable named Health with default 100.",
          "My Blueprint ▸ Variables ▸ +",
        ],
        [
          "On a key press, subtract 10.",
          "Event Graph",
          {
            code: [
              "blueprint",
              "Keyboard Event H → Set Health (Health − 10) → Print String (Health)",
            ],
          },
        ],
        ["Compile and Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The printed health drops by 10 each press.",
      mistakes: [
        [
          "Default value is 0.",
          "Compile first, then set Default Value in Details.",
        ],
      ],
    },
    godot: {
      name: "@export var",
      at: [
        ["Inspector", "Script", "New Script"],
        ["Inspector", "Script Variables"],
      ],
      panel: "Script editor and Inspector",
      docs: G + "tutorials/scripting/gdscript/gdscript_exports.html",
      steps: [
        ["Attach a script to the player.", "Inspector ▸ Script ▸ New Script"],
        [
          "Add an exported health variable.",
          "Script editor",
          {
            code: [
              "gdscript",
              '@export var health := 100\n\nfunc _unhandled_input(event):\n\tif event is InputEventKey and event.pressed and event.keycode == KEY_H:\n\t\thealth -= 10\n\t\tprint("Health: ", health)',
            ],
          },
        ],
        ["Run and press H.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The Output shows health dropping by 10.",
      mistakes: [["Variable not in the Inspector.", "Add @export before var."]],
    },
    q: [
      "choice",
      "What is a variable?",
      [
        "A named value the game can read and change",
        "A picture on screen",
        "A type of collider",
      ],
      0,
      "Variables store values like health or score.",
      2,
    ],
  },

  "c-for-game-developers-2": {
    task: "Use a condition and a loop",
    goal: "Use an if statement to end the game at 0 health and a loop to spawn 5 coins.",
    why: "Conditions make decisions; loops repeat work. Together they run most game rules.",
    result:
      "Five coins spawned in a row at start, and a Game Over message when health reaches 0.",
    practice: [
      "Practise in Code Practice: Start a projectile",
      "/code-lab?track=unity&exercise=unity-5",
    ],
    visual: {
      name: "If node",
      at: [addNode("If"), addNode("Compare")],
      panel: "Node list",
      steps: [
        ["Add Compare (health ≤ 0) and If.", "Node ▸ Compare ▸ Add node"],
        [
          "Connect If to Game Over Screen.",
          "Node ▸ Game Over Screen ▸ Add node",
        ],
        [
          "Add Every X Seconds → Spawn to repeat spawning.",
          "Node ▸ Every X Seconds ▸ Add node",
        ],
        ["Press Play.", "Create toolbar ▸ Play"],
      ],
      code: [
        "nodes",
        "Compare (health ≤ 0) → If → Game Over Screen\nEvery X Seconds (1) → Spawn",
      ],
      check: "The game ends at 0 health, and items keep spawning.",
      mistakes: [
        ["Game Over shows at start.", "Check the comparison direction."],
      ],
    },
    unity: {
      name: "if / for",
      at: [newScript, ["Inspector", "your script"]],
      panel: "Code editor and Inspector",
      docs: "https://learn.microsoft.com/dotnet/csharp/language-reference/statements/iteration-statements",
      steps: [
        [
          "Create a Spawner script with a coin prefab field.",
          newScript.join(" ▸ "),
        ],
        [
          "Spawn 5 coins in a for loop.",
          "Code editor",
          {
            code: [
              "csharp",
              "[SerializeField] GameObject coin;\n\nvoid Start()\n{\n    for (int i = 0; i < 5; i++)\n        Instantiate(coin, new Vector3(i * 1.5f, 1, 0), Quaternion.identity);\n}",
            ],
          },
        ],
        [
          "In Health, show Game Over at 0.",
          "Code editor",
          { code: ["csharp", 'if (health <= 0)\n    Debug.Log("Game Over");'] },
        ],
        ["Assign the coin prefab and Play.", "Inspector ▸ Spawner ▸ Coin"],
      ],
      check: "Five coins appear in a row; Game Over logs at 0 health.",
      mistakes: [["Six coins.", "Use i < 5, not i <= 5."]],
    },
    unreal: {
      name: "Branch / For Loop",
      at: [
        ["Event Graph", "Right-click", "Branch"],
        ["Event Graph", "Right-click", "For Loop"],
      ],
      panel: "Event Graph",
      docs: UE("flow-control-in-unreal-engine"),
      steps: [
        [
          "On BeginPlay, add a For Loop from 0 to 4.",
          "Event Graph ▸ Right-click ▸ For Loop",
        ],
        [
          "Spawn a coin each loop.",
          "Event Graph ▸ Right-click ▸ Spawn Actor from Class",
          {
            code: [
              "blueprint",
              "BeginPlay → For Loop (0..4) → Spawn Actor from Class (BP_Coin, X = Index × 150)",
            ],
          },
        ],
        [
          "After damage, Branch on Health ≤ 0.",
          "Event Graph ▸ Right-click ▸ Branch",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Five coins spawn; the branch triggers at 0 health.",
      mistakes: [
        ["Six coins.", "Last Index is inclusive; use 4 for five coins."],
      ],
    },
    godot: {
      name: "if / for",
      at: [["Script editor"], ["Inspector", "Script Variables", "Coin Scene"]],
      panel: "Script editor",
      docs: G + "tutorials/scripting/gdscript/gdscript_basics.html",
      steps: [
        [
          "Export a PackedScene for the coin.",
          "Script editor",
          {
            code: [
              "gdscript",
              "@export var coin_scene: PackedScene\n\nfunc _ready():\n\tfor i in 5:\n\t\tvar coin = coin_scene.instantiate()\n\t\tcoin.position = Vector2(i * 48, 0)\n\t\tadd_child(coin)",
            ],
          },
        ],
        [
          "Assign coin.tscn in the Inspector.",
          "Inspector ▸ Script Variables ▸ Coin Scene",
        ],
        ['Add: if health <= 0: print("Game Over").', "Script editor"],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Five coins appear; Game Over prints at 0.",
      mistakes: [
        ["Null instance error.", "Assign the scene in the Inspector."],
      ],
    },
    q: [
      "spot",
      "This loop spawns 6 coins instead of 5. What's wrong?",
      ["It uses <= 5 instead of < 5", "It starts at 0", "Instantiate is wrong"],
      0,
      "Counting 0 to 5 inclusive gives six iterations.",
      2,
      "for (int i = 0; i <= 5; i++)",
    ],
  },

  "c-for-game-developers-3": {
    task: "Write and test a method",
    goal: "Move damage into a method that returns the new health, and test it with a quick check.",
    why: "Methods give one name to one job. Small methods are easy to test and reuse.",
    result:
      "A Damage method with a test that proves health never goes below 0.",
    visual: {
      name: "Compare node",
      at: [addNode("Compare")],
      panel: "Node list",
      na: "Our editor has no custom methods or tests. Closest alternative: use Compare to check a value and Show Text to display the result.",
      steps: [
        ["Add Compare and Show Text.", "Node ▸ Compare ▸ Add node"],
        [
          "Connect Compare to Show Text.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        ["Press Play and check the text.", "Create toolbar ▸ Play"],
      ],
      check: "The text shows when the check passes.",
      mistakes: [["Text never shows.", "Check the Compare value."]],
    },
    unity: {
      name: "Test Runner",
      at: [["Window", "General", "Test Runner"], newScript],
      panel: "Test Runner window",
      docs: "https://docs.unity3d.com/Packages/com.unity.test-framework@1.4/manual/index.html",
      steps: [
        [
          "Write a static method.",
          "Code editor",
          {
            code: [
              "csharp",
              "public static class Rules\n{\n    public static int Damage(int health, int amount) =>\n        Mathf.Max(0, health - amount);\n}",
            ],
          },
        ],
        [
          "Create an Edit Mode test assembly and test.",
          "Window ▸ General ▸ Test Runner ▸ Create EditMode Test Assembly Folder",
          {
            code: [
              "csharp",
              "using NUnit.Framework;\n\npublic class RulesTests\n{\n    [Test]\n    public void HealthStopsAtZero() =>\n        Assert.AreEqual(0, Rules.Damage(5, 10));\n}",
            ],
          },
        ],
        [
          "Click Run All.",
          "Test Runner ▸ Run All",
          { see: "A green tick next to HealthStopsAtZero." },
        ],
      ],
      check: "The test passes with a green tick.",
      mistakes: [
        [
          "The test can't see Rules.",
          "Reference your game assembly from the test assembly.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Blueprint Function",
      at: [
        ["My Blueprint", "Functions", "+"],
        ["Event Graph", "Right-click", "Print String"],
      ],
      panel: "My Blueprint",
      docs: UE("blueprint-functions-in-unreal-engine"),
      steps: [
        [
          "Add a function Damage with inputs Health and Amount and output NewHealth.",
          "My Blueprint ▸ Functions ▸ +",
        ],
        [
          "Return Max(0, Health − Amount).",
          "Function graph",
          {
            code: [
              "blueprint",
              "Damage(Health, Amount) → Max (Integer)(0, Health − Amount) → Return Node (NewHealth)",
            ],
          },
        ],
        [
          "On BeginPlay, call Damage(5, 10) and print the result.",
          "Event Graph ▸ Right-click ▸ Print String",
        ],
        ["Play and check it prints 0.", "Level Editor toolbar ▸ Play"],
      ],
      check: "It prints 0.",
      mistakes: [["Negative health.", "Use Max with 0."]],
    },
    godot: {
      name: "func",
      at: [["Script editor"], ["Bottom panel", "Output"]],
      panel: "Script editor and Output",
      docs: G + "tutorials/scripting/gdscript/gdscript_basics.html#functions",
      steps: [
        [
          "Write a function.",
          "Script editor",
          {
            code: [
              "gdscript",
              'static func damage(health: int, amount: int) -> int:\n\treturn max(0, health - amount)\n\nfunc _ready():\n\tassert(damage(5, 10) == 0)\n\tprint("Damage test passed")',
            ],
          },
        ],
        ["Run the scene.", "Run bar ▸ Run Current Scene (F6)"],
        [
          "Read the Output.",
          "Bottom panel ▸ Output",
          { see: "Damage test passed" },
        ],
      ],
      check: "Output shows Damage test passed.",
      mistakes: [
        [
          "assert ignored.",
          "assert only runs in debug builds; run from the editor.",
        ],
      ],
    },
    q: [
      "choice",
      "Why put damage in its own method?",
      [
        "It does one job you can test and reuse",
        "Methods run faster than any other code",
        "Unity requires it",
      ],
      0,
      "Small methods are easy to name, test and reuse.",
      1,
    ],
  },

  "intro-to-pixel-art-1": {
    task: "Import pixel art crisply",
    goal: "Import a pixel-art character so it stays sharp (no blur) in the game.",
    why: "Engines smooth images by default, which blurs pixel art. Point filtering keeps every pixel crisp.",
    result: "A sharp pixel-art sprite at the correct size in your scene.",
    visual: {
      name: "Assets panel",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets panel",
      steps: [
        ["Open your project.", "Create ▸ Platformer"],
        ["Place a pixel sprite from Assets.", "Create ▸ Assets"],
        ["Press Play and check edges.", "Create toolbar ▸ Play"],
      ],
      check: "Pixel edges look sharp.",
      mistakes: [
        [
          "Sprite looks blurry when scaled.",
          "Scale by whole numbers (2×, 3×).",
        ],
      ],
    },
    unity: {
      name: "Filter Mode: Point",
      at: [
        ["Project", "Select image"],
        ["Inspector", "Filter Mode", "Point (no filter)"],
      ],
      panel: "Inspector (import settings)",
      docs: U + "Manual/texture-type-sprite.html",
      steps: [
        ["Select the PNG in the Project window.", "Project ▸ Select image"],
        [
          "Set Filter Mode to Point (no filter) and Compression to None.",
          "Inspector ▸ Filter Mode",
          { see: "The preview edges become hard." },
        ],
        [
          "Set Pixels Per Unit to your tile size (e.g. 16). Click Apply.",
          "Inspector ▸ Pixels Per Unit",
        ],
        ["Drag it into the scene and Play.", "Toolbar ▸ Play"],
      ],
      check: "The sprite is crisp in the Game view.",
      mistakes: [["Colours look wrong.", "Set Compression to None."]],
    },
    unreal: {
      name: "Apply Paper2D Texture Settings",
      at: [
        [
          "Content Browser",
          "Right-click texture",
          "Sprite Actions",
          "Apply Paper2D Texture Settings",
        ],
      ],
      panel: "Content Browser",
      docs: UE("paper-2d-sprites-in-unreal-engine"),
      steps: [
        ["Import the PNG.", "Content Browser ▸ Import"],
        [
          "Apply Paper2D texture settings (sets nearest filtering).",
          "Content Browser ▸ Right-click texture ▸ Sprite Actions ▸ Apply Paper2D Texture Settings",
        ],
        ["Create a sprite and place it.", "Sprite Actions ▸ Create Sprite"],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The sprite is sharp.",
      mistakes: [
        [
          "Still blurry.",
          "Check the texture's Filter is Nearest in its editor.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Default Texture Filter",
      at: [
        [
          "Project",
          "Project Settings",
          "Rendering",
          "Textures",
          "Default Texture Filter",
        ],
      ],
      panel: "Project Settings",
      docs:
        G +
        "classes/class_projectsettings.html#class-projectsettings-property-rendering-textures-canvas-textures-default-texture-filter",
      steps: [
        [
          "Set Default Texture Filter to Nearest.",
          "Project ▸ Project Settings ▸ Rendering ▸ Textures ▸ Default Texture Filter",
        ],
        ["Add a Sprite2D with your PNG.", "Scene dock ▸ + ▸ Sprite2D"],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The pixel art is crisp.",
      mistakes: [
        ["Only one sprite is crisp.", "Set it project-wide, not per node."],
      ],
    },
    q: [
      "choice",
      "Which filter keeps pixel art sharp?",
      ["Point / Nearest", "Bilinear", "Trilinear"],
      0,
      "Point filtering shows each pixel without blending.",
      2,
    ],
  },

  "intro-to-pixel-art-2": {
    task: "Choose a palette",
    goal: "Pick a palette of 8–16 colours and recolour your sprite with it.",
    why: "A small palette makes all your art look like it belongs together and keeps characters readable.",
    result: "A palette image and a sprite using only those colours.",
    visual: {
      name: "Assets panel",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets panel",
      steps: [
        ["Pick 8–16 colours.", "Your art tool"],
        ["Recolour your sprite and add it.", "Create ▸ Assets"],
        [
          "Press Play and compare against the background.",
          "Create toolbar ▸ Play",
        ],
      ],
      check: "The sprite stands out from the background.",
      mistakes: [
        [
          "Character blends in.",
          "Use your darkest and lightest colours for contrast.",
        ],
      ],
    },
    unity: {
      name: "Main Camera Background",
      at: [
        ["Hierarchy", "Main Camera"],
        ["Inspector", "Camera", "Environment", "Background"],
      ],
      panel: "Inspector",
      steps: [
        ["Make the palette image and recolour the sprite.", "Your art tool"],
        ["Import with Point filtering.", "Inspector ▸ Filter Mode"],
        [
          "Set the camera background to a palette colour.",
          "Inspector ▸ Camera ▸ Environment ▸ Background",
        ],
        ["Play and compare.", "Toolbar ▸ Play"],
      ],
      check: "Sprite and background use the same palette and stay readable.",
      mistakes: [["Compression changes colours.", "Set Compression to None."]],
      v: false,
    },
    unreal: {
      name: "Sprite",
      at: [
        ["Content Browser", "Import"],
        [
          "Content Browser",
          "Right-click texture",
          "Sprite Actions",
          "Create Sprite",
        ],
      ],
      panel: "Content Browser",
      steps: [
        ["Recolour the sprite with the palette.", "Your art tool"],
        [
          "Import and create a sprite.",
          "Content Browser ▸ Right-click texture ▸ Sprite Actions ▸ Create Sprite",
        ],
        ["Play and compare.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Colours match the palette in-game.",
      mistakes: [
        [
          "Colours shift.",
          "Use the Paper2D texture settings (no compression).",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Clear Color",
      at: [
        [
          "Project",
          "Project Settings",
          "Rendering",
          "Environment",
          "Defaults",
          "Default Clear Color",
        ],
      ],
      panel: "Project Settings",
      steps: [
        ["Recolour the sprite with the palette.", "Your art tool"],
        [
          "Set the background to a palette colour.",
          "Project ▸ Project Settings ▸ Rendering ▸ Environment ▸ Defaults ▸ Default Clear Color",
        ],
        ["Run and compare.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Sprite and background share the palette.",
      mistakes: [["Too many colours.", "Merge near-duplicates."]],
    },
    q: [
      "choice",
      "Why limit the palette?",
      [
        "Art looks consistent and readable",
        "The game won't run with more colours",
        "It's required by stores",
      ],
      0,
      "A small palette unifies the art.",
      1,
    ],
  },

  "intro-to-pixel-art-3": {
    task: "Animate an idle loop",
    goal: "Make a 2–4 frame idle animation that loops smoothly.",
    why: "An idle animation makes a character feel alive even when the player isn't touching the controls.",
    result: "A looping idle animation playing on your character.",
    visual: {
      name: "Assets panel",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets panel",
      na: "Our editor has no frame-by-frame animation. Closest alternative: prepare the frames and test them in an engine, or use a generated sprite.",
      steps: [
        ["Draw 2–4 frames of breathing.", "Your art tool"],
        ["Preview the loop in your art tool.", "Your art tool"],
        ["Place the first frame in your project.", "Create ▸ Assets"],
      ],
      check: "The loop has no jump between last and first frame.",
      mistakes: [
        ["The loop pops.", "Make the last frame lead back into the first."],
      ],
    },
    unity: {
      name: "Animation clip",
      at: [
        ["Project", "Select frames", "Drag into Scene"],
        ["Window", "Animation", "Animation"],
      ],
      panel: "Project and Animation window",
      docs: U + "Manual/AnimationEditorGuide.html",
      steps: [
        [
          "Select the idle frames and drag them into the Scene.",
          "Project ▸ Select frames ▸ Drag into Scene",
          { see: "Unity asks to save a new animation clip." },
        ],
        ["Save it as Idle.anim.", "Save dialog"],
        [
          "Set the sample rate to 6.",
          "Window ▸ Animation ▸ Animation ▸ Samples",
        ],
        ["Play.", "Toolbar ▸ Play"],
      ],
      check: "The idle loops smoothly.",
      mistakes: [["Too fast.", "Lower the sample rate."]],
      v: false,
    },
    unreal: {
      name: "Flipbook",
      at: [["Content Browser", "Right-click sprites", "Create Flipbook"]],
      panel: "Flipbook editor",
      docs: UE("paper-2d-flipbooks-in-unreal-engine"),
      steps: [
        ["Create sprites for each frame.", "Sprite Actions ▸ Extract Sprites"],
        [
          "Create a Flipbook.",
          "Content Browser ▸ Right-click sprites ▸ Create Flipbook",
        ],
        [
          "Set Frames Per Second to 6.",
          "Flipbook editor ▸ Details ▸ Frames Per Second",
        ],
        ["Place it and Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The flipbook loops.",
      mistakes: [["Frame order wrong.", "Reorder keyframes."]],
      v: false,
    },
    godot: {
      name: "AnimatedSprite2D",
      at: [
        ["Scene dock", "+", "AnimatedSprite2D"],
        ["Bottom panel", "SpriteFrames"],
      ],
      panel: "SpriteFrames panel",
      docs: G + "tutorials/2d/2d_sprite_animation.html",
      steps: [
        [
          "Add an AnimatedSprite2D with New SpriteFrames.",
          "Scene dock ▸ + ▸ AnimatedSprite2D",
        ],
        [
          "Rename default to idle and add the frames.",
          "Bottom panel ▸ SpriteFrames",
        ],
        [
          "Set FPS to 6, turn on Loop and Autoplay.",
          "Bottom panel ▸ SpriteFrames",
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      code: ["gdscript", '$AnimatedSprite2D.play("idle")'],
      check: "The idle loops.",
      mistakes: [["Doesn't play.", "Enable Autoplay on Load or call play()."]],
    },
    q: [
      "choice",
      "What makes an idle loop smooth?",
      [
        "The last frame leads naturally back into the first",
        "Using 60 frames",
        "Making it play once",
      ],
      0,
      "A good loop has no pop at the seam.",
      2,
    ],
  },

  "game-audio-basics-1": {
    task: "Record and add a sound",
    goal: "Record or pick a short jump sound and play it when the player jumps.",
    why: "Sound confirms actions. A short, clean jump sound makes controls feel responsive.",
    result: "A jump sound that plays once on every jump.",
    visual: {
      name: "Play Sound node",
      at: [
        addNode("Play Sound"),
        ["Create", "Your project", "Assets", "Sound category"],
      ],
      panel: "Node list and Assets",
      steps: [
        ["Pick a sound in Assets.", "Create ▸ Assets ▸ Sound category"],
        [
          "Add Play Sound and assign the sound.",
          "Node ▸ Play Sound ▸ Add node",
        ],
        [
          "Connect On Key Pressed (jump) to Play Sound.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        ["Press Play and jump.", "Create toolbar ▸ Play"],
      ],
      code: [
        "nodes",
        "On Key Pressed → Jump\nOn Key Pressed → Play Sound (jump)",
      ],
      check: "The sound plays once per jump.",
      mistakes: [["No sound.", "Assign a sound to the Play Sound node."]],
    },
    unity: {
      name: "Audio Source",
      at: [["Inspector", "Add Component", "Audio Source"]],
      panel: "Inspector",
      docs: U + "ScriptReference/AudioSource.PlayOneShot.html",
      steps: [
        ["Import a short WAV.", "Project ▸ Right-click ▸ Import New Asset"],
        [
          "Add an Audio Source to Player. Untick Play On Awake.",
          "Inspector ▸ Add Component ▸ Audio Source",
        ],
        [
          "Play it when jumping.",
          "Code editor",
          {
            code: [
              "csharp",
              "[SerializeField] AudioClip jumpClip;\nAudioSource source;\nvoid Awake() => source = GetComponent<AudioSource>();\n// inside your jump code:\nsource.PlayOneShot(jumpClip);",
            ],
          },
        ],
        ["Play and jump.", "Toolbar ▸ Play"],
      ],
      check: "The sound plays on each jump.",
      mistakes: [["Sound at start.", "Untick Play On Awake."]],
    },
    unreal: {
      name: "Play Sound 2D",
      at: [
        ["Content Browser", "Import"],
        ["Event Graph", "Right-click", "Play Sound 2D"],
      ],
      panel: "Content Browser and Event Graph",
      docs: UE("audio-in-unreal-engine-5"),
      steps: [
        ["Import the WAV.", "Content Browser ▸ Import"],
        [
          "After Jump, call Play Sound 2D.",
          "Event Graph ▸ Right-click ▸ Play Sound 2D",
          {
            code: [
              "blueprint",
              "IA_Jump (Started) → Jump → Play Sound 2D (S_Jump)",
            ],
          },
        ],
        ["Play and jump.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The sound plays on each jump.",
      mistakes: [["Too loud.", "Lower Volume Multiplier on the node."]],
    },
    godot: {
      name: "AudioStreamPlayer2D",
      at: [
        ["Scene dock", "+", "AudioStreamPlayer2D"],
        ["Inspector", "Stream"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "tutorials/audio/audio_streams.html",
      steps: [
        [
          "Add an AudioStreamPlayer2D named JumpSound under Player.",
          "Scene dock ▸ + ▸ AudioStreamPlayer2D",
        ],
        ["Drag the WAV into Stream.", "Inspector ▸ Stream"],
        [
          "Play it in the jump code.",
          "Script editor",
          {
            code: [
              "gdscript",
              'if Input.is_action_just_pressed("ui_accept") and is_on_floor():\n\tvelocity.y = JUMP_VELOCITY\n\t$JumpSound.play()',
            ],
          },
        ],
        ["Run and jump.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The sound plays on each jump.",
      mistakes: [["Sound repeats.", "Only call play() when the jump starts."]],
    },
    q: [
      "choice",
      "When should the jump sound play?",
      [
        "Once, at the moment the jump starts",
        "Every frame while in the air",
        "Only when landing",
      ],
      0,
      "One sound per action links the sound to the jump.",
      3,
    ],
  },

  "game-audio-basics-2": {
    task: "Balance the mix",
    goal: "Put music and sound effects on separate buses and set their volumes so effects are always heard.",
    why: "Separate buses let you balance music against effects and give players volume sliders.",
    result:
      "Music and SFX on separate groups, with SFX clearly audible over music.",
    visual: {
      name: "Play Sound node",
      at: [addNode("Play Sound")],
      panel: "Inspector",
      na: "Our editor has no mixer buses. Closest alternative: lower each Play Sound node's value so effects stay audible.",
      steps: [
        ["Select a Play Sound node.", "Graph ▸ Play Sound"],
        ["Lower its value.", "Inspector ▸ Play Sound value"],
        ["Play and listen.", "Create toolbar ▸ Play"],
      ],
      check: "Effects are clearly audible.",
      mistakes: [["Everything is loud.", "Lower the background sounds first."]],
    },
    unity: {
      name: "Audio Mixer",
      at: [
        ["Project", "Right-click", "Create", "Audio", "Audio Mixer"],
        ["Window", "Audio", "Audio Mixer"],
      ],
      panel: "Audio Mixer window",
      docs: U + "Manual/AudioMixer.html",
      steps: [
        [
          "Create an Audio Mixer.",
          "Project ▸ Right-click ▸ Create ▸ Audio ▸ Audio Mixer",
        ],
        [
          "Add Music and SFX groups.",
          "Window ▸ Audio ▸ Audio Mixer ▸ Groups ▸ +",
        ],
        [
          "Set each Audio Source's Output to its group.",
          "Inspector ▸ Audio Source ▸ Output",
        ],
        ["Play and lower Music by about −6 dB.", "Audio Mixer ▸ Music fader"],
      ],
      check: "Effects stay clear over music.",
      mistakes: [
        ["Edits in Play mode lost.", "Enable Edit in Play Mode in the mixer."],
      ],
    },
    unreal: {
      name: "Sound Class",
      at: [
        ["Content Browser", "Add", "Audio", "Classes", "Sound Class"],
        ["Content Browser", "Add", "Audio", "Mix", "Sound Class Mix"],
      ],
      panel: "Content Browser and Details",
      docs: UE("sound-classes-in-unreal-engine"),
      steps: [
        [
          "Create SC_Music and SC_SFX sound classes.",
          "Content Browser ▸ Add ▸ Audio ▸ Classes ▸ Sound Class",
        ],
        [
          "Assign the class on each sound asset.",
          "Details panel ▸ Sound ▸ Class",
        ],
        ["Lower SC_Music Volume.", "Details panel ▸ Properties ▸ Volume"],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "SFX are clear over music.",
      mistakes: [
        ["Class ignored.", "Set the class on the sound asset itself."],
      ],
      v: false,
    },
    godot: {
      name: "Audio buses",
      at: [
        ["Bottom panel", "Audio", "Add Bus"],
        ["Inspector", "Bus"],
      ],
      panel: "Audio bus panel",
      docs: G + "tutorials/audio/audio_buses.html",
      steps: [
        ["Add Music and SFX buses.", "Bottom panel ▸ Audio ▸ Add Bus"],
        ["Set each player's Bus.", "Inspector ▸ Bus"],
        ["Lower Music by about −6 dB.", "Bottom panel ▸ Audio ▸ Music fader"],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      code: [
        "gdscript",
        'AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Music"), -6.0)',
      ],
      check: "SFX are clear over music.",
      mistakes: [
        [
          "Bus missing at runtime.",
          "Save the bus layout (default_bus_layout.tres).",
        ],
      ],
    },
    q: [
      "choice",
      "Why put music and effects on different buses?",
      [
        "So you can balance them separately",
        "So they play in different scenes",
        "So the game loads faster",
      ],
      0,
      "Separate buses give separate volume control.",
      2,
    ],
  },

  "game-audio-basics-3": {
    task: "Add sound variation",
    goal: "Make repeated sounds (footsteps, hits) vary slightly so they don't feel robotic.",
    why: "The same sound played 100 times becomes tiring. Small random changes in pitch or clip keep it natural.",
    result: "Footsteps or hits that vary in pitch or clip each time.",
    visual: {
      name: "Random node",
      at: [addNode("Random"), addNode("Play Sound")],
      panel: "Node list",
      steps: [
        [
          "Add Random and two Play Sound nodes with different sounds.",
          "Node ▸ Random ▸ Add node",
        ],
        [
          "Connect the event to Random, and Random to the sounds.",
          "Choose output ▸ Choose input ▸ Connect nodes",
        ],
        ["Play and repeat the action.", "Create toolbar ▸ Play"],
      ],
      check: "The sound changes between repeats.",
      mistakes: [
        ["Always the same sound.", "Check Random connects to both sounds."],
      ],
    },
    unity: {
      name: "AudioSource.pitch",
      at: [["Inspector", "Audio Source", "Pitch"]],
      panel: "Inspector",
      docs: U + "ScriptReference/AudioSource-pitch.html",
      steps: [
        [
          "Add 2–3 footstep clips to an array.",
          "Inspector ▸ your script ▸ Clips",
        ],
        [
          "Pick a random clip and pitch.",
          "Code editor",
          {
            code: [
              "csharp",
              "[SerializeField] AudioClip[] clips;\npublic void Step()\n{\n    source.pitch = Random.Range(0.95f, 1.05f);\n    source.PlayOneShot(clips[Random.Range(0, clips.Length)]);\n}",
            ],
          },
        ],
        ["Play and walk.", "Toolbar ▸ Play"],
      ],
      check: "Steps sound slightly different each time.",
      mistakes: [
        ["Pitch drifts.", "Set the pitch each time instead of adding to it."],
      ],
    },
    unreal: {
      name: "Sound Cue Random",
      at: [
        ["Content Browser", "Add", "Audio", "Sound Cue"],
        ["Sound Cue editor", "Palette", "Random"],
      ],
      panel: "Sound Cue editor",
      docs: UE("sound-cue-reference-for-unreal-engine"),
      steps: [
        ["Create a Sound Cue.", "Content Browser ▸ Add ▸ Audio ▸ Sound Cue"],
        [
          "Add Wave Players into a Random node, then a Modulator.",
          "Sound Cue editor ▸ Palette ▸ Random",
        ],
        [
          "Set Pitch Min 0.95 and Max 1.05 on the Modulator.",
          "Details panel ▸ Modulator",
        ],
        ["Use the cue in Play Sound and Play.", "Level Editor toolbar ▸ Play"],
      ],
      code: [
        "blueprint",
        "Wave Players → Random → Modulator (0.95–1.05) → Output",
      ],
      check: "Each play varies.",
      mistakes: [
        [
          "Repeats the same clip.",
          "Turn off Randomize Without Replacement only if you want repeats.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "AudioStreamRandomizer",
      at: [["Inspector", "Stream", "New AudioStreamRandomizer"]],
      panel: "Inspector",
      docs: G + "classes/class_audiostreamrandomizer.html",
      steps: [
        [
          "On the AudioStreamPlayer, set Stream to New AudioStreamRandomizer.",
          "Inspector ▸ Stream ▸ New AudioStreamRandomizer",
        ],
        ["Add your clips to Streams.", "Inspector ▸ Streams ▸ Add Element"],
        ["Set Random Pitch to 1.05.", "Inspector ▸ Random Pitch"],
        ["Run and repeat.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Each play varies.",
      mistakes: [
        ["Too much variation.", "Keep pitch changes small (about ±5%)."],
      ],
    },
    q: [
      "choice",
      "What's a good pitch variation range for footsteps?",
      ["About ±5%", "±200%", "None"],
      0,
      "Small changes stay natural.",
      2,
    ],
  },

  "level-design-101-1": {
    task: "Graybox a route",
    goal: "Build a playable route from plain shapes before adding any art.",
    why: "Grayboxing tests layout and timing cheaply. Moving a gray block takes seconds; moving finished art takes hours.",
    result:
      "A start, a goal and a route between them made of plain blocks that you can play.",
    visual: {
      name: "Tile",
      at: [
        ["Create", "Platformer"],
        ["Create", "Your project", "Assets"],
      ],
      panel: "Assets and scene preview",
      steps: [
        ["Open a Platformer project.", "Create ▸ Platformer"],
        [
          "Place tiles from Assets to make a route.",
          "Create ▸ Assets ▸ drag into the scene",
        ],
        ["Press Play and reach the end.", "Create toolbar ▸ Play"],
      ],
      check: "You can play from start to goal.",
      mistakes: [
        ["Jumps are impossible.", "Lower gaps to what Jump height allows."],
      ],
    },
    unity: {
      name: "ProBuilder / primitives",
      at: [
        ["Hierarchy", "Right-click", "3D Object", "Cube"],
        ["Tools", "ProBuilder", "ProBuilder Window"],
      ],
      panel: "Hierarchy and Scene view",
      docs: "https://docs.unity3d.com/Packages/com.unity.probuilder@6.0/manual/index.html",
      steps: [
        [
          "Place cubes for floor, walls and steps.",
          "Hierarchy ▸ Right-click ▸ 3D Object ▸ Cube",
        ],
        [
          "Snap them with grid snapping (hold Ctrl while moving).",
          "Scene view",
        ],
        ["Mark start and goal.", "Hierarchy ▸ Create Empty"],
        ["Play the route.", "Toolbar ▸ Play"],
      ],
      check: "The route is playable start to finish.",
      mistakes: [
        [
          "ProBuilder menu missing.",
          "Install ProBuilder from the Package Manager.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Cube Grid / Shapes",
      at: [
        ["Quickly Add to the Project", "Place Actors", "Shapes", "Cube"],
        ["Modes", "Modeling"],
      ],
      panel: "Place Actors and viewport",
      docs: UE("modeling-mode-in-unreal-engine"),
      steps: [
        [
          "Place cubes for the route.",
          "Quickly Add to the Project ▸ Place Actors ▸ Shapes ▸ Cube",
        ],
        [
          "Use grid snapping in the viewport toolbar.",
          "Viewport toolbar ▸ grid snap",
        ],
        [
          "Add a Player Start at the beginning.",
          "Place Actors ▸ Basic ▸ Player Start",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The route is playable.",
      mistakes: [["Spawns in the wrong place.", "Move the Player Start."]],
      v: false,
    },
    godot: {
      name: "CSGBox3D",
      at: [
        ["Scene dock", "+", "CSGBox3D"],
        ["Inspector", "Use Collision"],
      ],
      panel: "Scene dock and Inspector",
      docs: G + "tutorials/3d/csg_tools.html",
      steps: [
        ["Add CSGBox3D nodes for the route.", "Scene dock ▸ + ▸ CSGBox3D"],
        ["Tick Use Collision on each.", "Inspector ▸ Use Collision"],
        ["Place the player at the start.", "3D viewport"],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The route is walkable.",
      mistakes: [["Player falls through.", "Tick Use Collision."]],
    },
    q: [
      "choice",
      "Why graybox first?",
      [
        "Layout changes are cheap before art",
        "Gray looks better",
        "Engines require it",
      ],
      0,
      "Plain shapes are fast to move while you test.",
      1,
    ],
  },

  "level-design-101-2": {
    task: "Guide the player's attention",
    goal: "Use light, colour or a landmark to lead the player to the next goal without text.",
    why: "Players follow contrast and landmarks. Good guidance feels like the player's own idea.",
    result: "A level where testers find the goal without instructions.",
    visual: {
      name: "Contrasting tile",
      at: [["Create", "Your project", "Assets"]],
      panel: "Assets",
      steps: [
        ["Place a bright item or tile near the goal.", "Create ▸ Assets"],
        ["Keep the rest of the route calm.", "Scene preview"],
        ["Ask someone to find the goal.", "Create toolbar ▸ Play"],
      ],
      check: "The tester heads to the goal without help.",
      mistakes: [["Everything is bright.", "Only the goal should stand out."]],
    },
    unity: {
      name: "Point Light",
      at: [["Hierarchy", "Right-click", "Light", "Point Light"]],
      panel: "Hierarchy and Inspector",
      docs: U + "Manual/Lighting.html",
      steps: [
        [
          "Add a Point Light at the goal.",
          "Hierarchy ▸ Right-click ▸ Light ▸ Point Light",
        ],
        [
          "Raise Intensity and pick a warm colour.",
          "Inspector ▸ Light ▸ Intensity",
        ],
        ["Place a tall landmark there.", "Hierarchy ▸ 3D Object ▸ Cylinder"],
        ["Playtest.", "Toolbar ▸ Play"],
      ],
      check: "Testers head straight for the light.",
      mistakes: [
        ["Light too weak.", "Darken the surroundings so it stands out."],
      ],
    },
    unreal: {
      name: "Point Light",
      at: [
        ["Quickly Add to the Project", "Place Actors", "Lights", "Point Light"],
      ],
      panel: "Place Actors and Details",
      steps: [
        [
          "Place a Point Light at the goal.",
          "Quickly Add to the Project ▸ Place Actors ▸ Lights ▸ Point Light",
        ],
        ["Set colour and intensity.", "Details panel ▸ Light"],
        ["Add a tall landmark mesh.", "Place Actors ▸ Shapes ▸ Cylinder"],
        ["Playtest.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Testers find the goal.",
      mistakes: [
        ["Light not visible.", "Build lighting or use movable lights."],
      ],
      v: false,
    },
    godot: {
      name: "OmniLight3D",
      at: [["Scene dock", "+", "OmniLight3D"]],
      panel: "Scene dock and Inspector",
      docs: G + "tutorials/3d/lights_and_shadows.html",
      steps: [
        ["Add an OmniLight3D at the goal.", "Scene dock ▸ + ▸ OmniLight3D"],
        ["Set Light Color and Energy.", "Inspector ▸ Light ▸ Color / Energy"],
        ["Add a tall landmark.", "Scene dock ▸ + ▸ CSGCylinder3D"],
        ["Playtest.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "Testers find the goal.",
      mistakes: [["Light too small.", "Increase Omni Range."]],
    },
    q: [
      "choice",
      "What draws the player's eye most?",
      [
        "Contrast: one bright or unique thing in a calm area",
        "Many bright things everywhere",
        "Long text signs",
      ],
      0,
      "Contrast stands out; too much contrast becomes noise.",
      2,
    ],
  },

  "level-design-101-3": {
    task: "Measure traversal",
    goal: "Measure the player's jump distance and height and build gaps that fit them.",
    why: "If gaps don't match the player's abilities, levels feel unfair. Measurements turn guesswork into rules.",
    result:
      "A note with max jump distance and height, and a test gap at each size.",
    visual: {
      name: "Jump node",
      at: [addNode("Jump"), ["Inspector", "Jump height"]],
      panel: "Inspector",
      steps: [
        ["Note the Jump height and Move value.", "Inspector ▸ Jump height"],
        ["Place tiles at increasing gaps.", "Create ▸ Assets"],
        [
          "Play and find the largest gap you can clear.",
          "Create toolbar ▸ Play",
        ],
      ],
      check: "You know the largest gap and highest ledge.",
      mistakes: [["Gaps set by eye.", "Count tiles."]],
    },
    unity: {
      name: "Grid snapping",
      at: [
        ["Scene view", "Toolbar", "Grid and Snap"],
        ["Inspector", "Transform", "Position"],
      ],
      panel: "Scene view and Inspector",
      steps: [
        [
          "Place blocks 2, 3, 4 and 5 units apart.",
          "Inspector ▸ Transform ▸ Position",
        ],
        ["Play and try each gap.", "Toolbar ▸ Play"],
        [
          "Log the jump apex in code.",
          "Code editor",
          {
            code: [
              "csharp",
              "float apex;\nvoid Update() { apex = Mathf.Max(apex, transform.position.y); }",
            ],
          },
        ],
        ["Write down the max distance and height.", "Your notes"],
      ],
      check: "You have measured limits.",
      mistakes: [
        ["Speed changes later.", "Re-measure after changing speed or gravity."],
      ],
    },
    unreal: {
      name: "Measure tool",
      at: [
        ["Viewport", "View Mode", "Top"],
        ["Viewport", "Middle-mouse drag"],
      ],
      panel: "Level viewport",
      steps: [
        [
          "In an orthographic view, middle-mouse drag to measure distances.",
          "Viewport ▸ Middle-mouse drag",
        ],
        [
          "Place platforms at 200, 300, 400 cm gaps.",
          "Details panel ▸ Transform",
        ],
        ["Play and test each gap.", "Level Editor toolbar ▸ Play"],
      ],
      check: "You know which gaps work.",
      mistakes: [["Mixing cm and m.", "Unreal units are centimetres."]],
      v: false,
    },
    godot: {
      name: "Ruler",
      at: [["2D viewport", "Toolbar", "Ruler Mode (R)"]],
      panel: "2D viewport",
      docs: G + "tutorials/editor/inspector_dock.html",
      steps: [
        [
          "Use Ruler Mode to measure gaps.",
          "2D viewport ▸ Toolbar ▸ Ruler Mode (R)",
        ],
        ["Place platforms at increasing gaps.", "2D viewport"],
        ["Run and test.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "You know the largest clearable gap.",
      mistakes: [["Gap too tight.", "Leave a small safety margin."]],
      v: false,
    },
    q: [
      "truefalse",
      "True or false: you should re-measure jumps after changing gravity or speed.",
      ["True", "False"],
      0,
      "Gravity and speed change how far the player can jump.",
      1,
    ],
  },

  "your-first-game-jam-1": {
    task: "Scope a weekend game",
    goal: "Write a one-page plan with one mechanic, one level and a must/nice list that fits 48 hours.",
    why: "Most jam games fail by being too big. A tiny scope you finish beats a big one you don't.",
    result: "A one-page plan with must-haves you can build by Saturday night.",
    visual: {
      name: "Template",
      at: [
        ["Create", "Platformer"],
        ["Create", "Top-down collector"],
        ["Create", "Clicker"],
      ],
      panel: "Create",
      steps: [
        ["Pick the closest template.", "Create ▸ Platformer"],
        ["Write must-haves (3) and nice-to-haves.", "Your notes"],
        ["Build the first must-have and Play.", "Create toolbar ▸ Play"],
      ],
      check: "You have a plan and a running start.",
      mistakes: [["Too many must-haves.", "Keep three."]],
    },
    unity: {
      name: "Template",
      at: [["Unity Hub", "New project", "Universal 2D"]],
      panel: "Unity Hub",
      steps: [
        ["Start from a template.", "Unity Hub ▸ New project ▸ Universal 2D"],
        ["Write the one-page plan.", "Your notes"],
        ["Build the core mechanic first.", "Toolbar ▸ Play"],
      ],
      check: "Core mechanic is playable on day one.",
      mistakes: [["Starting with menus.", "Build the mechanic first."]],
    },
    unreal: {
      name: "Template",
      at: [["Unreal Project Browser", "Games", "Third Person"]],
      panel: "Project Browser",
      steps: [
        [
          "Start from a template.",
          "Unreal Project Browser ▸ Games ▸ Third Person",
        ],
        ["Write the plan.", "Your notes"],
        ["Build the core mechanic first.", "Level Editor toolbar ▸ Play"],
      ],
      check: "Core mechanic works on day one.",
      mistakes: [["Huge open world.", "One small level."]],
    },
    godot: {
      name: "New Project",
      at: [["Project Manager", "Create"]],
      panel: "Project Manager",
      steps: [
        ["Create a new project.", "Project Manager ▸ Create"],
        ["Write the plan.", "Your notes"],
        ["Build the core mechanic first.", "Run bar ▸ Run Project (F5)"],
      ],
      check: "Core mechanic works on day one.",
      mistakes: [["New tools mid-jam.", "Use what you know."]],
    },
    q: [
      "choice",
      "What should a jam plan focus on?",
      [
        "One mechanic and one small level",
        "Many levels and a story",
        "Online multiplayer",
      ],
      0,
      "Small scope gets finished.",
      1,
    ],
  },

  "your-first-game-jam-2": {
    task: "Make a playable build",
    goal: "Export a build that someone else can run, and test it on another computer.",
    why: "A jam entry only counts if others can play it. Exporting early finds problems while you still have time.",
    result:
      "A build file that runs on a computer without the engine installed.",
    visual: {
      name: "Export to Web",
      at: [["Create", "Your project", "Export to Web"]],
      panel: "Create toolbar",
      steps: [
        ["Export the game.", "Create toolbar ▸ Export to Web"],
        ["Unzip and open index.html in a browser.", "Downloads ▸ game-web.zip"],
        ["Play to the end.", "Browser"],
      ],
      check: "The exported game plays in a browser.",
      mistakes: [
        ["Never tested the export.", "Always play the exported file."],
      ],
    },
    unity: {
      name: "Build Profiles",
      at: [
        ["File", "Build Profiles"],
        ["File", "Build Profiles", "Web"],
      ],
      panel: "Build Profiles window",
      docs: U + "Manual/build-profiles.html",
      steps: [
        [
          "Add your scene to the scene list.",
          "File ▸ Build Profiles ▸ Scene List",
        ],
        ["Pick Windows or Web and Build.", "File ▸ Build Profiles ▸ Build"],
        ["Test on another computer.", "Your checklist"],
      ],
      check: "The build runs on another computer.",
      mistakes: [
        ["Empty scene in build.", "Add your scene to the Scene List."],
      ],
      v: false,
    },
    unreal: {
      name: "Package Project",
      at: [["Platforms", "Windows", "Package Project"]],
      panel: "Platforms menu",
      docs: UE("packaging-your-project"),
      steps: [
        [
          "Set Game Default Map.",
          "Edit ▸ Project Settings ▸ Maps & Modes ▸ Game Default Map",
        ],
        ["Package for Windows.", "Platforms ▸ Windows ▸ Package Project"],
        ["Test on another computer.", "Your checklist"],
      ],
      check: "The packaged game runs elsewhere.",
      mistakes: [["Starts on an empty map.", "Set Game Default Map."]],
    },
    godot: {
      name: "Export",
      at: [["Project", "Export…"]],
      panel: "Export dialog",
      docs: G + "tutorials/export/exporting_projects.html",
      steps: [
        [
          "Set the main scene.",
          "Project ▸ Project Settings ▸ Application ▸ Run ▸ Main Scene",
        ],
        [
          "Add a preset and export.",
          "Project ▸ Export… ▸ Add… ▸ Export Project",
        ],
        ["Test on another computer.", "Your checklist"],
      ],
      check: "The export runs elsewhere.",
      mistakes: [["No main scene.", "Set Run ▸ Main Scene."]],
    },
    q: [
      "choice",
      "When should you first export during a jam?",
      ["Early, on day one", "Only in the last hour", "After the jam ends"],
      0,
      "Early exports find problems while there's time.",
      1,
    ],
  },

  "your-first-game-jam-3": {
    task: "Submit and reflect",
    goal: "Submit your game with a clear page, then write three things that went well and one to change.",
    why: "Submitting finishes the project. Reflecting turns one jam into skills for the next.",
    result: "A submitted entry and a short reflection.",
    visual: {
      name: "Export to Web",
      at: [["Create", "Your project", "Export to Web"]],
      panel: "Create toolbar",
      steps: [
        ["Export the final build.", "Create toolbar ▸ Export to Web"],
        ["Upload it with screenshots and controls.", "Jam page"],
        ["Write your reflection.", "Your notes"],
      ],
      check: "The entry is submitted and playable.",
      mistakes: [["Controls not listed.", "List controls on the page."]],
    },
    unity: {
      name: "Web build",
      at: [["File", "Build Profiles", "Web", "Build"]],
      panel: "Build Profiles window",
      steps: [
        ["Build for Web.", "File ▸ Build Profiles ▸ Web ▸ Build"],
        ["Upload with screenshots and controls.", "Jam page"],
        ["Write your reflection.", "Your notes"],
      ],
      check: "The entry plays on the jam page.",
      mistakes: [
        [
          "Compression errors on the host.",
          "Enable Decompression Fallback in Player Settings ▸ Publishing Settings.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Package Project",
      at: [["Platforms", "Windows", "Package Project"]],
      panel: "Platforms menu",
      steps: [
        ["Package and zip the build.", "Platforms ▸ Windows ▸ Package Project"],
        ["Upload with screenshots and controls.", "Jam page"],
        ["Write your reflection.", "Your notes"],
      ],
      check: "The download runs for players.",
      mistakes: [["Huge download.", "Exclude unused content."]],
    },
    godot: {
      name: "Web export",
      at: [["Project", "Export…", "Add…", "Web"]],
      panel: "Export dialog",
      steps: [
        ["Export for Web.", "Project ▸ Export… ▸ Add… ▸ Web"],
        ["Upload with screenshots and controls.", "Jam page"],
        ["Write your reflection.", "Your notes"],
      ],
      check: "The entry plays on the jam page.",
      mistakes: [
        [
          "Blank page on the host.",
          "Enable SharedArrayBuffer support on the host, or turn off Thread Support in the Web export.",
        ],
      ],
      v: false,
    },
    q: [
      "choice",
      "What makes a jam page useful to players?",
      [
        "Screenshots and a clear list of controls",
        "A long development diary only",
        "No description",
      ],
      0,
      "Players need to know what it is and how to play.",
      2,
    ],
  },

  "unity-3d-third-person-game-1": {
    task: "Set up a character controller",
    goal: "Make a 3D capsule walk with WASD using a CharacterController.",
    why: "A CharacterController handles slopes and steps without physics surprises, which makes movement predictable.",
    result:
      "A capsule that walks around a 3D floor and can't walk through walls.",
    practice: [
      "Practise in Code Practice: Move a character with an axis",
      "/code-lab?track=unreal&exercise=unreal-8",
    ],
    visual: {
      name: "Top-down collector",
      at: [["Create", "Top-down collector"]],
      panel: "Create",
      na: "Our editor is 2D only. Closest alternative: the Top-down collector template moves in four directions.",
      steps: [
        ["Open Top-down collector.", "Create ▸ Top-down collector"],
        ["Change Move value.", "Inspector ▸ Move value"],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "The player moves in four directions.",
      mistakes: [["Too fast.", "Lower Move value."]],
    },
    unity: {
      name: "Character Controller",
      at: [
        ["Hierarchy", "Right-click", "3D Object", "Capsule"],
        ["Inspector", "Add Component", "Character Controller"],
      ],
      panel: "Hierarchy and Inspector",
      docs: U + "Manual/class-CharacterController.html",
      steps: [
        [
          "Create a Capsule named Player and remove its Capsule Collider.",
          "Hierarchy ▸ Right-click ▸ 3D Object ▸ Capsule",
        ],
        [
          "Add a Character Controller.",
          "Inspector ▸ Add Component ▸ Character Controller",
        ],
        [
          "Add a movement script.",
          newScript.join(" ▸ "),
          {
            code: [
              "csharp",
              'using UnityEngine;\nusing UnityEngine.InputSystem;\n\n[RequireComponent(typeof(CharacterController))]\npublic class ThirdPersonMove : MonoBehaviour\n{\n    [SerializeField] float speed = 4f;\n    CharacterController controller;\n    InputAction move;\n    Vector3 fall;\n\n    void Awake()\n    {\n        controller = GetComponent<CharacterController>();\n        move = InputSystem.actions.FindAction("Move");\n    }\n\n    void Update()\n    {\n        Vector2 v = move.ReadValue<Vector2>();\n        Vector3 dir = new Vector3(v.x, 0, v.y);\n        if (controller.isGrounded) fall.y = -1f;\n        else fall.y += Physics.gravity.y * Time.deltaTime;\n        controller.Move((dir * speed + fall) * Time.deltaTime);\n    }\n}',
            ],
          },
        ],
        ["Play and walk.", "Toolbar ▸ Play"],
      ],
      check: "The capsule walks, falls off edges and stops at walls.",
      mistakes: [
        [
          "Floating capsule.",
          "Apply gravity yourself; CharacterController has none.",
        ],
      ],
    },
    unreal: {
      name: "Character Movement",
      at: [
        ["Unreal Project Browser", "Games", "Third Person"],
        ["Components", "Character Movement"],
      ],
      panel: "Project Browser and Components",
      steps: [
        [
          "Start from the Third Person template.",
          "Unreal Project Browser ▸ Games ▸ Third Person",
        ],
        [
          "Open BP_ThirdPersonCharacter and select Character Movement.",
          "Components ▸ Character Movement",
        ],
        ["Change Max Walk Speed.", "Details panel ▸ Max Walk Speed"],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The character walks at the new speed.",
      mistakes: [["Changes lost.", "Compile and Save."]],
    },
    godot: {
      name: "CharacterBody3D",
      at: [
        ["Scene dock", "+", "CharacterBody3D"],
        ["Inspector", "Script", "New Script", "Template: Basic Movement"],
      ],
      panel: "Scene dock and Attach Script dialog",
      docs: G + "classes/class_characterbody3d.html",
      steps: [
        [
          "Add a CharacterBody3D with a MeshInstance3D (CapsuleMesh) and CollisionShape3D (CapsuleShape3D).",
          "Scene dock ▸ + ▸ CharacterBody3D",
        ],
        [
          "Attach a script with the Basic Movement template.",
          "Attach Script ▸ Template ▸ CharacterBody3D: Basic Movement",
        ],
        [
          "Add a Camera3D and a floor, then run.",
          "Run bar ▸ Run Current Scene (F6)",
        ],
      ],
      code: [
        "gdscript",
        'var input := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")\nvar dir := (transform.basis * Vector3(input.x, 0, input.y)).normalized()',
      ],
      check: "The capsule walks on the floor.",
      mistakes: [["Falls forever.", "Add a floor with collision."]],
    },
    q: [
      "choice",
      "Why use a CharacterController in Unity?",
      [
        "Predictable movement on slopes and steps without physics surprises",
        "It adds animations automatically",
        "It replaces the camera",
      ],
      0,
      "It is made for character movement you control directly.",
      2,
    ],
  },

  "unity-3d-third-person-game-2": {
    task: "Orbit a camera",
    goal: "Make the camera orbit the player with the mouse and follow it smoothly.",
    why: "A good third-person camera shows where you are going and never fights the player.",
    result:
      "A camera that circles the player with the mouse and follows behind.",
    practice: [
      "Practise in Code Practice: Follow the player",
      "/code-lab?track=unity&exercise=unity-4",
    ],
    visual: {
      name: "Camera",
      at: [["Create", "Your project", "Play"]],
      panel: "Scene preview",
      na: "Our editor's camera is fixed. Closest alternative: design the level to fit the fixed view.",
      steps: [
        ["Open your project.", "Create ▸ Platformer"],
        ["Keep the level within the view.", "Scene preview"],
        ["Play.", "Create toolbar ▸ Play"],
      ],
      check: "The whole level is visible.",
      mistakes: [["Level off-screen.", "Move tiles into view."]],
    },
    unity: {
      name: "Cinemachine Orbital Follow",
      at: [
        ["Window", "Package Manager", "Unity Registry", "Cinemachine"],
        ["GameObject", "Cinemachine", "Targeted Cameras", "FreeLook Camera"],
      ],
      panel: "Package Manager and GameObject menu",
      docs: "https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineOrbitalFollow.html",
      steps: [
        [
          "Install Cinemachine.",
          "Window ▸ Package Manager ▸ Unity Registry ▸ Cinemachine",
        ],
        [
          "Add a FreeLook Camera.",
          "GameObject ▸ Cinemachine ▸ Targeted Cameras ▸ FreeLook Camera",
        ],
        [
          "Set Tracking Target to the player.",
          "Inspector ▸ CinemachineCamera ▸ Tracking Target",
        ],
        ["Play and move the mouse.", "Toolbar ▸ Play"],
      ],
      check: "The camera orbits with the mouse and follows the player.",
      mistakes: [
        [
          "Camera doesn't respond to mouse.",
          "Add a Cinemachine Input Axis Controller component.",
        ],
      ],
      v: false,
    },
    unreal: {
      name: "Spring Arm",
      at: [
        ["Components", "Add", "Spring Arm"],
        ["Details panel", "Use Pawn Control Rotation"],
      ],
      panel: "Components and Details",
      docs: UE("using-spring-arm-components-in-unreal-engine"),
      steps: [
        [
          "Add a Spring Arm with a Camera child.",
          "Components ▸ Add ▸ Spring Arm",
        ],
        [
          "Tick Use Pawn Control Rotation on the Spring Arm.",
          "Details panel ▸ Camera Settings ▸ Use Pawn Control Rotation",
        ],
        [
          "Feed mouse input to Add Controller Yaw/Pitch Input.",
          "Event Graph",
          {
            code: [
              "blueprint",
              "IA_Look (Triggered) → Add Controller Yaw Input (X) → Add Controller Pitch Input (Y)",
            ],
          },
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The camera orbits with the mouse.",
      mistakes: [["Camera clips walls.", "Keep Do Collision Test on."]],
    },
    godot: {
      name: "SpringArm3D",
      at: [
        ["Scene dock", "+", "SpringArm3D"],
        ["Scene dock", "SpringArm3D", "+", "Camera3D"],
      ],
      panel: "Scene dock",
      docs: G + "classes/class_springarm3d.html",
      steps: [
        [
          "Add a SpringArm3D under the player, with a Camera3D child.",
          "Scene dock ▸ + ▸ SpringArm3D",
        ],
        [
          "Rotate the arm with the mouse.",
          "Script editor",
          {
            code: [
              "gdscript",
              "@onready var arm: SpringArm3D = $SpringArm3D\n\nfunc _unhandled_input(event):\n\tif event is InputEventMouseMotion:\n\t\tarm.rotation.y -= event.relative.x * 0.005\n\t\tarm.rotation.x = clamp(arm.rotation.x - event.relative.y * 0.005, -1.2, 0.3)",
            ],
          },
        ],
        [
          "Capture the mouse and run.",
          "Script editor ▸ Input.mouse_mode = Input.MOUSE_MODE_CAPTURED",
        ],
      ],
      check: "The camera orbits and stays behind walls.",
      mistakes: [["Camera flips.", "Clamp the vertical rotation."]],
    },
    q: [
      "choice",
      "What does a spring arm do?",
      [
        "Keeps the camera at a distance and pulls it in when a wall is in the way",
        "Makes the player jump",
        "Adds gravity",
      ],
      0,
      "It prevents the camera going through walls.",
      2,
    ],
  },

  "unity-3d-third-person-game-3": {
    task: "Build a jump",
    goal: "Make the player jump when you press Space, only when grounded.",
    why: "A consistent jump is the base of 3D platforming. Grounded checks stop infinite jumps.",
    result: "A 3D character that jumps a set height and can't jump in mid-air.",
    practice: [
      "Practise in Code Practice: Jump on command",
      "/code-lab?track=unity&exercise=unity-3",
    ],
    visual: {
      name: "Jump node",
      at: [addNode("Jump")],
      panel: "Node list and Inspector",
      steps: [
        ["Add On Key Pressed → Jump.", "Node ▸ Jump ▸ Add node"],
        ["Set Jump height.", "Inspector ▸ Jump height"],
        ["Play and press Space.", "Create toolbar ▸ Play"],
      ],
      check: "Space jumps.",
      mistakes: [["Too floaty.", "Raise Gravity."]],
    },
    unity: {
      name: "CharacterController.isGrounded",
      at: [["Inspector", "ThirdPersonMove", "Jump Height"], newScript],
      panel: "Code editor and Inspector",
      docs: U + "ScriptReference/CharacterController-isGrounded.html",
      steps: [
        ["Open ThirdPersonMove.", "Project ▸ double-click script"],
        [
          "Add a jump.",
          "Code editor",
          {
            code: [
              "csharp",
              "[SerializeField] float jumpHeight = 1.5f;\n// in Update, after the grounded check:\nif (controller.isGrounded && Keyboard.current.spaceKey.wasPressedThisFrame)\n    fall.y = Mathf.Sqrt(jumpHeight * -2f * Physics.gravity.y);",
            ],
          },
        ],
        [
          "Play and press Space.",
          "Toolbar ▸ Play",
          { see: "The player jumps about 1.5 m." },
        ],
      ],
      check: "The player jumps 1.5 m and only from the ground.",
      mistakes: [
        [
          "Jump sometimes fails.",
          "Keep a small downward speed when grounded so isGrounded stays true.",
        ],
      ],
    },
    unreal: {
      name: "Jump Z Velocity",
      at: [
        ["Components", "Character Movement", "Jump Z Velocity"],
        ["Event Graph", "Right-click", "Jump"],
      ],
      panel: "Components and Details",
      steps: [
        [
          "Set Jump Z Velocity (e.g. 600).",
          "Components ▸ Character Movement ▸ Jump Z Velocity",
        ],
        [
          "Bind IA_Jump to Jump / Stop Jumping.",
          "Event Graph ▸ Right-click ▸ Jump",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The character jumps and can't double jump.",
      mistakes: [["Double jumps.", "Jump Max Count should be 1."]],
    },
    godot: {
      name: "is_on_floor()",
      at: [["Script editor"], ["Project", "Project Settings", "Input Map"]],
      panel: "Script editor",
      docs: G + "classes/class_characterbody3d.html",
      steps: [
        ["Open the player script.", "Scene dock ▸ script icon"],
        [
          "Add the jump.",
          "Script editor",
          {
            code: [
              "gdscript",
              'const JUMP_VELOCITY = 4.5\n\nif Input.is_action_just_pressed("ui_accept") and is_on_floor():\n\tvelocity.y = JUMP_VELOCITY',
            ],
          },
        ],
        ["Run and press Space.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The player jumps from the floor only.",
      mistakes: [
        ["No jump.", "In 3D up is positive Y; use a positive velocity."],
      ],
    },
    q: [
      "spot",
      "This Unity jump works in mid-air too. What's missing?",
      ["A controller.isGrounded check", "A Rigidbody", "A camera"],
      0,
      "Only allow jumping when grounded.",
      2,
      "if (Keyboard.current.spaceKey.wasPressedThisFrame)\n    fall.y = jumpSpeed;",
    ],
  },

  "unity-3d-third-person-game-4": {
    task: "Add a checkpoint",
    goal: "Add a checkpoint that saves the player's position and respawns them there after falling.",
    why: "Checkpoints reduce frustration. Players retry hard parts instead of replaying the whole level.",
    result:
      "A trigger that saves a respawn point, and a kill zone that sends the player back to it.",
    visual: {
      name: "On Collision node",
      at: [addNode("On Collision"), addNode("Change Scene")],
      panel: "Node list",
      na: "Our editor has no saved respawn point. Closest alternative: use On Collision → Change Scene to restart a shorter scene.",
      steps: [
        ["Split the level into two scenes.", "Create ▸ Add scene"],
        [
          "Use On Collision → Change Scene at the halfway point.",
          "Node ▸ Change Scene ▸ Add node",
        ],
        ["Play and fall after the halfway point.", "Create toolbar ▸ Play"],
      ],
      check: "You restart from the second scene.",
      mistakes: [
        ["Wrong scene.", "Pick the Destination scene in the Inspector."],
      ],
    },
    unity: {
      name: "Box Collider (Is Trigger)",
      at: [
        ["Hierarchy", "Right-click", "3D Object", "Cube"],
        ["Inspector", "Box Collider", "Is Trigger"],
      ],
      panel: "Hierarchy and Inspector",
      docs: U + "ScriptReference/Collider.OnTriggerEnter.html",
      steps: [
        [
          "Create a Cube named Checkpoint, tick Is Trigger and hide its Mesh Renderer.",
          "Inspector ▸ Box Collider ▸ Is Trigger",
        ],
        [
          "Add a Checkpoint script.",
          newScript.join(" ▸ "),
          {
            code: [
              "csharp",
              'public class Checkpoint : MonoBehaviour\n{\n    public static Vector3 respawn;\n    void OnTriggerEnter(Collider other)\n    {\n        if (other.CompareTag("Player")) respawn = transform.position;\n    }\n}',
            ],
          },
        ],
        [
          "Make a KillZone trigger below the level that moves the player back.",
          "Code editor",
          {
            code: [
              "csharp",
              'void OnTriggerEnter(Collider other)\n{\n    if (!other.CompareTag("Player")) return;\n    var cc = other.GetComponent<CharacterController>();\n    cc.enabled = false; // allow teleport\n    other.transform.position = Checkpoint.respawn;\n    cc.enabled = true;\n}',
            ],
          },
        ],
        ["Play, pass the checkpoint and fall.", "Toolbar ▸ Play"],
      ],
      check: "After falling you reappear at the checkpoint.",
      mistakes: [
        [
          "Teleport ignored.",
          "Disable the CharacterController before moving it.",
        ],
      ],
    },
    unreal: {
      name: "Trigger Box",
      at: [
        [
          "Quickly Add to the Project",
          "Place Actors",
          "Volumes",
          "Trigger Box",
        ],
        [
          "Quickly Add to the Project",
          "Place Actors",
          "Volumes",
          "Kill Z Volume",
        ],
      ],
      panel: "Place Actors",
      steps: [
        [
          "Place a Trigger Box as the checkpoint.",
          "Quickly Add to the Project ▸ Place Actors ▸ Volumes ▸ Trigger Box",
        ],
        [
          "In the Level Blueprint, store the location on overlap.",
          "Blueprints ▸ Open Level Blueprint",
          {
            code: [
              "blueprint",
              "OnActorBeginOverlap (Trigger Box) → Set RespawnLocation (Trigger Box Location)",
            ],
          },
        ],
        [
          "When the player falls, Set Actor Location to RespawnLocation.",
          "Event Graph ▸ Right-click ▸ Set Actor Location",
        ],
        ["Play.", "Level Editor toolbar ▸ Play"],
      ],
      check: "The player respawns at the checkpoint.",
      mistakes: [
        [
          "Kill Z destroys the pawn.",
          "Handle falling in Blueprint before Kill Z, or respawn on Destroyed.",
        ],
      ],
      v: false,
    },
    godot: {
      name: "Area3D",
      at: [
        ["Scene dock", "+", "Area3D"],
        ["Node dock", "Signals", "body_entered"],
      ],
      panel: "Scene dock and Node dock",
      steps: [
        [
          "Add an Area3D checkpoint with a CollisionShape3D.",
          "Scene dock ▸ + ▸ Area3D",
        ],
        [
          "Store the respawn point on body_entered.",
          "Node dock ▸ Signals ▸ body_entered ▸ Connect",
          {
            code: [
              "gdscript",
              'func _on_body_entered(body):\n\tif body.is_in_group("player"):\n\t\tbody.respawn = global_position',
            ],
          },
        ],
        [
          "In the player, respawn when falling too low.",
          "Script editor",
          {
            code: [
              "gdscript",
              "var respawn := Vector3.ZERO\nfunc _physics_process(delta):\n\tif global_position.y < -10:\n\t\tglobal_position = respawn\n\t\tvelocity = Vector3.ZERO",
            ],
          },
        ],
        ["Run.", "Run bar ▸ Run Current Scene (F6)"],
      ],
      check: "The player respawns at the checkpoint.",
      mistakes: [["Signal not firing.", "Add the player to the group player."]],
    },
    q: [
      "choice",
      "What should a checkpoint store?",
      [
        "The position to respawn at",
        "The player's sound volume",
        "The camera colour",
      ],
      0,
      "The respawn point is where the player returns after failing.",
      2,
    ],
  },
};

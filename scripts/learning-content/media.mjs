// Step photos and videos captured in Unity 6.3 LTS and Unreal Engine 5.9.
// Files live in public/learning/. Each photo has numbered lime highlights;
// `caption` lines are numbered to match them. A step left as null keeps no photo.
// build.mjs merges this map into the generated items by id.
import { wherePicture } from "../art/make-where.mjs";
import { chapterPhotos, wherePhoto } from "./engine-photos.mjs";

const unity = (file) => `/learning/unity/${file}.jpg`;
const unreal = (file) => `/learning/unreal/${file}.jpg`;
const photo = (image, ...caption) => ({ image, caption });
const step = (main, ...more) => ({ ...main, more });

const unityVideo = {
  src: "/learning/video/unity-player-lands.mp4",
  poster: "/learning/video/unity-player-lands.jpg",
  caption:
    "Unity enters Play mode. The Player square drops from Y = 2 and stops on top of the Ground because both have a Box Collider 2D.",
};
const unrealVideo = {
  src: "/learning/video/unreal-crate-blocks.mp4",
  poster: "/learning/video/unreal-crate-blocks.jpg",
  caption:
    "The Third Person character walks straight at BP_Crate, stops at its Box Collision (BlockAll), then jumps against it. Nothing passes through.",
};

// Reused photos.
const colliderAdded = photo(
  unity("u3b-collider-added"),
  "The Box Collider 2D appears in the Inspector; its size matches the sprite.",
  "Leave Is Trigger unchecked so the ground is solid.",
);
const unityPlay = photo(
  unity("u5-play"),
  "The Player fell from Y = 2 and now rests on the ground.",
  "Ground's collider stopped it. Press Play again to leave Play mode.",
);
const addCollider = photo(
  unity("u3-add-collider"),
  "With the object selected, click Add Component and type Box Collider 2D. Press Enter.",
);
const crateAsset = photo(
  unreal("r1c-bp-crate"),
  "BP_Crate in the Content Browser. Double-click it to open the Blueprint editor.",
);
const addBox = photo(
  unreal("r3-add-box-collision"),
  "+ Add ▸ Box Collision. Set Box Extent to 52 on each axis to wrap the 100 cm cube.",
);
const blockAll = photo(
  unreal("r3b-blockall"),
  "Type Collision in the Details search to find the settings fast.",
  "Open Collision Presets and choose BlockAll.",
);
const compiled = photo(
  unreal("r4-compiled"),
  "Click Compile. A green check means Good to go. Press Ctrl+S to save.",
  "The orange box lines show the collision wrapping the cube.",
);
const unrealPlay = photo(
  unreal("r5-play-blocked"),
  "Walk into the crate with W. The character stops at its surface.",
);

export const media = {
  "unity-2d-starter-path-1-s1": {
    what: unity("u5-play"),
    where: { unity: unity("u3b-collider-added") },
    how: {
      unity: {
        steps: [
          photo(
            unity("u1-hub"),
            "Type Universal 2D in the template search.",
            "Click the Universal 2D card. It sets up the 2D renderer and 2D lights for you.",
            "Name the project, choose a folder, then click Create project.",
          ),
          step(
            photo(
              unity("u2-square-menu"),
              "Right-click an empty spot in the Hierarchy and open 2D Object.",
              "Hover Sprites.",
              "Click Square. A white square appears in the middle of the scene.",
            ),
            photo(
              unity("u2b-ground"),
              "Rename it Ground (F2). It now spans the bottom of the camera view.",
              "In Transform set Position Y to -3 and Scale X to 12, or drag with the Rect tool.",
            ),
          ),
          step(addCollider, colliderAdded),
          step(
            photo(
              unity("u4-add-rigidbody"),
              "Player sits at Y = 2 and already has a Box Collider 2D. Search Rigidbody 2D and press Enter.",
            ),
            photo(
              unity("u4b-rigidbody-added"),
              "Rigidbody 2D gives the Player gravity and mass.",
              "Keep Body Type on Dynamic so physics can move it.",
            ),
          ),
          unityPlay,
        ],
        video: unityVideo,
      },
    },
  },
  "unreal-engine-5-blueprints-1-s1": {
    what: unreal("r5-play-blocked"),
    where: { unreal: unreal("r1c-bp-crate") },
    how: {
      unreal: {
        steps: [
          step(
            photo(
              unreal("r1-add-blueprint-class"),
              "Click + Add in the Content Browser.",
              "Choose Blueprint Class.",
            ),
            photo(
              unreal("r1b-pick-actor"),
              "In Pick Parent Class choose Actor: an object you can place in a level. Then type the name BP_Crate.",
            ),
          ),
          step(
            photo(
              unreal("r2-add-static-mesh"),
              "Double-click BP_Crate to open it, then click + Add in Components.",
              "Search and choose Static Mesh.",
            ),
            photo(
              unreal("r2b-pick-cube"),
              "In Details ▸ Static Mesh open the picker, search Cube and pick SM_Cube.",
            ),
          ),
          step(addBox, blockAll),
          step(
            compiled,
            photo(
              unreal("r4b-crate-in-level"),
              "Drag BP_Crate from the Content Browser into the level.",
              "It shows in the Outliner. Scale 2 makes it easy to see.",
            ),
            unrealPlay,
          ),
        ],
        video: unrealVideo,
      },
    },
  },
  "2d-4": {
    what: unity("u5-play"),
    where: {
      unity: unity("u3b-collider-added"),
      unreal: unreal("r3-add-box-collision"),
    },
    how: {
      unity: {
        steps: [
          addCollider,
          photo(
            unity("u3b-collider-added"),
            "The Box Collider 2D on Ground.",
            "Unchecked = solid. Checked = overlap only, things pass through.",
          ),
          photo(
            unity("u4b-rigidbody-added"),
            "Rigidbody 2D with Body Type Dynamic adds gravity.",
            "The Player also has its own Box Collider 2D above it.",
          ),
          unityPlay,
        ],
        video: unityVideo,
      },
      unreal: {
        steps: [crateAsset, addBox, blockAll, unrealPlay],
        video: unrealVideo,
      },
    },
  },
  collider: {
    what: unity("u3b-collider-added"),
    where: {
      unity: unity("u3b-collider-added"),
      unreal: unreal("r4-compiled"),
    },
    how: {
      unity: {
        steps: [
          photo(
            unity("u2b-ground"),
            "Click the object in the Hierarchy to select it.",
            "Its Transform shows in the Inspector, ready for components.",
          ),
          addCollider,
          colliderAdded,
          unityPlay,
        ],
        video: unityVideo,
      },
      unreal: {
        steps: [crateAsset, addBox, blockAll, unrealPlay],
        video: unrealVideo,
      },
    },
  },
  blueprint: {
    what: unreal("r1c-bp-crate"),
    where: { unreal: unreal("r1c-bp-crate") },
    how: {
      unreal: {
        steps: [
          photo(
            unreal("r1-add-blueprint-class"),
            "Click + Add in the Content Browser.",
            "Choose Blueprint Class.",
          ),
          photo(
            unreal("r1b-pick-actor"),
            "Pick a parent class. Actor is the most common: an object you can place in a level.",
          ),
          null,
          compiled,
        ],
        video: unrealVideo,
      },
    },
  },
};

// Every chapter section gets an illustration for ① What to do, unless it
// already has a captured photo above (scripts/art/make-art.mjs draws them).
for (const course of ["2d", "3d"])
  for (let step = 1; step <= 8; step++) {
    const id = `${course}-${step}`;
    media[id] ??= {};
    media[id].what ??= chapterPhotos[id] ?? `/learning/art/section-${id}.svg`;
  }

/** Merges the photos and videos above into a generated item. */
export function withMedia(item) {
  const entry = media[item.id];
  if (!entry) return item;
  if (entry.what) item.what.image = entry.what;
  for (const [engine, image] of Object.entries(entry.where ?? {}))
    item.where[engine].image = image;
  for (const [engine, { steps, video }] of Object.entries(entry.how ?? {})) {
    const target = item.how[engine];
    if (steps.length !== target.steps.length)
      throw new Error(
        `${item.id} ${engine}: ${steps.length} photo slots for ${target.steps.length} steps`,
      );
    steps.forEach((shot, index) => {
      if (!shot) return;
      const current = target.steps[index];
      current.image = shot.image;
      current.caption = shot.caption;
      if (shot.more?.length) current.more = shot.more;
    });
    if (video) target.video = video;
  }
  return item;
}

/** Every engine tab without a step photo gets a real Unity or Unreal
 * screenshot with the panel highlighted (engine-photos.mjs), or for our editor
 * and Godot its editor map (scripts/art/make-where.mjs). */
export function withWhereMaps(item) {
  for (const [engine, where] of Object.entries(item.where)) {
    if (where.image) continue;
    const real = wherePhoto(engine, where.panel);
    if (real) {
      where.image = real.image;
      if (real.highlight.length) where.highlight = real.highlight;
    } else where.image = wherePicture(engine, where.panel);
  }
  // ③ steps: each Unity and Unreal step shows the real editor with the
  // panel from its location ("Inspector ▸ Add Component") outlined.
  for (const engine of ["unity", "unreal"]) {
    for (const step of item.how[engine]?.steps ?? []) {
      if (step.image) continue;
      const real = wherePhoto(engine, step.where);
      if (!real) continue;
      step.image = real.image;
      if (real.highlight.length) step.highlight = real.highlight;
    }
  }
  return item;
}

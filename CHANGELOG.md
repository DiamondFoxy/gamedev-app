# Changelog

## 0.9.12

- Fix pictures missing from course covers, glossary terms and lessons. An older online content update had empty picture fields that hid the app's own pictures; empty fields are now ignored, and the online content (version 9) carries every picture.
- Show a real Unity or Unreal screenshot in every Unity and Unreal step of ③ How to do it, with the panel from the step's location outlined, and a real screenshot at the top of each lesson step.
- Use the app's own copy of a picture when the online content points at one it already has, so pictures show offline too.

## 0.9.11

- Show real Unity 6.3 and Unreal Engine 5.9 screenshots in ② Where to find it for every tutorial, chapter section and glossary term, with the panel to look in outlined and labelled on the editor.
- Use real Unity and Unreal screenshots for glossary term pictures, course covers, tutorial and chapter ① pictures and the chapter covers. Our Visual Editor and Godot tabs keep their editor maps.
- Fit the chapter cards on the narrowest phones (320 px wide) instead of running past the right edge.

## 0.9.10

- Rebuild Chapters: Chapter 1 (Your first 2D game) and Chapter 2 (Your first 3D game) each have a cover, a summary and a progress bar. Inside a chapter its eight sections are numbered buttons; finished ones are ticked, and the chapter opens at the first unfinished section.
- Choose the engine for a chapter section (our editor, Unity, Unreal or Godot) from the menu on the left, above ① What to do to ④ Questions. Next goes on to the next section, then the next chapter.
- Fill every empty picture: covers for all 24 courses and both chapters, a picture for each chapter section, all 49 glossary terms and 9 reward cards. Actor, Blueprint, Collider, Rigidbody, Sprite and Transform show real Unity and Unreal screenshots.
- Show a map of the editor's window in ② Where to find it for every tutorial, chapter section and glossary term, in every engine tab, with the panel to look in highlighted and named. Tutorial tasks show their course picture in ① What to do.
- Every picture shows for everyone: guests, learners, Creator Tier and admins.

## 0.9.9

- Fix GameSprout not opening on Ubuntu 24.04 and other Wayland desktops. WebKit's DMA-BUF renderer is now off by default on Linux; on many AMD, Intel and NVIDIA setups and in virtual machines it left the window blank or stopped the app before it appeared. Set `GAMESPROUT_GPU_RENDERING=1` to keep WebKit's default renderer.
- Opening GameSprout again from the app menu now brings back a window that is already open, even when it is minimized, instead of doing nothing.
- On Linux, GameSprout writes start-up messages to `~/.local/share/com.gamedev.learning/startup.log`, so a start that fails can be diagnosed.
- Show GameSprout once in the Ubuntu app grid, under Education, and find it by searching for game, Unity, Unreal or Godot.
- Add step-by-step photos captured in Unity 6.3 LTS and Unreal Engine 5.9 to the first Unity 2D tutorial, the first Unreal Blueprints tutorial, Chapter 4 (Collisions) and the Collider and Blueprint glossary terms. Each photo has numbered highlights with matching notes, and a short video shows the finished result.

## 0.9.8

- Rename Game Dev Learning to GameSprout: the window, installers, Start menu, help, and the Unity, Unreal and Godot plugin menus. Your progress, accounts and plugins carry over. On Windows the update keeps your install folder and renames its shortcuts. On Debian the new `game-sprout` package replaces `game-dev-learning`.
- Move downloads and updates to github.com/DiamondFoxy/gamesprout-releases. Links to the old address redirect there.

## 0.9.7

- Add 5 gem courses that unlock only with reward gems, on every plan: Puzzle Game Design, Roguelike Dungeons, Boss Battle Design, Inventory & Crafting, and Tilemaps & World Building. They have 15 lessons and 30 tasks, each with ① What to do, ② Where to find it, ③ How to do it and ④ Questions for our editor, Unity, Unreal and Godot. Unlock them from the course page, the lesson page or Rewards → Gem courses.
- Add 48 built-in profile pictures in six groups, with 10 backgrounds to choose from. Reward icons you own can also be your picture, and Take photo uses your camera.
- Choose your profile frame in Edit profile, or build a custom frame with your own colour, style (solid, dashed, dotted, double or glow) and thickness. Creator Tier can pick any colour.
- Rebuild the Rewards shop into a collection with sections for themes, profile icons, avatar frames, profile banners, Create studio packs, bonus lessons and course badges. Each item shows a preview, and earned items are marked New for a week.
- Earn rewards by learning, as well as with gems. Items unlock when you reach a level, keep a check-in streak, pass tutorial tasks, learn glossary terms or finish courses, and each card shows your progress toward its goal. Items marked Earn only can't be bought.
- Add 6 new colour themes (Lava Forge, Arcade Pink, Deep Space, Mint Pixel, Royal Gold and Synthwave), 9 profile icons, 3 avatar frames, 5 profile banners, 3 Create studio packs and 3 bonus lessons.
- Earn a course badge for finishing every lesson in a course. Badges show on the course card, the course page and your profile. Your chosen profile icon and banner also show on your profile.
- Add reward packs you own to the Create studio asset library, marked Reward.
- Let Creator Tier and Admin mix themes. Mix themes takes the surfaces, accents, text and status colours each from any theme, and any single colour can still be set by hand. Admins can publish a mix as a theme for every learner.

## 0.9.6

- Add Learner Plus, a weekly plan at 1.000 BHD a week. It opens the advanced paths, the Code Lab and the Unity and Unreal plugins. Creator Tier keeps starter projects, unlimited projects, appearance and certificates. Pricing compares Free, Learner Plus and Creator Tier side by side.
- Add Game Dev Learning plugins for Unity 6 and Unreal Engine 5.4+. Engine Connect → Editor plugins explains what a plugin adds and where before anything is installed. You then choose the project, or download the ZIP instead.
- Show your level, gems, progress and the open task's ① to ④ sections in Window → Game Dev Learning inside the editor. Ticking a step there ticks it in the app. The plugin connects only to the app on the same computer, using a private key the app writes to your user folder.
- Show in Engine Connect whether each plugin is installed and connected, and to which project. Reinstalling updates an earlier Game Dev Learning plugin in place, and never replaces another folder with the same name.
- Fix Install in the Updates panel failing with "The resource id … is invalid" when pressed while a fresh update check was still running. The panel now keeps the current update until a newer one is ready, and keeps it fixed while installing.

## 0.9.5

- Give every Tutorial task (136), Chapter step (16) and Glossary term (49) the same four sections: ① What to do, ② Where to find it, ③ How to do it and ④ Questions.
- Add engine tabs for Our Visual Editor, Unity 6 LTS, Unreal 5.4+ and Godot 4.3+ with breadcrumb chips, a highlighted 1000 × 560 screenshot slot and a note when an engine has no direct equivalent.
- Save ticked steps per engine, lock questions until the steps are done, and pass with 2 of 3 answers. Passing on the first try earns a 1.5× bonus.
- Open each glossary term on its own page with two questions that mark it Learned ✓, and show where to find the term in the tooltip.
- Edit the four sections and every engine tab in Admin → Content and Admin → Glossary, and publish them through content updates.
- Mark 103 engine locations that still need checking in an installed editor with ⚠ Check in your version and list them in ENGINE_INSTRUCTIONS_REVIEW.md. `pnpm content:check` fails the build when a section, engine tab, breadcrumb or question set is missing.
- Show the profile card first in Settings → Account, then linked Google and GitHub sign-ins, the password form, and Sign out, Sign out of all devices and Delete account. The title bar avatar opens Settings → Account.
- Put the editable profile and password form at the top of Account settings.
- Save newly cropped profile pictures at 400 × 400 and cap uploads at 5 MB.
- Refresh the game controller app icon and add app update alerts to the notification menu.
- Generate a hash-verified download manifest alongside the desktop updater manifest.

# Changelog

## 0.9.6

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

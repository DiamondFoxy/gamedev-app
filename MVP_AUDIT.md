# Stage 6 MVP audit

| Requirement                                    | Status               | Evidence or remaining work                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visual scripting editor and playable templates | Pass with MVP limits | Three templates, editable event, action, logic, physics and UI blocks, graph wiring, undo/redo, persistence and project import/export. Change Scene switches between two scene appearances and resets the player. A full scene editor is outside the current implementation.                                                                               |
| Assets and companion                           | Partial              | 33 visual placeholders, 10 on Free, drag or click to place, labeled BHD marketplace demo, procedural player sprite and offline node help, graph diagnosis and dialogue. Play Sound uses browser synthesis. A server AI provider, a browsable sound pack and commercial licensing remain pending.                                                           |
| Web export and pricing                         | Pass with MVP limits | Browser tests open and render the exported HTML. Creator Tier is 7.500 BHD/month. PC/mobile export provides a guided preview.                                                                                                                                                                                                                              |
| Home demonstration and tutorials               | Pass                 | Playable jump control, glossary examples and three visual-editor tutorials with individual knowledge checks.                                                                                                                                                                                                                                               |
| Public test link                               | Pass                 | https://diamondfoxy.github.io/gamedev-app/?test=1. GitHub Pages run 49114880222 verified the public editor, lesson and tooltip in Chromium.                                                                                                                                                                                                                |
| Study and reporting                            | Pass for guest study | The six-task demo automation passed on desktop and phone. Demo records were excluded. Consented sessions can be exported or privately shared as JSON, then imported in Admin. The Markdown/Word report requires five distinct tester codes. No real responses were supplied.                                                                               |
| Manual testing kit                             | Pass                 | Current task script, questionnaire in Word and PDF, and eight blank observation sheets in `testing/`.                                                                                                                                                                                                                                                      |
| Packaged platforms                             | Pass                 | Stage 6 Windows, Debian (amd64 and arm64), AppImage and Android debug installers built in run 49113995608. Debian launched in a Debian 12 container and captured lesson and search screenshots. Android debug APK installed and showed its first-run account screen on the API 34 emulator in run 49115118302. Windows installers were built and included. |
| Accessibility and role crawl                   | Partial              | The guest evidence scan found zero JavaScript page errors and zero axe contrast violations on Tutorials, Glossary, the guest Admin access guard and Sign-in. Full Free, Pro and Admin role crawls remain pending.                                                                                                                                          |
| Submission                                     | Partial              | The draft ZIP passed archive verification and includes the 2:08 captioned video, screenshots, native builds and manual kit. Supply the team filename identifiers and collect consented participant results before final submission.                                                                                                                        |

## Local role audit

A row passes the recorded checks when there are no contrast, console or tested-button failures. Full dead-button coverage requires exercising every action, including privileged actions and native dialogs. The native run uses seeded accounts in an isolated app. The evidence ZIP contains test artifacts only; no real participant records were supplied.

### Guest

| Screen                               | Theme | Buttons tested                          | Contrast | Console | Status         |
| ------------------------------------ | ----- | --------------------------------------- | -------- | ------- | -------------- |
| /                                    | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /create                              | dark  | Platformer, Play, Stop, Sounds, Visuals | 0        | 0       | PASS (sampled) |
| /create/store                        | dark  | /Demo purchase \(no payment taken\)/    | 0        | 0       | PASS (sampled) |
| /create/tutorials                    | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /paths                               | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /paths/unity-2d-starter-path         | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /lesson/unity-2d-starter-path-1      | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /lesson/unreal-engine-5-blueprints-1 | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /glossary                            | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /engine                              | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /rewards                             | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /pro                                 | dark  | /Yearly/, Monthly                       | 0        | 0       | PASS (sampled) |
| /code-lab                            | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /my-code                             | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /review                              | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /profile                             | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /more                                | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /help                                | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /signin                              | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /signin?tab=admin                    | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /admin                               | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /admin/user-testing                  | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=Display                | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=Appearance             | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=General                | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=Account                | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=About                  | dark  | Not exercised                           | 0        | 0       | PARTIAL        |
| /                                    | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /create                              | light | Platformer, Play, Stop, Sounds, Visuals | 0        | 0       | PASS (sampled) |
| /create/store                        | light | /Demo purchase \(no payment taken\)/    | 0        | 0       | PASS (sampled) |
| /create/tutorials                    | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /paths                               | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /paths/unity-2d-starter-path         | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /lesson/unity-2d-starter-path-1      | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /lesson/unreal-engine-5-blueprints-1 | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /glossary                            | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /engine                              | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /rewards                             | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /pro                                 | light | /Yearly/, Monthly                       | 0        | 0       | PASS (sampled) |
| /code-lab                            | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /my-code                             | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /review                              | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /profile                             | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /more                                | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /help                                | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /signin                              | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /signin?tab=admin                    | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /admin                               | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /admin/user-testing                  | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=Display                | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=Appearance             | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=General                | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=Account                | light | Not exercised                           | 0        | 0       | PARTIAL        |
| /settings?tab=About                  | light | Not exercised                           | 0        | 0       | PARTIAL        |

### Free

| Screen                               | Theme | Buttons tested | Contrast | Console | Status  |
| ------------------------------------ | ----- | -------------- | -------- | ------- | ------- |
| /                                    | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /create                              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /create/store                        | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /create/tutorials                    | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /paths                               | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /paths/unity-2d-starter-path         | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unity-2d-starter-path-1      | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unreal-engine-5-blueprints-1 | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /glossary                            | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /engine                              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /rewards                             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /pro                                 | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /code-lab                            | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /my-code                             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /review                              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /profile                             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /more                                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /help                                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin                               | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin/user-testing                  | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Display                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Appearance             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=General                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Account                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=About                  | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /                                    | light | Not exercised  | 0        | 0       | PARTIAL |
| /create                              | light | Not exercised  | 0        | 0       | PARTIAL |
| /create/store                        | light | Not exercised  | 0        | 0       | PARTIAL |
| /create/tutorials                    | light | Not exercised  | 0        | 0       | PARTIAL |
| /paths                               | light | Not exercised  | 0        | 0       | PARTIAL |
| /paths/unity-2d-starter-path         | light | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unity-2d-starter-path-1      | light | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unreal-engine-5-blueprints-1 | light | Not exercised  | 0        | 0       | PARTIAL |
| /glossary                            | light | Not exercised  | 0        | 0       | PARTIAL |
| /engine                              | light | Not exercised  | 0        | 0       | PARTIAL |
| /rewards                             | light | Not exercised  | 0        | 0       | PARTIAL |
| /pro                                 | light | Not exercised  | 0        | 0       | PARTIAL |
| /code-lab                            | light | Not exercised  | 0        | 0       | PARTIAL |
| /my-code                             | light | Not exercised  | 0        | 0       | PARTIAL |
| /review                              | light | Not exercised  | 0        | 0       | PARTIAL |
| /profile                             | light | Not exercised  | 0        | 0       | PARTIAL |
| /more                                | light | Not exercised  | 0        | 0       | PARTIAL |
| /help                                | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin                               | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin/user-testing                  | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Display                | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Appearance             | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=General                | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Account                | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=About                  | light | Not exercised  | 0        | 0       | PARTIAL |

### Pro

| Screen                               | Theme | Buttons tested | Contrast | Console | Status  |
| ------------------------------------ | ----- | -------------- | -------- | ------- | ------- |
| /                                    | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /create                              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /create/store                        | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /create/tutorials                    | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /paths                               | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /paths/unity-2d-starter-path         | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unity-2d-starter-path-1      | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unreal-engine-5-blueprints-1 | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /glossary                            | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /engine                              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /rewards                             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /pro                                 | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /code-lab                            | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /my-code                             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /review                              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /profile                             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /more                                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /help                                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin                               | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin/user-testing                  | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Display                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Appearance             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=General                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Account                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=About                  | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /                                    | light | Not exercised  | 0        | 0       | PARTIAL |
| /create                              | light | Not exercised  | 0        | 0       | PARTIAL |
| /create/store                        | light | Not exercised  | 0        | 0       | PARTIAL |
| /create/tutorials                    | light | Not exercised  | 0        | 0       | PARTIAL |
| /paths                               | light | Not exercised  | 0        | 0       | PARTIAL |
| /paths/unity-2d-starter-path         | light | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unity-2d-starter-path-1      | light | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unreal-engine-5-blueprints-1 | light | Not exercised  | 0        | 0       | PARTIAL |
| /glossary                            | light | Not exercised  | 0        | 0       | PARTIAL |
| /engine                              | light | Not exercised  | 0        | 0       | PARTIAL |
| /rewards                             | light | Not exercised  | 0        | 0       | PARTIAL |
| /pro                                 | light | Not exercised  | 0        | 0       | PARTIAL |
| /code-lab                            | light | Not exercised  | 0        | 0       | PARTIAL |
| /my-code                             | light | Not exercised  | 0        | 0       | PARTIAL |
| /review                              | light | Not exercised  | 0        | 0       | PARTIAL |
| /profile                             | light | Not exercised  | 0        | 0       | PARTIAL |
| /more                                | light | Not exercised  | 0        | 0       | PARTIAL |
| /help                                | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin                               | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin/user-testing                  | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Display                | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Appearance             | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=General                | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Account                | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=About                  | light | Not exercised  | 0        | 0       | PARTIAL |

### Admin

| Screen                               | Theme | Buttons tested | Contrast | Console | Status  |
| ------------------------------------ | ----- | -------------- | -------- | ------- | ------- |
| /                                    | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /create                              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /create/store                        | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /create/tutorials                    | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /paths                               | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /paths/unity-2d-starter-path         | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unity-2d-starter-path-1      | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unreal-engine-5-blueprints-1 | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /glossary                            | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /engine                              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /rewards                             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /pro                                 | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /code-lab                            | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /my-code                             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /review                              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /profile                             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /more                                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /help                                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin                               | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin/user-testing                  | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Display                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Appearance             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=General                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Account                | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=About                  | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Dashboard             | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Users                 | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Content               | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Glossary              | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Code%20Lab            | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Media%20Library       | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Rewards%20%26%20Shop  | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Plans%20%26%20Pricing | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Appearance            | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Support               | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=App%20Settings        | dark  | Not exercised  | 0        | 0       | PARTIAL |
| /                                    | light | Not exercised  | 0        | 0       | PARTIAL |
| /create                              | light | Not exercised  | 0        | 0       | PARTIAL |
| /create/store                        | light | Not exercised  | 0        | 0       | PARTIAL |
| /create/tutorials                    | light | Not exercised  | 0        | 0       | PARTIAL |
| /paths                               | light | Not exercised  | 0        | 0       | PARTIAL |
| /paths/unity-2d-starter-path         | light | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unity-2d-starter-path-1      | light | Not exercised  | 0        | 0       | PARTIAL |
| /lesson/unreal-engine-5-blueprints-1 | light | Not exercised  | 0        | 0       | PARTIAL |
| /glossary                            | light | Not exercised  | 0        | 0       | PARTIAL |
| /engine                              | light | Not exercised  | 0        | 0       | PARTIAL |
| /rewards                             | light | Not exercised  | 0        | 0       | PARTIAL |
| /pro                                 | light | Not exercised  | 0        | 0       | PARTIAL |
| /code-lab                            | light | Not exercised  | 0        | 0       | PARTIAL |
| /my-code                             | light | Not exercised  | 0        | 0       | PARTIAL |
| /review                              | light | Not exercised  | 0        | 0       | PARTIAL |
| /profile                             | light | Not exercised  | 0        | 0       | PARTIAL |
| /more                                | light | Not exercised  | 0        | 0       | PARTIAL |
| /help                                | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin                               | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin/user-testing                  | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Display                | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Appearance             | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=General                | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=Account                | light | Not exercised  | 0        | 0       | PARTIAL |
| /settings?tab=About                  | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Dashboard             | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Users                 | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Content               | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Glossary              | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Code%20Lab            | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Media%20Library       | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Rewards%20%26%20Shop  | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Plans%20%26%20Pricing | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Appearance            | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=Support               | light | Not exercised  | 0        | 0       | PARTIAL |
| /admin?section=App%20Settings        | light | Not exercised  | 0        | 0       | PARTIAL |

## Local 0.9 onboarding review

The browser suite checks first launch, persistence after Skip, Replay, and the 360px viewport. The default-build evidence verifies that a guest can open a Pro tutorial while the price is visible. Google and GitHub buttons show a setup message. The local mock relay covers PKCE, state validation, replay protection and signed sessions, while real provider callbacks and account linking remain open.

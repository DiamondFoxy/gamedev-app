# Game Dev Learning MVP

Game Dev Learning helps beginners build a game without writing code. Start on Home with the playable jump demo, then open **Create** to edit a template, test the node graph, and export a playable Web game.

## Public test link

The public site is configured at [Game Dev Learning MVP](https://diamondfoxy.github.io/gamedev-app/). Testers can start the consent form and six-task journey at [MVP user testing](https://diamondfoxy.github.io/gamedev-app/?test=1). Share the testing link after the Publish guest MVP workflow verifies the deployment.

## Local testing

Run `pnpm build:web`, then `pnpm preview`. Open the printed URL as a guest. For the installed app, use the release installer and first-admin setup where applicable. Use the tester script in the testing folder.

Creator Tier defaults to 7.500 BHD monthly. The team can change pricing with `PRO_MONTHLY_PRICE` before building or through Plans & Pricing in an Admin session.

## Study results and submission

Ask each tester to download their results after the questionnaire and share the file privately with the team. Import their consented files in **Admin → User Testing**. The Markdown and Word reports are enabled after five distinct tester codes. Use [the testing kit](testing/TESTER_SCRIPT.md) for the manual alternative.

Run `pnpm mvp:evidence http://127.0.0.1:1421/` against a local preview to capture local changes before publication. Set `SECTION`, `STREAM`, and `LEADER_ID` in the ignored `.env`, then run `pnpm submission:zip`. The script checks the name format and verifies that every archive entry matches the source bytes. To count real participants, pass the consolidated consented results JSON as an argument. The command keeps that private JSON out of the archive.

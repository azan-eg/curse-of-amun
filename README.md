# CURSE OF AMUN | لعنة آمون

3D first-person horror maze game inside an Egyptian pyramid. Browser game (HTML5 + three.js), made for phones and desktops. Arabic and English.

«دخلت الهرم بحثًا عن الكنز... فاستيقظ ما كان يجب أن يبقى مدفونًا.»

Live build: https://amun-dd5066a6.pages.dev

## Run locally
Any static server from the repo root (module scripts need HTTP):
```
python3 -m http.server 8000
```
Then open http://localhost:8000

## Structure
- `index.html`, `css/style.css` — shell, HUD, menus
- `js/` — game code: `main` (loop/state), `maze` (generation), `player`, `controls`, `world`, `env`, `props`, `hand`, `models`, `anubis`, `items`, `traps`, `puzzle`, `inventory`, `mummy`, `i18n`
- `models/` — CC0 glTF props (meshopt + KTX2 compressed)
- `assets/` — textures (CC0) and the icon
- `vendor/` — three.js r0.187 + loaders (MIT)
- `tests/` — logic tests: `node tests/logic.test.mjs`

## Status
Six-stage commercial indie plan. Done: stage 1 prototype (3D pyramid, first-person controls, collision), stage 2 gameplay (key and locked door, coins, timer and hearts, dart/spike/collapsing-floor/boulder traps, two puzzles, inventory with torch oil and healing ankhs, win/lose screens), stage 3a guardian AI (sight cone + hearing, patrol/suspicious/investigate/chase/search/return states, maze pathfinding). Next: 3b attack + catch, 3c horror events, stage 4 story, stage 5 polish, stage 6 release.

Quality rules in force: no fake features, no dead buttons, the guardian is never omniscient, no wall clipping, no unsolvable mazes, test after every change.

## License
Game code © Ahmed Gamal — all rights reserved for now. Third-party assets are CC0 or MIT, see CREDITS.md.

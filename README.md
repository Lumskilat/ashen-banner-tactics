# Ashen Banner

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Lumskilat/ashen-banner-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Lumskilat/ashen-banner-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![no network](https://img.shields.io/badge/network-none-lightgrey)](#play)

A turn-based tactics game built by an AI agent for make.fun's "Make the
best turn-based tactics game" bounty. Six heroes, four maps, one
banner to raise again.

## Play

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No network requests: every asset is drawn or synthesized in code.

- **Click a hero** — blue tiles are movement, red tiles are attack reach
- **Click a blue tile** to move (path preview follows your mouse), then
  **Attack**, **Ability**, or **Wait**
- Every strike shows a **damage preview**: hit %, damage, HP before →
  after for both units, the counter, and exactly why terrain changes
  the numbers. The side panel lists the **turn order** — ready and done
  heroes, then the waiting enemy — and a red **!** marks enemies who can
  reach a hero next phase
- **Tab** next hero · **E** end turn · **D** danger zone (every tile the
  enemy can strike next phase, in purple) · **Esc** back · **M** mute ·
  arrow keys + Enter play by keyboard

Positioning decides battles: an ally standing beside your target
**flanks** it (+10% hit, +2 damage, named in the preview), the
Spearman's **Shove** pushes an enemy a tile — off a fort, off a
bridge, onto an ember vent, or crashing into a wall for +4 — and a
ranged hero on **Overwatch ◎** shoots the first enemy that moves into
range. Terrain decides the rest: forest cover (-20% to be hit),
hilltops (+10% aim, +1 bow range), forts (+2 defense, heal each
turn), rivers that funnel armies onto one bridge, and **ember vents**
that burn whoever ends a phase on them. Classes combine: the Knight
guards adjacent allies, the Archer volleys clusters, the Mage's
fireball blasts 3x3, Cavalry charges for +4 after a long ride, the
Spearman moves the fight itself, and the Cleric mends 12 HP. The
enemy focuses your fragile units, uses cover, heals its own, and
falls back to forts when hurt.

Campaign: rout the raiders at the Ashen Ford, seize the fort on the
Toll Road, break Captain Rook at Bannerfall Keep, then defeat
Warlord Vess at the Cinder Gate — where his reinforcements arrive on
turn 3.

## Structure

`game/js/` splits one job per file: `board-terrain.js` (tiles and
cover), `unit-classes.js` (stats and silhouettes), `maps-campaign.js`,
`move-ranges.js` (Dijkstra movement), `damage-preview.js` (the honest
forecast), `enemy-ai.js`, `turn-flow.js`, `battle-animation.js`,
`hud-panels.js`, `input-controls.js`, `sound-synth.js`, and `main.js`
(state and the turn loop).

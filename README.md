# Lumen Delve

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/fardanilgov3-design/roguelike-deckbuilder-game/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/fardanilgov3-design/roguelike-deckbuilder-game/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

A lanternlit roguelike deckbuilder. You are the Lantern Keeper, carrying your
flame down into a living mine. Fight its creatures, gather cards and gold, and
defeat **The Hollow King** on floor 8 — or your lantern goes out.

## How to play

- **Goal:** clear 8 floors of rooms and beat the boss. Lose when your HP hits 0.
- **Combat:** each turn you get 3 Energy and draw 5 cards. Click a card (or
  press keys 1–5) to play it; attacks hit the enemy, skills shield or empower
  you. Watch the intent icon above the enemy — it shows exactly what it will
  do next. Press **E** (or End Turn) to let the enemy act.
- **Deck:** every card you gain stays in your deck. Press **D** (or the Deck
  button) to view it. After each battle, pick 1 of 3 reward cards.
- **Map:** press **M** (or the Map button) to see the road ahead. Rooms are
  battles, elites, rest sites (heal or upgrade a card), shops (spend gold),
  strange events, and the boss.
- **Statuses:** Strength boosts attacks, Block absorbs damage, Burn ticks
  damage on the enemy, Dim weakens attacks, Frail raises damage taken.

## Run it

Serve `game/` with any static HTTP server and open `index.html` in desktop
Chrome. No build step, no network requests, no libraries — vanilla JS on a
2D canvas, with synthesized WebAudio sounds and no audio files.

## Entry

Built for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
23 cards, 10 enemy types (including 2 elites and the boss), 4 strange events,
and an 8-floor branching map. `main.ts` copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`.

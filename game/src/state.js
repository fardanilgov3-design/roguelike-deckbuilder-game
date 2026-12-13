// state.js — the run's state and the small helpers that move cards around.
// No rendering or input lives here: this is the data the game plays with.
import { starterDeck } from './cards.js';
import { generateMap } from './map.js';

/** A brand-new run: full HP, starter deck, no gold, floor 0. */
export function createRun(rng) {
  return {
    screen: 'title',
    rng,
    map: generateMap(rng),
    currentRoom: null,
    gold: 0,
    maxHp: 60,
    hp: 60,
    deck: starterDeck(),
    drawPile: [],
    discardPile: [],
    exhaustPile: [],
    hand: [],
    energy: 3,
    energyMax: 3,
    block: 0,
    strength: 0,
    glow: 0,
    weakTurns: 0,
    vulnTurns: 0,
    enemy: null,
    turn: 0,
    floats: [],
    rewardCards: [],
    rewardGold: 0,
    rewardTaken: false,
    shopStock: [],
    shopRemoveUsed: false,
    event: null,
    message: '',
    kills: 0,
    roomsCleared: 0,
    deckView: false,
    selectedHandIndex: -1,
    muted: false,
    startedAt: Date.now(),
  };
}

/** Fisher-Yates shuffle, using the run's rng so runs differ. */
export function shuffle(pile, rng) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

/** Draw n cards, reshuffling the discard pile when the draw pile runs out. */
export function drawCards(run, n) {
  for (let i = 0; i < n; i++) {
    if (run.drawPile.length === 0) {
      if (run.discardPile.length === 0) return;
      run.drawPile = shuffle(run.discardPile.splice(0), run.rng);
    }
    run.hand.push(run.drawPile.pop());
  }
}

/** Add a floating damage/heal number above a canvas point. */
export function addFloat(run, x, y, text, color) {
  run.floats.push({ x, y, text, color: color || '#fff', t: 1 });
}

/** Age floating numbers; called once per frame. */
export function tickFloats(run, dt) {
  for (const f of run.floats) { f.t -= dt * 0.9; f.y -= dt * 34; }
  run.floats = run.floats.filter((f) => f.t > 0);
}

// cards.js — every card in Lumen Delve, defined as data.
// A card's effect is a plain object so combat code can apply it without
// knowing each card by name. Upgraded cards boost their numbers here.
export const CARD_DEFS = [
  { id: 'lantern-jab', name: 'Lantern Jab', cost: 1, type: 'attack', icon: 'jab',
    desc: 'Deal 6 damage.', fx: { dmg: 6 }, up: { dmg: 9 } },
  { id: 'ember-slash', name: 'Ember Slash', cost: 1, type: 'attack', icon: 'slash',
    desc: 'Deal 9 damage.', fx: { dmg: 9 }, up: { dmg: 13 } },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'attack', icon: 'spark',
    desc: 'Deal 3 damage. Draw 1 card.', fx: { dmg: 3, draw: 1 }, up: { dmg: 5, draw: 1 } },
  { id: 'oil-splash', name: 'Oil Splash', cost: 1, type: 'attack', icon: 'drop',
    desc: 'Deal 4 damage. Apply 2 Frail.', fx: { dmg: 4, vuln: 2 }, up: { dmg: 7, vuln: 2 } },
  { id: 'coal-toss', name: 'Coal Toss', cost: 1, type: 'attack', icon: 'coal',
    desc: 'Deal 5 damage. Gain 4 gold.', fx: { dmg: 5, gold: 4 }, up: { dmg: 8, gold: 6 } },
  { id: 'bright-coal', name: 'Bright Coal', cost: 1, type: 'attack', icon: 'coal',
    desc: 'Deal 7 damage. Heal 3 HP.', fx: { dmg: 7, heal: 3 }, up: { dmg: 10, heal: 4 } },
  { id: 'lantern-flare', name: 'Lantern Flare', cost: 1, type: 'attack', icon: 'flare',
    desc: 'Deal 4 damage. Apply 3 Burn.', fx: { dmg: 4, burn: 3 }, up: { dmg: 6, burn: 4 } },
  { id: 'cinder-burst', name: 'Cinder Burst', cost: 2, type: 'attack', icon: 'burst',
    desc: 'Deal 15 damage.', fx: { dmg: 15 }, up: { dmg: 20 } },
  { id: 'overburn', name: 'Overburn', cost: 2, type: 'attack', icon: 'burst',
    desc: 'Deal 8 damage. Apply 5 Burn.', fx: { dmg: 8, burn: 5 }, up: { dmg: 11, burn: 6 } },
  { id: 'flare-nova', name: 'Flare Nova', cost: 3, type: 'attack', icon: 'flare',
    desc: 'Deal 26 damage. Exhaust.', fx: { dmg: 26, exhaust: true }, up: { dmg: 34, exhaust: true } },
  { id: 'ember-feast', name: 'Ember Feast', cost: 1, type: 'attack', icon: 'flame',
    desc: 'Deal 5 damage. Heal 5 HP.', fx: { dmg: 5, heal: 5 }, up: { dmg: 8, heal: 7 } },
  { id: 'hollow-bell', name: 'Hollow Bell', cost: 2, type: 'attack', icon: 'bell',
    desc: 'Deal 18 damage. Exhaust.', fx: { dmg: 18, exhaust: true }, up: { dmg: 24, exhaust: true } },
  { id: 'ember-shield', name: 'Ember Shield', cost: 1, type: 'skill', icon: 'shield',
    desc: 'Gain 5 Block. Deal 3 damage.', fx: { block: 5, dmg: 3 }, up: { block: 8, dmg: 5 } },
  { id: 'glow-ward', name: 'Glow Ward', cost: 1, type: 'skill', icon: 'ward',
    desc: 'Gain 7 Block.', fx: { block: 7 }, up: { block: 10 } },
  { id: 'lantern-wall', name: 'Lantern Wall', cost: 2, type: 'skill', icon: 'wall',
    desc: 'Gain 13 Block.', fx: { block: 13 }, up: { block: 18 } },
  { id: 'tinderbox', name: 'Tinderbox', cost: 1, type: 'skill', icon: 'box',
    desc: 'Gain 4 Block. Draw 1 card.', fx: { block: 4, draw: 1 }, up: { block: 6, draw: 2 } },
  { id: 'deep-breath', name: 'Deep Breath', cost: 0, type: 'skill', icon: 'wind',
    desc: 'Draw 2 cards.', fx: { draw: 2 }, up: { draw: 3 } },
  { id: 'glimmer', name: 'Glimmer', cost: 0, type: 'skill', icon: 'spark',
    desc: 'Gain 1 Energy. Draw 1 card.', fx: { energy: 1, draw: 1 }, up: { energy: 1, draw: 2 } },
  { id: 'smother', name: 'Smother', cost: 1, type: 'skill', icon: 'smoke',
    desc: 'Apply 3 Dim to the enemy.', fx: { weak: 3 }, up: { weak: 4 } },
  { id: 'soot-veil', name: 'Soot Veil', cost: 1, type: 'skill', icon: 'smoke',
    desc: 'Gain 6 Block. Apply 2 Dim.', fx: { block: 6, weak: 2 }, up: { block: 9, weak: 3 } },
  { id: 'moth-dust', name: 'Moth Dust', cost: 1, type: 'skill', icon: 'dust',
    desc: 'Apply 2 Dim and 2 Frail.', fx: { weak: 2, vuln: 2 }, up: { weak: 3, vuln: 3 } },
  { id: 'wick-flame', name: 'Wick Flame', cost: 1, type: 'power', icon: 'flame',
    desc: 'Gain 2 Strength.', fx: { str: 2 }, up: { str: 3 } },
  { id: 'lantern-song', name: 'Lantern Song', cost: 1, type: 'power', icon: 'song',
    desc: 'At the start of each turn, gain 3 Block.', fx: { glow: 3 }, up: { glow: 5 } },
];

/** Look a card definition up by id. */
export function cardDef(id) {
  return CARD_DEFS.find((c) => c.id === id);
}

/** The numbers a card instance actually uses (upgraded or not). */
export function cardStats(def, upgraded) {
  if (!upgraded) return def.fx;
  const out = { ...def.fx };
  for (const k of Object.keys(def.up)) out[k] = def.up[k];
  return out;
}

/** The description line a card instance shows (upgraded numbers included). */
export function cardText(def, upgraded) {
  if (!upgraded) return def.desc;
  const s = cardStats(def, true);
  const parts = [];
  if (s.dmg) parts.push(`Deal ${s.dmg} damage.`);
  if (s.block) parts.push(`Gain ${s.block} Block.`);
  if (s.draw) parts.push(`Draw ${s.draw} card${s.draw > 1 ? 's' : ''}.`);
  if (s.energy) parts.push(`Gain ${s.energy} Energy.`);
  if (s.vuln) parts.push(`Apply ${s.vuln} Frail.`);
  if (s.weak) parts.push(`Apply ${s.weak} Dim.`);
  if (s.burn) parts.push(`Apply ${s.burn} Burn.`);
  if (s.str) parts.push(`Gain ${s.str} Strength.`);
  if (s.glow) parts.push(`At the start of each turn, gain ${s.glow} Block.`);
  if (s.heal) parts.push(`Heal ${s.heal} HP.`);
  if (s.gold) parts.push(`Gain ${s.gold} gold.`);
  if (s.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

/** A fresh card instance for a deck. */
export function makeCard(id) {
  return { id, up: false };
}

/** The starter deck: 10 cards a new lantern keeper carries down. */
export function starterDeck() {
  return [
    'lantern-jab', 'lantern-jab', 'lantern-jab', 'lantern-jab',
    'ember-slash', 'ember-slash',
    'glow-ward', 'glow-ward', 'glow-ward',
    'kindle',
  ].map(makeCard);
}

/** A random card id from the reward pool (never the starter-only ones twice over). */
export function randomRewardCard(rng) {
  const pool = CARD_DEFS.filter((c) => c.id !== 'lantern-jab');
  return pool[Math.floor(rng() * pool.length)].id;
}

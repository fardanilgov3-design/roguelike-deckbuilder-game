// enemies.js — the creatures of the living mine.
// Each enemy cycles a fixed intent pattern so the player can plan around it.
// Intents: attack {dmg, hits}, block {value}, buff {str}, debuff {kind, value}.
// Frail (vuln) makes the enemy take 50% more damage; Dim (weak) makes its
// attacks 25% weaker; Burn ticks damage at the start of its turn.
export const ENEMY_DEFS = [
  { id: 'gloom-mite', name: 'Gloom Mite', hp: 30, hue: 265, shape: 'mite', tier: 1,
    pattern: [
      { kind: 'attack', dmg: 6, hits: 1 },
      { kind: 'attack', dmg: 8, hits: 1 },
      { kind: 'block', value: 6 },
    ] },
  { id: 'cave-wisp', name: 'Cave Wisp', hp: 34, hue: 190, shape: 'wisp', tier: 1,
    pattern: [
      { kind: 'attack', dmg: 7, hits: 1 },
      { kind: 'debuff', debuff: 'weak', value: 2 },
      { kind: 'attack', dmg: 10, hits: 1 },
    ] },
  { id: 'ember-bat', name: 'Ember Bat', hp: 32, hue: 25, shape: 'bat', tier: 1,
    pattern: [
      { kind: 'attack', dmg: 5, hits: 2 },
      { kind: 'attack', dmg: 11, hits: 1 },
      { kind: 'block', value: 8 },
    ] },
  { id: 'stone-gnawer', name: 'Stone Gnawer', hp: 44, hue: 140, shape: 'gnawer', tier: 2,
    pattern: [
      { kind: 'block', value: 9 },
      { kind: 'attack', dmg: 10, hits: 1 },
      { kind: 'attack', dmg: 7, hits: 1, weak: 2 },
    ] },
  { id: 'deep-lurker', name: 'Deep Lurker', hp: 52, hue: 210, shape: 'lurker', tier: 2,
    pattern: [
      { kind: 'attack', dmg: 9, hits: 1 },
      { kind: 'buff', str: 2 },
      { kind: 'attack', dmg: 13, hits: 1 },
    ] },
  { id: 'marrow-hound', name: 'Marrow Hound', hp: 48, hue: 350, shape: 'hound', tier: 2,
    pattern: [
      { kind: 'attack', dmg: 8, hits: 1 },
      { kind: 'attack', dmg: 8, hits: 1 },
      { kind: 'block', value: 10 },
      { kind: 'attack', dmg: 6, hits: 1 },
    ] },
  { id: 'crystal-spider', name: 'Crystal Spider', hp: 50, hue: 200, shape: 'widow', tier: 2,
    pattern: [
      { kind: 'debuff', debuff: 'vuln', value: 2 },
      { kind: 'attack', dmg: 6, hits: 2 },
      { kind: 'attack', dmg: 11, hits: 1 },
    ] },
  { id: 'gloom-matriarch', name: 'Gloom Matriarch', hp: 85, hue: 280, shape: 'matriarch', tier: 3,
    pattern: [
      { kind: 'attack', dmg: 11, hits: 1 },
      { kind: 'attack', dmg: 7, hits: 2 },
      { kind: 'debuff', debuff: 'weak', value: 2 },
      { kind: 'attack', dmg: 15, hits: 1 },
    ] },
  { id: 'veil-widow', name: 'The Veil Widow', hp: 88, hue: 320, shape: 'widow', tier: 3,
    pattern: [
      { kind: 'attack', dmg: 9, hits: 1 },
      { kind: 'debuff', debuff: 'vuln', value: 2 },
      { kind: 'attack', dmg: 8, hits: 2 },
      { kind: 'buff', str: 2 },
    ] },
  { id: 'hollow-king', name: 'The Hollow King', hp: 115, hue: 45, shape: 'king', tier: 4,
    pattern: [
      { kind: 'attack', dmg: 13, hits: 1 },
      { kind: 'block', value: 12 },
      { kind: 'attack', dmg: 9, hits: 2 },
      { kind: 'buff', str: 3 },
      { kind: 'attack', dmg: 18, hits: 1 },
    ] },
];

/** Look an enemy definition up by id. */
export function enemyDef(id) {
  return ENEMY_DEFS.find((e) => e.id === id);
}

/** A live enemy instance with its own mutable combat state. */
export function spawnEnemy(id) {
  const def = enemyDef(id);
  return {
    def, hp: def.hp, maxHp: def.hp, block: 0,
    str: 0, vuln: 0, weak: 0, burn: 0,
    patternIndex: 0, intent: def.pattern[0],
  };
}

/** Advance an enemy to its next intent in its pattern. */
export function advanceIntent(enemy) {
  enemy.patternIndex = (enemy.patternIndex + 1) % enemy.def.pattern.length;
  enemy.intent = enemy.def.pattern[enemy.patternIndex];
}

/** Pick a battle enemy for a floor: tier 1 early, tier 2 deeper. */
export function pickBattleEnemy(floor, rng) {
  const tier = floor >= 4 ? 2 : 1;
  const pool = ENEMY_DEFS.filter((e) => e.tier === tier);
  return pool[Math.floor(rng() * pool.length)].id;
}

/** Pick an elite for an elite room: the two tier-3 horrors, at random. */
export function pickEliteEnemy(rng) {
  const pool = ENEMY_DEFS.filter((e) => e.tier === 3);
  return pool[Math.floor(rng() * pool.length)].id;
}

/** A short human-readable line for an intent, shown under the intent icon. */
export function intentLabel(intent) {
  if (!intent) return '';
  if (intent.kind === 'attack') return intent.hits > 1 ? `${intent.dmg}x${intent.hits}` : `${intent.dmg}`;
  if (intent.kind === 'block') return `+${intent.value}`;
  if (intent.kind === 'buff') return `+${intent.str} STR`;
  if (intent.kind === 'debuff') return intent.debuff === 'weak' ? 'DIM' : 'FRAIL';
  return '';
}

// map.js — the branching map of rooms that ends a run.
// Eight floors, each a column of 1-3 rooms. The player picks one room per
// floor; finishing it advances to the next floor. The last floor is the boss:
// beating it wins the run.
export const MAP_FLOORS = 8;

function node(floor, kind, x, y) {
  return { floor, kind, x, y, done: false, id: `f${floor}-${kind}-${x}` };
}

/** Build a fresh map. Rooms are laid out in columns, one column per floor. */
export function generateMap(rng) {
  const floors = [];
  const kindsFor = (floor) => {
    if (floor === 0) return ['battle', 'battle'];
    if (floor === 1) return ['battle', 'battle', 'event'];
    if (floor === 2) return ['battle', 'shop', 'battle'];
    if (floor === 3) return ['battle', 'event', 'battle'];
    if (floor === 4) return ['battle', 'rest', 'shop'];
    if (floor === 5) return ['elite', 'battle'];
    if (floor === 6) return ['rest', 'event', 'battle'];
    return ['boss'];
  };
  for (let f = 0; f < MAP_FLOORS; f++) {
    const kinds = kindsFor(f);
    const yBase = 150 + f * 78;
    floors.push(kinds.map((kind, i) => {
      const spread = kinds.length === 1 ? 640 : 340 + i * ((1280 - 680) / (kinds.length - 1));
      return node(f, kind, Math.round(spread), yBase);
    }));
  }
  return { floors, floor: 0 };
}

/** The rooms the player may enter right now (current floor, not done). */
export function availableRooms(map) {
  if (map.floor >= MAP_FLOORS) return [];
  return map.floors[map.floor].filter((n) => !n.done);
}

/** Mark a room finished and move the map to the next floor. */
export function finishRoom(map, room) {
  room.done = true;
  map.floor = room.floor + 1;
}

/** Human label for a room kind, shown on the map and in headers. */
export function roomLabel(kind) {
  return { battle: 'Battle', elite: 'Elite', rest: 'Rest Site', shop: 'Lantern Shop',
    event: 'Strange Event', boss: 'Boss: The Hollow King' }[kind] || kind;
}

/** A one-line hint for a room kind, shown on the map screen. */
export function roomHint(kind) {
  return {
    battle: 'Fight a creature of the mine',
    elite: 'A stronger foe, richer reward',
    rest: 'Heal or upgrade a card',
    shop: 'Spend gold on cards',
    event: 'Something strange happens',
    boss: 'End the run: defeat the Hollow King',
  }[kind] || '';
}

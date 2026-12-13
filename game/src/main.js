// main.js — the controller of Lumen Delve.
// Owns the run, the turn rules, room transitions and the render loop.
// Rendering lives in render.js, input in input.js, data in cards/enemies/map.
import { cardDef, cardStats, makeCard, randomRewardCard } from './cards.js';
import { spawnEnemy, advanceIntent, pickBattleEnemy, pickEliteEnemy, enemyDef } from './enemies.js';
import { generateMap, availableRooms, finishRoom, roomLabel } from './map.js';
import { createRun, shuffle, drawCards, addFloat, tickFloats } from './state.js';
import { renderGame, W, H } from './render.js';
import { attachInput } from './input.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let run = createRun(Math.random);
window.__run = run; // exposed so a test harness can read game state

// --------------------------------------------------------------- helpers
function say(text) {
  run.message = text;
  clearTimeout(say._t);
  say._t = setTimeout(() => { run.message = ''; }, 2600);
}

function damageEnemy(amount) {
  const e = run.enemy;
  if (!e) return 0;
  let dmg = amount;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (e.block > 0) { blocked = Math.min(e.block, dmg); e.block -= blocked; dmg -= blocked; }
  e.hp -= dmg;
  addFloat(run, 640, 250, `-${dmg + blocked}`, blocked > 0 ? '#9fc3e8' : '#ffd76a');
  return dmg;
}

function damagePlayer(amount) {
  let dmg = amount;
  if (run.vulnTurns > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (run.block > 0) { blocked = Math.min(run.block, dmg); run.block -= blocked; dmg -= blocked; }
  run.hp -= dmg;
  addFloat(run, 640, 600, `-${dmg + blocked}`, '#ff7a6a');
  return dmg;
}

function checkBattleEnd() {
  if (run.enemy && run.enemy.hp <= 0) { winBattle(); return true; }
  if (run.hp <= 0) { run.hp = 0; run.screen = 'gameover'; audio.defeatSound(); return true; }
  return false;
}

// --------------------------------------------------------------- combat
function startCombat(room) {
  let enemyId;
  if (room.kind === 'boss') enemyId = 'hollow-king';
  else if (room.kind === 'elite') enemyId = pickEliteEnemy(run.rng);
  else enemyId = pickBattleEnemy(run.map.floor, run.rng);
  run.enemy = spawnEnemy(enemyId);
  run.drawPile = shuffle(run.deck.slice(), run.rng);
  run.discardPile = [];
  run.exhaustPile = [];
  run.hand = [];
  run.block = 0;
  run.strength = 0;
  run.glow = 0;
  run.weakTurns = 0;
  run.vulnTurns = 0;
  run.energy = run.energyMax;
  run.turn = 1;
  run.selectedHandIndex = -1;
  drawCards(run, 5);
  run.screen = 'combat';
  say(`${roomLabel(room.kind)} — ${run.enemy.def.name} appears!`);
}

function playCard(index) {
  if (run.screen !== 'combat' || run.deckView || run.mapView) return;
  const card = run.hand[index];
  if (!card) return;
  const def = cardDef(card.id);
  const fx = cardStats(def, card.up);
  if (def.cost > run.energy) { say('Not enough Energy.'); return; }
  run.energy -= def.cost;
  audio.playCardSound();
  const e = run.enemy;
  // attack part
  if (fx.dmg && e) {
    let dmg = fx.dmg + run.strength;
    if (run.weakTurns > 0) dmg = Math.floor(dmg * 0.75);
    damageEnemy(Math.max(0, dmg));
    audio.hitSound();
  }
  if (fx.block) { run.block += fx.block; audio.blockSound(); }
  if (fx.draw) drawCards(run, fx.draw);
  if (fx.energy) run.energy = Math.min(run.energyMax + 2, run.energy + fx.energy);
  if (fx.vuln && e) e.vuln += fx.vuln;
  if (fx.weak && e) e.weak += fx.weak;
  if (fx.burn && e) e.burn += fx.burn;
  if (fx.str) run.strength += fx.str;
  if (fx.glow) run.glow += fx.glow;
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); addFloat(run, 640, 600, `+${fx.heal}`, '#7be495'); }
  if (fx.gold) { run.gold += fx.gold; audio.coinSound(); }
  run.hand.splice(index, 1);
  if (fx.exhaust) run.exhaustPile.push(card);
  else run.discardPile.push(card);
  run.selectedHandIndex = -1;
  if (checkBattleEnd()) return;
}

function endTurn() {
  if (run.screen !== 'combat' || run.deckView || run.mapView) return;
  audio.endTurnSound();
  const e = run.enemy;
  // burn ticks at the start of the enemy's action
  if (e && e.burn > 0) {
    e.hp -= e.burn;
    addFloat(run, 640, 250, `-${e.burn} burn`, '#ff9a3c');
    e.burn -= 1;
    if (e.hp <= 0) { winBattle(); return; }
  }
  // enemy acts on its shown intent
  if (e) {
    const intent = e.intent;
    if (intent.kind === 'attack') {
      let per = intent.dmg + e.str;
      if (e.weak > 0) per = Math.floor(per * 0.75);
      for (let h = 0; h < (intent.hits || 1); h++) {
        damagePlayer(Math.max(0, per));
        if (run.hp <= 0) break;
      }
      audio.hitSound();
    } else if (intent.kind === 'block') {
      e.block += intent.value;
      audio.blockSound();
    } else if (intent.kind === 'buff') {
      e.str += intent.str;
      addFloat(run, 640, 250, `+${intent.str} STR`, '#ff9a3c');
    } else if (intent.kind === 'debuff') {
      if (intent.debuff === 'weak') { run.weakTurns += intent.value; say('You feel Dim — attacks weakened.'); }
      else { run.vulnTurns += intent.value; say('You feel Frail — you take more damage.'); }
    }
    if (e.vuln > 0) e.vuln -= 1;
    if (e.weak > 0) e.weak -= 1;
    advanceIntent(e);
  }
  if (checkBattleEnd()) return;
  // new player turn
  run.discardPile.push(...run.hand);
  run.hand = [];
  run.block = 0;
  run.energy = run.energyMax;
  run.turn += 1;
  if (run.glow > 0) run.block += run.glow;
  if (run.weakTurns > 0) run.weakTurns -= 1;
  if (run.vulnTurns > 0) run.vulnTurns -= 1;
  drawCards(run, 5);
}

function winBattle() {
  const room = run.currentRoom;
  run.kills += 1;
  run.roomsCleared += 1;
  audio.victorySound();
  if (room && room.kind === 'boss') {
    finishRoom(run.map, room);
    run.screen = 'victory';
    return;
  }
  const goldGain = (room && room.kind === 'elite' ? 22 : 10) + run.map.floor * 2;
  run.gold += goldGain;
  run.rewardGold = goldGain;
  const seen = new Set();
  run.rewardCards = [];
  while (run.rewardCards.length < 3) {
    const id = randomRewardCard(run.rng);
    if (seen.has(id)) continue;
    seen.add(id);
    run.rewardCards.push(id);
  }
  run.rewardTaken = false;
  if (room) finishRoom(run.map, room);
  run.screen = 'reward';
}

// --------------------------------------------------------------- rooms
function enterRoom(room) {
  run.currentRoom = room;
  if (room.kind === 'battle' || room.kind === 'elite' || room.kind === 'boss') {
    startCombat(room);
  } else if (room.kind === 'rest') {
    run.screen = 'rest';
  } else if (room.kind === 'shop') {
    const prices = [28, 42, 55];
    run.shopStock = [];
    const seen = new Set();
    while (run.shopStock.length < 3) {
      const id = randomRewardCard(run.rng);
      if (seen.has(id)) continue;
      seen.add(id);
      run.shopStock.push({ id, price: prices[run.shopStock.length] + Math.floor(run.rng() * 10), sold: false });
    }
    run.shopRemoveUsed = false;
    run.screen = 'shop';
  } else if (room.kind === 'event') {
    run.event = pickEvent();
    run.screen = 'event';
  }
}

const EVENTS = [
  { title: 'THE MOSSY SHRINE', text: 'A small shrine glows green in a side tunnel. Moss spells out an offer: your blood for the mine\'s blessing.',
    choices: [
      { label: 'Kneel and pray — lose 6 HP, gain +6 Max HP', apply() { run.hp = Math.max(1, run.hp - 6); run.maxHp += 6; } },
      { label: 'Take the offering — gain 25 gold', apply() { run.gold += 25; audio.coinSound(); } },
    ] },
  { title: 'THE LANTERN MOTH', text: 'A moth the size of your hand circles your lantern, drawn to the flame. It seems to know a shortcut.',
    choices: [
      { label: 'Follow it — gain a random card', apply() { run.deck.push(makeCard(randomRewardCard(run.rng))); } },
      { label: 'Shoo it away — gain 15 gold', apply() { run.gold += 15; audio.coinSound(); } },
    ] },
  { title: 'THE CRACKED MIRROR', text: 'A mirror hangs in the dark, cracked down the middle. Your reflection holds a card you do not remember owning.',
    choices: [
      { label: 'Touch the mirror — duplicate a random card, lose 5 HP', apply() { const c = run.deck[Math.floor(run.rng() * run.deck.length)]; run.deck.push({ id: c.id, up: c.up }); run.hp = Math.max(1, run.hp - 5); } },
      { label: 'Walk away — heal 8 HP', apply() { run.hp = Math.min(run.maxHp, run.hp + 8); } },
    ] },
  { title: 'THE EMBER WELL', text: 'A well of liquid ember bubbles in the rock, warm as a hearth. The mine offers you a drink — or a purse.',
    choices: [
      { label: 'Drink deep — heal 14 HP', apply() { run.hp = Math.min(run.maxHp, run.hp + 14); } },
      { label: 'Bottle the embers — gain 30 gold', apply() { run.gold += 30; audio.coinSound(); } },
    ] },
];

function pickEvent() {
  return EVENTS[Math.floor(run.rng() * EVENTS.length)];
}

function leaveRoomToMap() {
  run.screen = 'map';
}

// --------------------------------------------------------------- deterministic shots
function setupShot(mode) {
  if (mode === 'combat') {
    run.map = generateMap(() => 0.5);
    run.map.floors[0].forEach((n) => { n.done = true; });
    run.map.floors[1].forEach((n) => { n.done = true; });
    run.map.floor = 2;
    run.currentRoom = run.map.floors[2][0];
    run.enemy = spawnEnemy('stone-gnawer');
    run.enemy.hp = 22;
    run.enemy.block = 4;
    run.hp = 48;
    run.block = 6;
    run.gold = 34;
    run.energy = 2;
    run.turn = 3;
    run.hand = ['ember-slash', 'lantern-flare', 'glow-ward', 'kindle', 'cinder-burst'].map(makeCard);
    run.drawPile = ['lantern-jab', 'glow-ward', 'deep-breath', 'coal-toss', 'lantern-jab'].map(makeCard);
    run.discardPile = ['lantern-jab', 'glow-ward', 'kindle'].map(makeCard);
    run.screen = 'combat';
  } else if (mode === 'map') {
    run.map.floors[0].forEach((n) => { n.done = true; });
    run.map.floors[1].forEach((n) => { n.done = true; });
    run.map.floors[2].forEach((n) => { n.done = true; });
    run.map.floor = 3;
    run.gold = 58;
    run.hp = 52;
    run.screen = 'map';
  } else if (mode === 'reward') {
    run.map.floors[0].forEach((n) => { n.done = true; });
    run.map.floor = 1;
    run.gold = 40;
    run.rewardGold = 24;
    run.rewardCards = ['wick-flame', 'cinder-burst', 'lantern-song'];
    run.screen = 'reward';
  } else if (mode === 'boss') {
    run.map.floors.forEach((fl, i) => { if (i < 7) fl.forEach((n) => { n.done = true; }); });
    run.map.floor = 7;
    run.currentRoom = run.map.floors[7][0];
    run.enemy = spawnEnemy('hollow-king');
    run.enemy.hp = 68;
    run.enemy.block = 12;
    run.enemy.str = 3;
    run.hp = 41;
    run.block = 9;
    run.strength = 2;
    run.gold = 96;
    run.energy = 2;
    run.turn = 5;
    run.hand = ['flare-nova', 'overburn', 'soot-veil', 'ember-feast', 'lantern-flare'].map(makeCard);
    run.drawPile = ['lantern-jab', 'cinder-burst', 'glow-ward', 'deep-breath', 'wick-flame'].map(makeCard);
    run.discardPile = ['ember-slash', 'glow-ward', 'kindle', 'lantern-song'].map(makeCard);
    run.deck = run.hand.concat(run.drawPile, run.discardPile);
    run.screen = 'combat';
  }
}

// --------------------------------------------------------------- actions
function onAction(a) {
  audio.ensureAudio();
  if (a.type === 'key') {
    if (a.key === 'escape') {
      if (run.deckView) run.deckView = false;
      else if (run.mapView) run.mapView = false;
      return;
    }
    if (a.key === 'd') {
      if (run.screen !== 'title') { run.deckView = !run.deckView; audio.clickSound(); }
      return;
    }
    if (a.key === 'm') {
      if (run.screen === 'combat') { run.mapView = !run.mapView; audio.clickSound(); }
      return;
    }
    if (a.key === 'e') { endTurn(); return; }
    if (a.key === 'enter' && run.screen === 'title') { beginRun(); return; }
    if (a.key >= '1' && a.key <= '9') { playCard(Number(a.key) - 1); return; }
    return;
  }
  const id = a.id;
  if (id === 'begin-btn') { beginRun(); return; }
  if (id === 'again-btn') { run = createRun(Math.random); window.__run = run; run.screen = 'map'; return; }
  if (id === 'deck-btn') { run.deckView = !run.deckView; audio.clickSound(); return; }
  if (id === 'deck-close-btn') { run.deckView = false; return; }
  if (id === 'map-btn') { if (run.screen === 'combat') run.mapView = !run.mapView; return; }
  if (id === 'map-close-btn') { run.mapView = false; return; }
  if (id === 'sound-btn') { run.muted = !run.muted; audio.setMuted(run.muted); return; }
  if (id === 'draw-pile' || id === 'discard-pile') { say(id === 'draw-pile' ? `Draw pile: ${run.drawPile.length} cards.` : `Discard pile: ${run.discardPile.length} cards.`); return; }
  if (run.deckView) return; // overlay eats clicks except its close button
  if (id.startsWith('room-')) { audio.clickSound(); enterRoom(a.data.room); return; }
  if (id === 'end-turn-btn') { endTurn(); return; }
  if (id.startsWith('hand-card-')) { playCard(Number(id.slice('hand-card-'.length))); return; }
  if (id.startsWith('reward-card-')) {
    const i = Number(id.slice('reward-card-'.length));
    run.deck.push(makeCard(run.rewardCards[i]));
    say(`${cardDef(run.rewardCards[i]).name} added to your deck.`);
    audio.coinSound();
    leaveRoomToMap();
    return;
  }
  if (id === 'reward-skip-btn') { leaveRoomToMap(); return; }
  if (id.startsWith('shop-card-')) {
    const i = Number(id.slice('shop-card-'.length));
    const item = run.shopStock[i];
    if (item.sold) return;
    if (run.gold < item.price) { say('Not enough gold.'); return; }
    run.gold -= item.price;
    run.deck.push(makeCard(item.id));
    item.sold = true;
    audio.coinSound();
    say(`${cardDef(item.id).name} bought.`);
    return;
  }
  if (id === 'shop-remove-btn') {
    if (run.shopRemoveUsed) return;
    if (run.gold < 60) { say('Removing a card costs 60 gold.'); return; }
    const starterIds = new Set(['lantern-jab', 'ember-slash', 'glow-ward', 'kindle']);
    const idx = run.deck.findIndex((c) => !starterIds.has(c.id));
    if (idx === -1) { say('Nothing to remove — only starter cards left.'); return; }
    const removed = run.deck.splice(idx, 1)[0];
    run.gold -= 60;
    run.shopRemoveUsed = true;
    say(`${cardDef(removed.id).name} removed from your deck.`);
    return;
  }
  if (id === 'shop-leave-btn') { finishRoom(run.map, run.currentRoom); leaveRoomToMap(); return; }
  if (id === 'rest-heal-btn') {
    run.hp = Math.min(run.maxHp, run.hp + 15);
    say('You rest. +15 HP.');
    finishRoom(run.map, run.currentRoom);
    leaveRoomToMap();
    return;
  }
  if (id === 'rest-upgrade-btn') {
    const cands = run.deck.map((c, i) => i).filter((i) => !run.deck[i].up);
    if (cands.length) {
      const i = cands[Math.floor(run.rng() * cands.length)];
      run.deck[i].up = true;
      say(`${cardDef(run.deck[i].id).name} upgraded!`);
    } else say('Every card is already upgraded.');
    finishRoom(run.map, run.currentRoom);
    leaveRoomToMap();
    return;
  }
  if (id.startsWith('event-choice-')) {
    const i = Number(id.slice('event-choice-'.length));
    run.event.choices[i].apply();
    audio.clickSound();
    finishRoom(run.map, run.currentRoom);
    leaveRoomToMap();
    return;
  }
}

function beginRun() {
  audio.ensureAudio();
  audio.clickSound();
  run.screen = 'map';
}

// --------------------------------------------------------------- boot + loop
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) setupShot(shot);

attachInput(canvas, onAction);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tickFloats(run, dt);
  renderGame(ctx, run);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

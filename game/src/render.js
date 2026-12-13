// render.js — every pixel of Lumen Delve, drawn on one 1280x800 canvas.
// Each render pass also rebuilds the hotspot list input.js clicks against.
import { cardDef, cardStats, cardText } from './cards.js';
import { intentLabel } from './enemies.js';
import { roomLabel, roomHint } from './map.js';

export const W = 1280;
export const H = 800;

export const hotspots = [];
export function clearHotspots() { hotspots.length = 0; }
export function addHotspot(id, x, y, w, h, data) {
  hotspots.push({ id, x, y, w, h, data: data || null });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawBackground(ctx, run) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d1220');
  g.addColorStop(0.55, '#141a2c');
  g.addColorStop(1, '#0a0d16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // warm lantern glow behind the middle of the screen
  const glow = ctx.createRadialGradient(640, 330, 40, 640, 330, 520);
  glow.addColorStop(0, 'rgba(232,182,76,0.16)');
  glow.addColorStop(1, 'rgba(232,182,76,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // faint mine-rock speckles
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 317) % W, y = (i * 211) % H;
    ctx.fillRect(x, y, 3, 3);
  }
  // stalactites hanging from the mine roof
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  const stal = [[90, 66], [250, 44], [430, 78], [790, 52], [980, 70], [1160, 48]];
  for (const [x, len] of stal) {
    ctx.beginPath(); ctx.moveTo(x - 16, 56); ctx.lineTo(x + 16, 56); ctx.lineTo(x, 56 + len); ctx.closePath(); ctx.fill();
  }
  // drifting embers
  const t = Date.now() / 1000;
  for (let i = 0; i < 14; i++) {
    const x = (i * 173 + 60) % W;
    const y = 90 + ((i * 97) % 560) + Math.sin(t * 0.7 + i * 1.7) * 6;
    ctx.fillStyle = `rgba(232,182,76,${0.10 + 0.08 * Math.sin(t + i)})`;
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  void run;
}

function drawTopBar(ctx, run) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('LUMEN DELVE', 18, 36);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Floor ${Math.min(run.map.floor + 1, 8)} / 8`, 230, 35);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`Gold: ${run.gold}`, 360, 35);
  // player HP bar
  drawHpBar(ctx, 520, 18, 200, 20, run.hp, run.maxHp, '#e05252');
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`HP ${run.hp}/${run.maxHp}`, 730, 35);
  drawButton(ctx, 'deck-btn', 900, 10, 90, 36, 'Deck (' + run.deck.length + ')', '#2a3350');
  drawButton(ctx, 'map-btn', 1000, 10, 90, 36, 'Map [M]', '#2a3350');
  drawButton(ctx, 'sound-btn', 1100, 10, 90, 36, run.muted ? 'Muted' : 'Sound', '#2a3350');
}

export function drawButton(ctx, id, x, y, w, h, label, bg) {
  ctx.fillStyle = bg || '#3a2f16';
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#e8b64c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#f2e3c0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 5);
  addHotspot(id, x, y, w, h);
}

export function drawHpBar(ctx, x, y, w, h, hp, maxHp, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = color;
  if (frac > 0.02) { rr(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, 4); ctx.fill(); }
}

// --------------------------------------------------------------- cards
function drawCardIcon(ctx, icon, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#7a5c1e';
  ctx.fillStyle = '#e8b64c';
  ctx.lineWidth = 2;
  if (icon === 'jab' || icon === 'slash') {
    ctx.beginPath(); ctx.moveTo(-14, 14); ctx.lineTo(14, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(6, -14); ctx.moveTo(14, -14); ctx.lineTo(14, -6); ctx.stroke();
  } else if (icon === 'spark' || icon === 'flare') {
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(5, -4); ctx.lineTo(14, -2); ctx.lineTo(6, 5); ctx.lineTo(9, 15); ctx.lineTo(0, 7); ctx.lineTo(-9, 15); ctx.lineTo(-6, 5); ctx.lineTo(-14, -2); ctx.lineTo(-5, -4); ctx.closePath(); ctx.fill();
  } else if (icon === 'drop') {
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(12, 4, 0, 14); ctx.quadraticCurveTo(-12, 4, 0, -15); ctx.fill();
  } else if (icon === 'coal') {
    ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(-4, -12); ctx.lineTo(8, -10); ctx.lineTo(13, 4); ctx.lineTo(4, 13); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill();
  } else if (icon === 'burst') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'bell') {
    ctx.beginPath(); ctx.moveTo(-10, 8); ctx.quadraticCurveTo(-10, -10, 0, -12); ctx.quadraticCurveTo(10, -10, 10, 8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 13, 3, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'shield' || icon === 'ward' || icon === 'wall') {
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(12, -8); ctx.lineTo(12, 2); ctx.quadraticCurveTo(12, 12, 0, 16); ctx.quadraticCurveTo(-12, 12, -12, 2); ctx.lineTo(-12, -8); ctx.closePath(); ctx.fill();
  } else if (icon === 'box') {
    ctx.strokeRect(-11, -9, 22, 18);
    ctx.beginPath(); ctx.moveTo(-11, -2); ctx.lineTo(11, -2); ctx.stroke();
  } else if (icon === 'wind') {
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-14, -8 + i * 8); ctx.quadraticCurveTo(0, -12 + i * 8, 14, -8 + i * 8); ctx.stroke(); }
  } else if (icon === 'smoke') {
    ctx.beginPath(); ctx.arc(-6, 4, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(5, -4, 8, 0, Math.PI * 2); ctx.stroke();
  } else if (icon === 'dust') {
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-10 + (i % 3) * 10, -8 + Math.floor(i / 3) * 14, 2.5, 0, Math.PI * 2); ctx.fill(); }
  } else if (icon === 'flame' || icon === 'song') {
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(10, -2, 8, 6); ctx.quadraticCurveTo(6, 14, 0, 14); ctx.quadraticCurveTo(-8, 12, -7, 4); ctx.quadraticCurveTo(-6, -4, 0, -15); ctx.fill();
  }
  ctx.restore();
}

/** Draw one card face. id is the hotspot id (or null for no hotspot). */
export function drawCard(ctx, id, card, x, y, w, h, opts) {
  const def = cardDef(card.id);
  const o = opts || {};
  const playable = o.playable !== false;
  ctx.save();
  if (o.selected) ctx.translate(0, -18);
  ctx.fillStyle = playable ? '#f2e3c0' : '#8d8574';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = o.selected ? '#ffd76a' : '#7a5c1e';
  ctx.lineWidth = o.selected ? 3.5 : 2;
  ctx.stroke();
  // cost orb
  ctx.fillStyle = '#2a6db0';
  ctx.beginPath(); ctx.arc(x + 22, y + 22, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dfe9f5'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(def.cost), x + 22, y + 28);
  // name
  ctx.fillStyle = '#241a08';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(def.name + (card.up ? '+' : ''), x + w / 2 + 8, y + 28);
  // type
  ctx.fillStyle = '#7a5c1e';
  ctx.font = 'italic 11px Georgia, serif';
  ctx.fillText(def.type.toUpperCase(), x + w / 2, y + 46);
  // icon art
  drawCardIcon(ctx, def.icon, x + w / 2, y + 82, 1.15);
  // description
  ctx.fillStyle = '#241a08';
  ctx.font = '13px Georgia, serif';
  const lines = wrapText(ctx, cardText(def, card.up), w - 20);
  lines.forEach((ln, i) => ctx.fillText(ln, x + w / 2, y + 128 + i * 17));
  ctx.restore();
  if (id) addHotspot(id, x, y - (o.selected ? 18 : 0), w, h + (o.selected ? 18 : 0), { card });
}

// --------------------------------------------------------------- enemies
function drawEnemyArt(ctx, enemy, cx, cy, s) {
  const hue = enemy.def.hue;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const body = `hsl(${hue}, 45%, 42%)`;
  const dark = `hsl(${hue}, 50%, 26%)`;
  const glow = `hsl(${hue}, 90%, 65%)`;
  ctx.fillStyle = body;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  const shape = enemy.def.shape;
  if (shape === 'wisp') {
    ctx.beginPath(); ctx.moveTo(0, -55); ctx.quadraticCurveTo(34, -10, 26, 30); ctx.quadraticCurveTo(0, 48, -26, 30); ctx.quadraticCurveTo(-34, -10, 0, -55); ctx.fill(); ctx.stroke();
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(-10, -6, 5, 0, Math.PI * 2); ctx.arc(10, -6, 5, 0, Math.PI * 2); ctx.fill();
  } else if (shape === 'bat') {
    ctx.beginPath(); ctx.moveTo(-70, -20); ctx.quadraticCurveTo(-40, -55, -18, -18); ctx.quadraticCurveTo(0, -30, 18, -18); ctx.quadraticCurveTo(40, -55, 70, -20); ctx.quadraticCurveTo(30, 5, 0, 0); ctx.quadraticCurveTo(-30, 5, -70, -20); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -8, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-8, -12, 4, 0, Math.PI * 2); ctx.arc(8, -12, 4, 0, Math.PI * 2); ctx.fill();
  } else if (shape === 'gnawer') {
    ctx.beginPath(); ctx.ellipse(0, 0, 46, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -28, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-14, -14, 8, 10); ctx.fillRect(6, -14, 8, 10);
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-9, -28, 3.5, 0, Math.PI * 2); ctx.arc(9, -28, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (shape === 'lurker') {
    ctx.beginPath(); ctx.moveTo(-24, 45); ctx.quadraticCurveTo(-34, -20, -14, -42); ctx.quadraticCurveTo(0, -52, 14, -42); ctx.quadraticCurveTo(34, -20, 24, 45); ctx.quadraticCurveTo(0, 52, -24, 45); ctx.fill(); ctx.stroke();
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(-9, -30, 4, 0, Math.PI * 2); ctx.arc(9, -30, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.beginPath(); ctx.moveTo(-30, 10); ctx.lineTo(-48, 38); ctx.moveTo(30, 10); ctx.lineTo(48, 38); ctx.stroke();
  } else if (shape === 'hound') {
    ctx.beginPath(); ctx.ellipse(0, 12, 42, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(30, -22, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -38); ctx.lineTo(12, -54); ctx.lineTo(26, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -40); ctx.lineTo(36, -56); ctx.lineTo(46, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(36, -26, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(50, -16, 4, 0, Math.PI * 2); ctx.fill();
  } else if (shape === 'matriarch') {
    ctx.beginPath(); ctx.ellipse(0, 5, 52, 44, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 14 - 8, -32); ctx.lineTo(i * 14, -56); ctx.lineTo(i * 14 + 8, -32); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = glow;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * 16, -8, 5, 0, Math.PI * 2); ctx.fill(); }
  } else if (shape === 'king') {
    ctx.beginPath(); ctx.moveTo(-34, 50); ctx.quadraticCurveTo(-40, -10, -20, -30); ctx.lineTo(20, -30); ctx.quadraticCurveTo(40, -10, 34, 50); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8b64c';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 16 - 8, -30); ctx.lineTo(i * 16, -52); ctx.lineTo(i * 16 + 8, -30); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-9, -14, 4, 0, Math.PI * 2); ctx.arc(9, -14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.beginPath(); ctx.moveTo(38, 0); ctx.lineTo(62, -30); ctx.stroke();
  } else if (shape === 'widow') {
    // spider: round body, eight jointed legs, clustered eyes
    ctx.strokeStyle = dark; ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-20, -6 + i * 4); ctx.lineTo(-48, -30 + i * 16); ctx.lineTo(-62, -8 + i * 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, -6 + i * 4); ctx.lineTo(48, -30 + i * 16); ctx.lineTo(62, -8 + i * 14); ctx.stroke();
    }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 8, 34, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -26, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(-7, -30, 4, 0, Math.PI * 2); ctx.arc(7, -30, 4, 0, Math.PI * 2); ctx.arc(0, -20, 3, 0, Math.PI * 2); ctx.fill();
  } else { // mite
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = dark; ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * 14 - 8, 26); ctx.lineTo(i * 16 - 12, 48); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i * 14 + 8, 26); ctx.lineTo(i * 16 + 12, 48); ctx.stroke();
    }
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-11, -6, 5, 0, Math.PI * 2); ctx.arc(11, -6, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawIntentIcon(ctx, intent, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  const border = { attack: '#e05252', block: '#5a7ec6', buff: '#ff9a3c', debuff: '#a06ac6' }[intent.kind] || '#e8b64c';
  ctx.fillStyle = '#1c2438';
  ctx.strokeStyle = border;
  ctx.lineWidth = 2.5;
  rr(ctx, -34, -26, 68, 52, 9);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2.5;
  if (intent.kind === 'attack') {
    ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(10, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(2, -8); ctx.moveTo(10, -8); ctx.lineTo(10, 0); ctx.stroke();
  } else if (intent.kind === 'block') {
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(9, -6); ctx.lineTo(9, 1); ctx.quadraticCurveTo(9, 9, 0, 12); ctx.quadraticCurveTo(-9, 9, -9, 1); ctx.lineTo(-9, -6); ctx.closePath(); ctx.stroke();
  } else if (intent.kind === 'buff') {
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(9, 2); ctx.lineTo(3, 2); ctx.lineTo(3, 11); ctx.lineTo(-3, 11); ctx.lineTo(-3, 2); ctx.lineTo(-9, 2); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(9, -2); ctx.lineTo(3, -2); ctx.lineTo(3, -11); ctx.lineTo(-3, -11); ctx.lineTo(-3, -2); ctx.lineTo(-9, -2); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f2e3c0';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(intentLabel(intent), 0, 23);
  ctx.restore();
}

// --------------------------------------------------------------- screens
/** The Lantern Keeper, drawn at the player's side of the combat screen. */
function drawKeeper(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const glow = ctx.createRadialGradient(40, 0, 4, 40, 0, 46);
  glow.addColorStop(0, 'rgba(232,182,76,0.35)');
  glow.addColorStop(1, 'rgba(232,182,76,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(40, 0, 46, 0, Math.PI * 2); ctx.fill();
  // hooded cloak
  ctx.fillStyle = '#2a3350';
  ctx.strokeStyle = '#141a2c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, 42);
  ctx.quadraticCurveTo(-26, -14, -12, -30);
  ctx.quadraticCurveTo(0, -42, 12, -30);
  ctx.quadraticCurveTo(26, -14, 26, 42);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // hood shadow and glowing eyes
  ctx.fillStyle = '#0a0d16';
  ctx.beginPath(); ctx.ellipse(0, -20, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(-4, -21, 2, 0, Math.PI * 2); ctx.arc(4, -21, 2, 0, Math.PI * 2); ctx.fill();
  // lantern in hand
  ctx.strokeStyle = '#7a5c1e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(24, -2); ctx.lineTo(36, 0); ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.moveTo(34, -10); ctx.lineTo(46, -10); ctx.lineTo(46, 8); ctx.lineTo(34, 8); ctx.closePath(); ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTitle(ctx, run) {
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('LUMEN DELVE', 640, 250);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A lanternlit roguelike deckbuilder', 640, 300);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Carry your lantern down into the living mine. Fight its creatures,', 640, 360);
  ctx.fillText('gather cards and gold, and defeat The Hollow King on floor 8.', 640, 386);
  drawButton(ctx, 'begin-btn', 540, 430, 200, 56, 'Begin the Descent', '#3a2f16');
  ctx.fillStyle = '#9aa3b5';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Click a card to play it  •  Keys 1-5 play cards  •  E ends turn  •  D deck  •  M map', 640, 540);
  ctx.fillText('3 Energy each turn  •  Draw 5 cards  •  Watch enemy intents before they strike', 640, 566);
}

function drawMap(ctx, run, interactive) {
  const clickable = interactive !== false;
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE LIVING MINE', 640, 100);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Choose a room. Each floor you clear brings you closer to The Hollow King.', 640, 128);
  const floors = run.map.floors;
  // connecting roads: each room links to the nearest room(s) ahead, so the
  // map reads as branching paths instead of a web; every room ahead gets
  // at least one road into it.
  ctx.strokeStyle = 'rgba(232,182,76,0.55)';
  ctx.lineWidth = 2.5;
  const linked = new Set();
  for (let f = 0; f < floors.length - 1; f++) {
    for (const a of floors[f]) {
      const next = floors[f + 1].slice().sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x));
      const targets = [next[0]];
      if (next[1] && Math.abs(next[1].x - a.x) <= Math.abs(next[0].x - a.x) * 1.6 + 60) targets.push(next[1]);
      for (const b of targets) {
        ctx.beginPath(); ctx.moveTo(a.x, a.y + 26); ctx.lineTo(b.x, b.y - 26); ctx.stroke();
        linked.add(b.id);
      }
    }
    for (const b of floors[f + 1]) {
      if (!linked.has(b.id)) {
        const prev = floors[f].slice().sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0];
        ctx.beginPath(); ctx.moveTo(prev.x, prev.y + 26); ctx.lineTo(b.x, b.y - 26); ctx.stroke();
      }
    }
  }
  const kindColor = { battle: '#c65a4a', elite: '#a03a8c', rest: '#4a9e6a', shop: '#e8b64c', event: '#5a7ec6', boss: '#d4a017' };
  const kindGlyph = { battle: '⚔', elite: '☠', rest: '✚', shop: '$', event: '?', boss: '♛' };
  for (let f = 0; f < floors.length; f++) {
    for (const n of floors[f]) {
      const isCurrent = f === run.map.floor;
      const isDone = n.done;
      ctx.fillStyle = isDone ? '#3a4152' : kindColor[n.kind];
      ctx.beginPath(); ctx.arc(n.x, n.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isCurrent ? '#ffd76a' : '#0a0d16';
      ctx.lineWidth = isCurrent ? 4 : 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(isDone ? '✓' : kindGlyph[n.kind], n.x, n.y + 7);
      ctx.fillStyle = isCurrent ? '#ffd76a' : '#cfd6e4';
      ctx.font = '13px Georgia, serif';
      ctx.fillText(roomLabel(n.kind), n.x, n.y + 44);
      if (isCurrent && clickable) addHotspot('room-' + n.id, n.x - 30, n.y - 30, 60, 60, { room: n });
    }
  }
  ctx.fillStyle = '#9aa3b5';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  const avail = floors[run.map.floor] || [];
  if (avail.length) ctx.fillText(roomHint(avail[0].kind), 640, 760);
}

function drawCombat(ctx, run) {
  const e = run.enemy;
  // enemy intent bubble
  if (e) {
    drawIntentIcon(ctx, e.intent, 640, 120);
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Enemy intends:', 640, 88);
    // shadow under the enemy, then the creature itself, larger
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(640, 398, 120, 12, 0, 0, Math.PI * 2); ctx.fill();
    drawEnemyArt(ctx, e, 640, 300, 1.75);
    // enemy name + HP
    ctx.fillStyle = '#f2e3c0';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(e.def.name, 640, 420);
    drawHpBar(ctx, 520, 432, 240, 18, e.hp, e.maxHp, '#c65a4a');
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(`HP ${e.hp}/${e.maxHp}`, 640, 472);
    // enemy statuses
    const statuses = [];
    if (e.block > 0) statuses.push(`Block ${e.block}`);
    if (e.str > 0) statuses.push(`Strength ${e.str}`);
    if (e.vuln > 0) statuses.push(`Frail ${e.vuln}`);
    if (e.weak > 0) statuses.push(`Dim ${e.weak}`);
    if (e.burn > 0) statuses.push(`Burn ${e.burn}`);
    if (statuses.length) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = '15px Georgia, serif';
      ctx.fillText(statuses.join('   •   '), 640, 496);
    }
  }
  // player status line
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2e3c0';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Lantern Keeper', 30, 540);
  const pStats = [];
  if (run.block > 0) pStats.push(`Block ${run.block}`);
  if (run.strength > 0) pStats.push(`Strength ${run.strength}`);
  if (run.glow > 0) pStats.push(`Lantern Song ${run.glow}`);
  if (run.weakTurns > 0) pStats.push(`Dim ${run.weakTurns}`);
  if (run.vulnTurns > 0) pStats.push(`Frail ${run.vulnTurns}`);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(pStats.join('   •   ') || 'No active effects', 30, 564);
  drawKeeper(ctx, 95, 645, 1);
  // energy orb — above the End Turn button, clear of the hand
  ctx.fillStyle = '#2a6db0';
  ctx.beginPath(); ctx.arc(1175, 548, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dfe9f5'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${run.energy}/${run.energyMax}`, 1175, 557);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('ENERGY', 1175, 596);
  // end turn button
  drawButton(ctx, 'end-turn-btn', 1110, 600, 130, 48, 'End Turn [E]', '#3a2f16');
  // draw / discard piles
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, 24, 700, 76, 56, 8); ctx.fill();
  ctx.fillStyle = '#f2e3c0'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Draw', 62, 722);
  ctx.fillText(String(run.drawPile.length), 62, 744);
  addHotspot('draw-pile', 24, 700, 76, 56);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, 1180, 700, 76, 56, 8); ctx.fill();
  ctx.fillStyle = '#f2e3c0';
  ctx.fillText('Discard', 1218, 722);
  ctx.fillText(String(run.discardPile.length), 1218, 744);
  addHotspot('discard-pile', 1180, 700, 76, 56);
  // hand
  const n = run.hand.length;
  const cw = 150, ch = 205;
  const totalW = n * (cw + 8) - 8;
  const startX = (W - totalW) / 2;
  run.hand.forEach((card, i) => {
    const def = cardDef(card.id);
    const playable = def.cost <= run.energy;
    drawCard(ctx, 'hand-card-' + i, card, startX + i * (cw + 8), 560, cw, ch,
      { playable, selected: run.selectedHandIndex === i });
  });
  // hint
  ctx.fillStyle = '#9aa3b5';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a card to play it  •  Keys 1-5 play a card  •  E ends your turn', 640, 790);
}

function drawReward(ctx, run) {
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPOILS OF THE DEEP', 640, 110);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`You earned ${run.rewardGold} gold. Choose one card to add to your deck:`, 640, 150);
  run.rewardCards.forEach((id, i) => {
    drawCard(ctx, 'reward-card-' + i, { id, up: false }, 340 + i * 200, 220, 170, 230, {});
  });
  drawButton(ctx, 'reward-skip-btn', 570, 500, 140, 48, 'Skip', '#2a3350');
}

function drawShop(ctx, run) {
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('LANTERN SHOP', 640, 110);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`Your gold: ${run.gold}`, 640, 148);
  run.shopStock.forEach((item, i) => {
    const x = 300 + i * 230;
    drawCard(ctx, item.sold ? null : 'shop-card-' + i, { id: item.id, up: false }, x, 200, 170, 230, { playable: !item.sold });
    ctx.fillStyle = item.sold ? '#9aa3b5' : '#ffd76a';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.sold ? 'SOLD' : `${item.price} gold`, x + 85, 462);
  });
  drawButton(ctx, 'shop-remove-btn', 430, 520, 200, 48, run.shopRemoveUsed ? 'Card Removed' : 'Remove a card (60g)', '#2a3350');
  drawButton(ctx, 'shop-leave-btn', 660, 520, 140, 48, 'Leave Shop', '#3a2f16');
  ctx.fillStyle = '#9aa3b5';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Removing a card takes the first non-starter card from your deck.', 640, 600);
}

function drawRest(ctx, run) {
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('A QUIET NOOK', 640, 130);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('A warm pocket of air in the cold mine. Catch your breath:', 640, 172);
  drawButton(ctx, 'rest-heal-btn', 380, 260, 220, 90, 'Rest — Heal 15 HP', '#2a5c3a');
  drawButton(ctx, 'rest-upgrade-btn', 680, 260, 220, 90, 'Tend the Flame — Upgrade a card', '#3a2f16');
  ctx.fillStyle = '#9aa3b5';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Choose one, then move on to the next floor.', 640, 420);
}

function drawEvent(ctx, run) {
  const ev = run.event;
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(ev.title, 640, 150);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '17px Georgia, serif';
  const lines = wrapText(ctx, ev.text, 700);
  lines.forEach((ln, i) => ctx.fillText(ln, 640, 210 + i * 26));
  ev.choices.forEach((c, i) => {
    drawButton(ctx, 'event-choice-' + i, 440, 300 + i * 70, 400, 52, c.label, '#3a2f16');
  });
}

function drawEndScreen(ctx, run, won) {
  ctx.fillStyle = won ? '#e8b64c' : '#c65a4a';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'THE MINE IS QUIET' : 'THE LANTERN GOES OUT', 640, 260);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '19px Georgia, serif';
  ctx.fillText(won
    ? 'The Hollow King is defeated. Your light reaches the surface again.'
    : 'Your light fades in the dark. The mine keeps its secrets — for now.', 640, 310);
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`Rooms cleared: ${run.roomsCleared}   •   Creatures defeated: ${run.kills}   •   Gold held: ${run.gold}   •   Deck: ${run.deck.length} cards`, 640, 380);
  drawButton(ctx, 'again-btn', 540, 440, 200, 56, 'Delve Again', '#3a2f16');
}

function drawDeckView(ctx, run) {
  ctx.fillStyle = 'rgba(5,7,12,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e8b64c';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`YOUR DECK — ${run.deck.length} CARDS`, 640, 70);
  const perRow = 6;
  run.deck.forEach((card, i) => {
    const x = 130 + (i % perRow) * 180;
    const y = 110 + Math.floor(i / perRow) * 240;
    drawCard(ctx, null, card, x, y, 150, 205, {});
  });
  drawButton(ctx, 'deck-close-btn', 570, 740, 140, 44, 'Close [D]', '#2a3350');
}

function drawFloats(ctx, run) {
  ctx.textAlign = 'center';
  for (const f of run.floats) {
    ctx.globalAlpha = Math.min(1, f.t);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

/** The one render entry point: draws the current screen and rebuilds hotspots. */
export function renderGame(ctx, run) {
  clearHotspots();
  drawBackground(ctx, run);
  if (run.screen === 'title') { drawTitle(ctx, run); return; }
  drawTopBar(ctx, run);
  if (run.screen === 'map') drawMap(ctx, run);
  else if (run.screen === 'combat') drawCombat(ctx, run);
  else if (run.screen === 'reward') drawReward(ctx, run);
  else if (run.screen === 'shop') drawShop(ctx, run);
  else if (run.screen === 'rest') drawRest(ctx, run);
  else if (run.screen === 'event') drawEvent(ctx, run);
  else if (run.screen === 'victory') drawEndScreen(ctx, run, true);
  else if (run.screen === 'gameover') drawEndScreen(ctx, run, false);
  if (run.deckView && run.screen !== 'title') drawDeckView(ctx, run);
  if (run.mapView && run.screen === 'combat') {
    ctx.fillStyle = 'rgba(5,7,12,0.88)';
    ctx.fillRect(0, 0, W, H);
    drawMap(ctx, run, false);
    drawButton(ctx, 'map-close-btn', 570, 740, 140, 44, 'Close [M]', '#2a3350');
  }
  drawFloats(ctx, run);
  if (run.message) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(run.message, 640, 74);
  }
}

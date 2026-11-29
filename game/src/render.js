// Ember Clash — drawing. One file, one job: everything the player sees,
// drawn on one canvas with flat shapes (no image files, no network).
import { ARENA, MOVES, ROUND_TIME } from './config.js';
import { PHASE } from './engine.js';
import { STATE } from './fighter.js';

const W = ARENA.width;
const H = ARENA.height;

/** On-screen buttons, in arena coordinates. renderButtons fills this. */
export const buttons = {
  fight: null, rematch: null, cpu: null, mute: null,
  p1: { jab: null, kick: null, special: null },
  p2: { jab: null, kick: null, special: null },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b1030');
  g.addColorStop(0.55, '#2c1445');
  g.addColorStop(1, '#120a1e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Ember moon and drifting embers.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(1150, 280, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9d5c';
  ctx.beginPath(); ctx.arc(1138, 270, 35, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 180, 80, 0.5)';
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 173 + t * 12) % 1300) - 10;
    const y = 120 + ((i * 97) % 380) + Math.sin(t * 0.8 + i) * 14;
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // Distant torii silhouette.
  ctx.fillStyle = '#241335';
  ctx.fillRect(120, 300, 26, 340);
  ctx.fillRect(1000, 300, 26, 340);
  ctx.fillRect(80, 292, 106, 22);
  ctx.fillRect(960, 292, 106, 22);
  ctx.fillRect(96, 340, 74, 14);
  ctx.fillRect(976, 340, 74, 14);
  // Floor.
  const fg = ctx.createLinearGradient(0, ARENA.groundY, 0, H);
  fg.addColorStop(0, '#3d2b52');
  fg.addColorStop(1, '#241631');
  ctx.fillStyle = fg;
  ctx.fillRect(0, ARENA.groundY, W, H - ARENA.groundY);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(0, ARENA.groundY, W, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let x = 40; x < W; x += 120) ctx.fillRect(x, ARENA.groundY + 30, 60, 3);
}

function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  const bob = f.state === STATE.IDLE ? Math.sin(t * 3 + f.index * 2) * 3 : 0;
  const walkSwing = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 8 : 0;
  const top = f.y - f.height + bob;
  ctx.save();
  ctx.translate(f.x, 0);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, ARENA.groundY + 12, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Tail (fox) / back stripe (badger).
  ctx.fillStyle = d.dark;
  if (f.def.id === 'kira') {
    ctx.beginPath();
    ctx.moveTo(-dir * 18, f.y - 60);
    ctx.quadraticCurveTo(-dir * 78, f.y - 70 + Math.sin(t * 4) * 6, -dir * 66, f.y - 22);
    ctx.quadraticCurveTo(-dir * 40, f.y - 34, -dir * 18, f.y - 44);
    ctx.fill();
    ctx.fillStyle = d.light;
    ctx.beginPath(); ctx.arc(-dir * 66, f.y - 26, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Legs.
  const legSpread = f.state === STATE.WALK ? walkSwing : (f.state === STATE.ATTACK ? 10 : 6);
  ctx.fillStyle = '#241631';
  ctx.fillRect(-16 - legSpread * 0.4, f.y - 52, 14, 52);
  ctx.fillRect(2 + legSpread * 0.4, f.y - 52, 14, 52);
  // Body.
  ctx.fillStyle = d.body;
  rr(ctx, -30, top + 52, 60, 62, 14);
  ctx.fill();
  ctx.fillStyle = d.light;
  rr(ctx, -30 + (dir > 0 ? 26 : 4), top + 52, 30, 62, 12);
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-30, top + 96, 60, 8);
  // Arms: extended when attacking.
  ctx.fillStyle = d.body;
  const attacking = f.state === STATE.ATTACK && f.move;
  if (attacking && f.move === 'kick') {
    // Extended leg for the kick.
    ctx.fillStyle = '#241631';
    ctx.fillRect(dir > 0 ? 20 : -78, f.y - 62, 58, 14);
    ctx.fillStyle = d.body;
    ctx.fillRect(dir > 0 ? 20 : -78, f.y - 62, 58, 14);
  } else if (attacking) {
    const reach = f.move === 'special' ? 52 : (f.move === 'jab' ? 46 : 40);
    ctx.fillRect(dir > 0 ? 18 : -18 - reach, top + 62, reach, 14);
    ctx.beginPath(); ctx.arc(dir > 0 ? 18 + reach : -18 - reach, top + 69, 10, 0, Math.PI * 2); ctx.fill();
  } else {
    // Guard arms.
    ctx.fillRect(dir > 0 ? 14 : -34, top + 60, 20, 12);
    ctx.fillRect(dir > 0 ? 14 : -34, top + 78, 20, 12);
  }
  // Head.
  ctx.fillStyle = d.body;
  ctx.beginPath(); ctx.arc(0, top + 26, 26, 0, Math.PI * 2); ctx.fill();
  // Ears.
  ctx.fillStyle = d.body;
  ctx.beginPath(); ctx.moveTo(-20, top + 8); ctx.lineTo(-26, top - 18); ctx.lineTo(-6, top + 2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(20, top + 8); ctx.lineTo(26, top - 18); ctx.lineTo(6, top + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = d.ear;
  ctx.beginPath(); ctx.moveTo(-19, top + 6); ctx.lineTo(-23, top - 10); ctx.lineTo(-9, top + 1); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(19, top + 6); ctx.lineTo(23, top - 10); ctx.lineTo(9, top + 1); ctx.closePath(); ctx.fill();
  // Badger stripe.
  if (f.def.id === 'bram') {
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(-4, top - 2, 8, 30);
  }
  // Eyes: angry when attacking, X when KO'd.
  ctx.fillStyle = '#1a1026';
  if (f.state === STATE.KO) {
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('×', -10, top + 30);
    ctx.fillText('×', 12, top + 30);
  } else {
    const ey = top + 24;
    ctx.beginPath(); ctx.arc(dir * 8 - 6, ey, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(dir * 8 + 10, ey, 4, 0, Math.PI * 2); ctx.fill();
    // Brows.
    ctx.strokeStyle = '#1a1026'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(dir * 8 - 12, ey - 8); ctx.lineTo(dir * 8 - 2, ey - 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(dir * 8 + 6, ey - 5); ctx.lineTo(dir * 8 + 16, ey - 8); ctx.stroke();
  }
  // Block shield.
  if (f.state === STATE.BLOCK) {
    ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(159, 216, 255, 0.25)';
    ctx.beginPath(); ctx.arc(dir * 34, top + 70, 44, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // Hit flash.
  if (f.state === STATE.HIT) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(0, top + 60, 52, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Range arc while an attack is active, so reach reads on screen.
  if (attacking && f.move !== 'special') {
    const def = MOVES[f.move];
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.55)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(f.x, f.chestY, def.range, dir > 0 ? -0.5 : Math.PI - 0.5, dir > 0 ? 0.5 : Math.PI + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawProjectile(ctx, p) {
  ctx.save();
  ctx.fillStyle = p.color;
  ctx.shadowColor = p.color;
  ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.max);
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, frac, flip, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, 26, 6); ctx.fill();
  ctx.fillStyle = '#3a2b4d';
  rr(ctx, x, y, w, 20, 4); ctx.fill();
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = frac > 0.3 ? color : '#ff3b30';
  if (flip) { rr(ctx, x + w - fw, y, fw, 20, 4); ctx.fill(); }
  else { rr(ctx, x, y, fw, 20, 4); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + 4, y + 2, Math.max(0, fw - 8), 4);
}

function drawHud(ctx, match, t) {
  const [a, b] = match.fighters;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${a.def.name} · ${a.def.title}`, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.def.name} · ${b.def.title}`, W - 40, 44);
  healthBar(ctx, 40, 56, 480, a.hp / a.maxHp, false, '#ff7a1a');
  healthBar(ctx, W - 520, 56, 480, b.hp / b.maxHp, true, '#2ec4b6');
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = match.wins[0] > i ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(60 + i * 26, 100, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = match.wins[1] > i ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(W - 60 - i * 26, 100, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = '#1a1026';
  ctx.beginPath(); ctx.arc(W / 2, 66, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.timer)), W / 2, 77);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(`ROUND ${match.round}`, W / 2, 116);
  // Meter bars.
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('METER — special costs 25', 40, 132);
  ctx.fillStyle = '#3a2b4d'; ctx.fillRect(40, 138, 200, 8);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(40, 138, 200 * (a.meter / 100), 8);
  ctx.textAlign = 'right';
  ctx.fillText('METER — special costs 25', W - 40, 132);
  ctx.fillStyle = '#3a2b4d'; ctx.fillRect(W - 240, 138, 200, 8);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(W - 240 + 200 * (1 - b.meter / 100), 138, 200 * (b.meter / 100), 8);
  void t;
}

function drawMoveButtons(ctx, match) {
  const labels = [['jab', 'JAB'], ['kick', 'KICK'], ['special', 'BOLT']];
  const y = 716;
  for (const side of [0, 1]) {
    const f = match.fighters[side];
    const x0 = side === 0 ? 40 : W - 40 - 3 * 96;
    labels.forEach(([key, label], i) => {
      const x = x0 + i * 96;
      const ready = key !== 'special' || f.meter >= 25;
      ctx.fillStyle = ready ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)';
      rr(ctx, x, y, 88, 44, 8); ctx.fill();
      ctx.strokeStyle = ready ? f.def.accent : 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = ready ? '#fff' : 'rgba(255,255,255,0.4)';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + 44, y + 28);
      buttons[side === 0 ? 'p1' : 'p2'][key] = { x, y, w: 88, h: 44 };
    });
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H bolt      P2: ←/→ move · ↑ jump · ↓ block · , jab · . kick · / bolt      R rematch · M mute', W / 2, 786);
}

function drawTitle(ctx, match, t) {
  ctx.fillStyle = 'rgba(10, 5, 20, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('EMBER CLASH', W / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Kira the Ember Fox  vs  Bram the Stone Badger', W / 2, 300);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('A two-player fighting game. Jab is quick and short, kick reaches further,', W / 2, 350);
  ctx.fillText('and the Ember Bolt flies across the whole arena — but it costs 25 meter.', W / 2, 376);
  ctx.fillText('First to 2 rounds wins the match. 60 seconds a round.', W / 2, 402);
  // FIGHT button.
  ctx.fillStyle = '#ff7a1a';
  rr(ctx, W / 2 - 130, 440, 260, 64, 12); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('FIGHT!', W / 2, 482);
  buttons.fight = { x: W / 2 - 130, y: 440, w: 260, h: 64 };
  // CPU toggle.
  ctx.fillStyle = match.cpuP2 ? '#2ec4b6' : 'rgba(255,255,255,0.14)';
  rr(ctx, W / 2 - 170, 524, 340, 44, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(match.cpuP2 ? 'P2: CPU opponent — ON (click to turn off)' : 'P2: CPU opponent — OFF (click for solo play)', W / 2, 552);
  buttons.cpu = { x: W / 2 - 170, y: 524, w: 340, h: 44 };
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '14px sans-serif';
  ctx.fillText('Keyboard: P1 A/D/W/S + F/G/H · P2 arrows + , . / · or click the move buttons below each fighter.', W / 2, 610);
  ctx.fillText('No network, no files beyond this folder. Sounds are synthesised live.', W / 2, 632);
  void t;
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 5, 20, 0.45)';
  ctx.fillRect(0, 250, W, 130);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(match.banner, W / 2, 312);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(match.subBanner, W / 2, 350);
  if (match.phase === PHASE.MATCH_END) {
    ctx.fillStyle = '#ff7a1a';
    rr(ctx, W / 2 - 120, 396, 240, 52, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('REMATCH', W / 2, 430);
    buttons.rematch = { x: W / 2 - 120, y: 396, w: 240, h: 52 };
  }
}

/** Draw one frame. `t` is seconds since page load. */
export function render(ctx, match, t) {
  ctx.save();
  if (match.shake > 0) ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  drawStage(ctx, t);
  buttons.fight = null; buttons.rematch = null; buttons.cpu = null;
  if (match.phase !== PHASE.TITLE) {
    for (const f of match.fighters) drawFighter(ctx, f, t);
    for (const p of match.projectiles) drawProjectile(ctx, p);
    drawSparks(ctx, match.sparks);
    drawHud(ctx, match, t);
    drawMoveButtons(ctx, match);
  } else {
    // Title screen: park the fighters at the edges so they never cover the
    // centred title text and buttons.
    const saved = match.fighters.map((f) => f.x);
    match.fighters[0].x = 250;
    match.fighters[1].x = 1030;
    for (const f of match.fighters) drawFighter(ctx, f, t);
    match.fighters[0].x = saved[0];
    match.fighters[1].x = saved[1];
    drawMoveButtons(ctx, match);
  }
  if (match.phase === PHASE.TITLE) drawTitle(ctx, match, t);
  else drawBanner(ctx, match);
  ctx.restore();
}

// Ember Clash — bootstrap. One file, one job: wire input, the match and the
// canvas together and run the loop. ?shot=start|fight|ko stages a screenshot
// scene instead of the title screen.
import { ARENA, STEP } from './config.js';
import { Match, PHASE } from './engine.js';
import { bindInput, endFrame, queueMouseMove, readPlayer, takeClick } from './input.js';
import { buttons, render } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const match = new Match();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

canvas.width = ARENA.width;
canvas.height = ARENA.height;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / ARENA.width, window.innerHeight / ARENA.height);
  canvas.style.width = `${Math.floor(ARENA.width * scale)}px`;
  canvas.style.height = `${Math.floor(ARENA.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
bindInput();

if (shot) {
  stageShot(shot, match);
} else {
  match.phase = PHASE.TITLE;
}

function inBox(click, box) {
  return box && click.x >= box.x && click.x <= box.x + box.w && click.y >= box.y && click.y <= box.y + box.h;
}

function toArena(click) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((click.x - rect.left) / rect.width) * ARENA.width,
    y: ((click.y - rect.top) / rect.height) * ARENA.height,
  };
}

function handleClick(raw) {
  if (!raw) return;
  ensureAudio();
  const click = toArena(raw);
  if (match.phase === PHASE.TITLE) {
    if (inBox(click, buttons.fight)) { sfx.select(); match.resetMatch(); return; }
    if (inBox(click, buttons.cpu)) { match.cpuP2 = !match.cpuP2; sfx.select(); return; }
  }
  if (match.phase === PHASE.MATCH_END && inBox(click, buttons.rematch)) {
    sfx.select(); match.resetMatch(); return;
  }
  // Move buttons under each fighter.
  for (const side of [0, 1]) {
    const set = side === 0 ? buttons.p1 : buttons.p2;
    for (const key of ['jab', 'kick', 'special']) {
      if (inBox(click, set[key])) { queueMouseMove(side, key); return; }
    }
  }
}

let last = performance.now();
let acc = 0;
let lastStatus = '';

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const click = takeClick();
  if (click) handleClick(click);
  // Keyboard shortcuts that live outside the fight.
  if (match.phase === PHASE.MATCH_END) {
    // R for rematch is read from the held keys via a fresh keydown listener.
  }
  const intents = [readPlayer(0), readPlayer(1)];
  if (!shot) {
    acc += dt;
    while (acc >= STEP) { match.step(STEP, intents); acc -= STEP; }
  }
  render(ctx, match, now / 1000);
  // Screen-reader status line.
  const [a, b] = match.fighters;
  const status = match.phase === PHASE.TITLE
    ? 'Ember Clash title screen. Press FIGHT or click to start.'
    : `${a.def.name} ${a.hp} health, ${b.def.name} ${b.hp} health, round ${match.round}, ${Math.ceil(match.timer)} seconds left. ${match.banner}`;
  if (status !== lastStatus) { statusEl.textContent = status; lastStatus = status; }
  endFrame();
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && match.phase === PHASE.MATCH_END && !shot) { match.resetMatch(); }
  if (e.code === 'KeyM') { const m = toggleMute(); statusEl.textContent = m ? 'Sound muted.' : 'Sound on.'; }
  if (e.code === 'Enter' && match.phase === PHASE.TITLE && !shot) { ensureAudio(); sfx.select(); match.resetMatch(); }
  if (e.code === 'KeyC' && match.phase === PHASE.TITLE && !shot) { match.cpuP2 = !match.cpuP2; }
});

requestAnimationFrame(frame);

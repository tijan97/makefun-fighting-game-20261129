// Ember Clash — input. Keyboard for both players plus clickable on-screen
// buttons (mouse). One file, one job: it only reports what is pressed.
export const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'],
  jab: ['KeyF'], kick: ['KeyG'], special: ['KeyH'],
};
export const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'],
  jab: ['Comma'], kick: ['Period'], special: ['Slash'],
};

const held = new Set();
const pressed = new Set();
const mouseQueue = []; // { player: 0|1, move: 'jab'|'kick'|'special' }
let clickPos = null;

export function bindInput() {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  window.addEventListener('mousedown', (e) => { clickPos = { x: e.clientX, y: e.clientY }; });
}

function anyHeld(codes) { return codes.some((c) => held.has(c)); }
function anyPressed(codes) { return codes.some((c) => pressed.has(c)); }

/** Read this frame's intent for one player: { move, jump, block, jab, kick, special }. */
export function readPlayer(index) {
  const keys = index === 0 ? P1_KEYS : P2_KEYS;
  const out = {
    move: (anyHeld(keys.right) ? 1 : 0) - (anyHeld(keys.left) ? 1 : 0),
    jump: anyPressed(keys.jump),
    block: anyHeld(keys.block),
    jab: anyPressed(keys.jab),
    kick: anyPressed(keys.kick),
    special: anyPressed(keys.special),
  };
  // Mouse buttons queue a move for their player.
  for (let i = mouseQueue.length - 1; i >= 0; i -= 1) {
    if (mouseQueue[i].player === index) {
      out[mouseQueue[i].move] = true;
      mouseQueue.splice(i, 1);
    }
  }
  return out;
}

export function queueMouseMove(player, move) { mouseQueue.push({ player, move }); }

/** The last mouse click in CSS pixels, consumed once. */
export function takeClick() { const c = clickPos; clickPos = null; return c; }

/** Clear edge-triggered presses at the end of each frame. */
export function endFrame() { pressed.clear(); }

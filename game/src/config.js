// Ember Clash — arena, fighters and move table.
// One file, one job: every number the fight balances on lives here.
export const ARENA = { width: 1280, height: 800, groundY: 648, leftWall: 60, rightWall: 1220 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

// A move: reach in pixels from the attacker's chest, damage, and how long each
// phase lasts, in frames at 60 fps. Jab is quick and short, kick reaches
// further and hits harder but recovers slower, special throws a projectile.
export const MOVES = {
  jab:     { name: 'Ember Jab',    range: 78,  damage: 6,  startup: 4,  active: 4,  recovery: 10, meter: 6,  knockback: 4 },
  kick:    { name: 'Sweep Kick',   range: 118, damage: 10, startup: 8,  active: 5,  recovery: 16, meter: 9,  knockback: 9 },
  special: { name: 'Ember Bolt',   range: 0,   damage: 12, startup: 12, active: 3,  recovery: 22, meter: -25, knockback: 12, projectile: true },
};
export const BLOCK_CHIP = 1;
export const WALK_SPEED = 260;
export const JUMP_SPEED = 620;
export const GRAVITY = 1800;

export const FIGHTERS = [
  {
    id: 'kira', name: 'KIRA', title: 'the Ember Fox',
    body: '#ff7a1a', dark: '#c24e00', light: '#ffb347', accent: '#ffd23f',
    ear: '#ff9d5c', hp: 100, speed: 1.0,
  },
  {
    id: 'bram', name: 'BRAM', title: 'the Stone Badger',
    body: '#2ec4b6', dark: '#0f7a70', light: '#7fe7dc', accent: '#e8f6f3',
    ear: '#9be8df', hp: 100, speed: 0.92,
  },
];

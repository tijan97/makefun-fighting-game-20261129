// Ember Clash — the fighter. One file, one job: one fighter's body, state
// machine and attacks. The match (engine.js) decides hits and rounds.
import { ARENA, GRAVITY, JUMP_SPEED, MOVES, WALK_SPEED } from './config.js';

export const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', ATTACK: 'attack',
  BLOCK: 'block', HIT: 'hit', KO: 'ko', WIN: 'win',
};

export class Fighter {
  constructor(def, index, x) {
    this.def = def;
    this.index = index;
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = index === 0 ? 1 : -1;
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.meter = 0;
    this.state = STATE.IDLE;
    this.stateTime = 0;
    this.move = null;      // active MOVES key
    this.moveFrame = 0;    // frame inside the active move
    this.moveHit = false;  // this swing already landed
    this.onGround = true;
    this.walkPhase = 0;
  }

  get width() { return 64; }
  get height() { return 148; }
  get alive() { return this.hp > 0; }
  get chestX() { return this.x; }
  get chestY() { return this.y - 92; }

  setState(state) {
    if (this.state === state) return;
    this.state = state;
    this.stateTime = 0;
    if (state !== STATE.ATTACK) { this.move = null; this.moveFrame = 0; this.moveHit = false; }
  }

  startMove(key) {
    const def = MOVES[key];
    if (!def) return false;
    if (key === 'special' && this.meter < 25) return false;
    if (this.state === STATE.ATTACK || this.state === STATE.HIT || this.state === STATE.KO) return false;
    if (key === 'special') this.meter -= 25;
    this.move = key;
    this.moveFrame = 0;
    this.moveHit = false;
    this.setState(STATE.ATTACK);
    this.state = STATE.ATTACK;
    return true;
  }

  takeHit(damage, knockback, fromX) {
    if (this.state === STATE.KO) return 'ko';
    const blocking = this.state === STATE.BLOCK && this.onGround;
    const dir = this.x >= fromX ? 1 : -1;
    if (blocking) {
      this.hp = Math.max(0, this.hp - 1);
      this.vx = dir * knockback * 0.4;
      return 'block';
    }
    this.hp = Math.max(0, this.hp - damage);
    this.vx = dir * knockback;
    this.meter = Math.min(100, this.meter + 4);
    if (this.hp <= 0) { this.setState(STATE.KO); return 'ko'; }
    this.setState(STATE.HIT);
    return 'hit';
  }

  gainMeter(n) { this.meter = Math.min(100, this.meter + n); }

  reset(x) {
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0; this.vy = 0;
    this.hp = this.maxHp;
    this.meter = 0;
    this.setState(STATE.IDLE);
    this.facing = this.index === 0 ? 1 : -1;
  }

  /** Advance one fixed step from this frame's input intent. */
  update(dt, intent, foe) {
    this.stateTime += dt;
    this.facing = foe.x >= this.x ? 1 : -1;
    if (this.state === STATE.KO || this.state === STATE.WIN) {
      this.vx *= 0.86;
      this.x += this.vx * dt;
      this.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, this.x));
      return;
    }
    if (this.state === STATE.HIT) {
      this.vx *= 0.8;
      this.x += this.vx * dt;
      if (this.stateTime > 0.32) this.setState(STATE.IDLE);
      this.clamp();
      return;
    }
    if (this.state === STATE.ATTACK) {
      this.moveFrame += 1;
      const def = MOVES[this.move];
      const total = def.startup + def.active + def.recovery;
      if (this.moveFrame >= total) this.setState(STATE.IDLE);
      this.applyPhysics(dt);
      return;
    }
    // Free to act.
    if (intent.block && this.onGround) {
      this.setState(STATE.BLOCK);
      this.vx = 0;
    } else if (intent.jump && this.onGround) {
      this.vy = -JUMP_SPEED;
      this.onGround = false;
      this.setState(STATE.JUMP);
    } else if (intent.jab) {
      this.startMove('jab');
    } else if (intent.kick) {
      this.startMove('kick');
    } else if (intent.special) {
      this.startMove('special');
    } else if (intent.move !== 0) {
      this.vx = intent.move * WALK_SPEED * this.def.speed;
      this.setState(this.onGround ? STATE.WALK : STATE.JUMP);
      this.walkPhase += dt * 10;
    } else {
      this.vx = 0;
      this.setState(this.onGround ? STATE.IDLE : STATE.JUMP);
    }
    this.applyPhysics(dt);
  }

  applyPhysics(dt) {
    this.vy += GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= ARENA.groundY) {
      this.y = ARENA.groundY;
      this.vy = 0;
      this.onGround = true;
      if (this.state === STATE.JUMP) this.setState(STATE.IDLE);
    } else {
      this.onGround = false;
    }
    this.clamp();
  }

  clamp() {
    this.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, this.x));
  }

  /** Is the active attack in its hitting frames right now? */
  get attackActive() {
    if (this.state !== STATE.ATTACK || !this.move) return false;
    const def = MOVES[this.move];
    return this.moveFrame >= def.startup && this.moveFrame < def.startup + def.active;
  }
}

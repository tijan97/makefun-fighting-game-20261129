// Ember Clash — the match. One file, one job: rounds, timer, hit resolution,
// projectiles, particles and the CPU stand-in for player two.
import { ARENA, MOVES, ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import { Fighter, STATE } from './fighter.js';
import { FIGHTERS } from './config.js';
import { sfx } from './audio.js';

export const PHASE = {
  TITLE: 'title', INTRO: 'intro', FIGHT: 'fight',
  ROUND_END: 'round_end', MATCH_END: 'match_end',
};

/** Deterministic RNG so screenshot scenes stage the same way every run. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Match {
  constructor() {
    this.rng = mulberry32(20261129);
    this.fighters = [
      new Fighter(FIGHTERS[0], 0, 420),
      new Fighter(FIGHTERS[1], 1, 860),
    ];
    this.phase = PHASE.TITLE;
    this.phaseTime = 0;
    this.round = 1;
    this.wins = [0, 0];
    this.timer = ROUND_TIME;
    this.projectiles = [];
    this.particles = [];
    this.sparks = [];
    this.hitstop = 0;
    this.shake = 0;
    this.roundWinner = -1;
    this.matchWinner = -1;
    this.cpuP2 = false;
    this.banner = '';
    this.subBanner = '';
    this.events = [];
  }

  resetMatch() {
    this.round = 1;
    this.wins = [0, 0];
    this.matchWinner = -1;
    this.startRound();
  }

  startRound() {
    this.fighters[0].reset(420);
    this.fighters[1].reset(860);
    this.projectiles = [];
    this.particles = [];
    this.sparks = [];
    this.timer = ROUND_TIME;
    this.roundWinner = -1;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.banner = `ROUND ${this.round}`;
    this.subBanner = 'First to 2 rounds takes the match';
  }

  endRound(winner) {
    this.roundWinner = winner;
    this.wins[winner] += 1;
    const loser = this.fighters[1 - winner];
    const champ = this.fighters[winner];
    if (loser.alive) loser.setState(STATE.HIT);
    champ.setState(STATE.WIN);
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    if (this.wins[winner] >= ROUNDS_TO_WIN) {
      this.matchWinner = winner;
      this.phase = PHASE.MATCH_END;
      this.banner = `${champ.def.name} WINS THE MATCH!`;
      this.subBanner = `${champ.def.name} ${champ.def.title} takes it ${this.wins[0]} – ${this.wins[1]} · Press R or click REMATCH`;
      sfx.ko();
    } else {
      this.banner = `${champ.def.name} WINS ROUND ${this.round}`;
      this.subBanner = `Round ${this.round + 1} starts soon · ${this.wins[0]} – ${this.wins[1]}`;
      sfx.bell();
    }
    this.events.push({ type: 'round_end', winner, round: this.round });
  }

  nextRound() {
    this.round += 1;
    this.startRound();
  }

  spawnProjectile(owner) {
    const foe = this.fighters[1 - owner.index];
    this.projectiles.push({
      owner: owner.index, x: owner.x + owner.facing * 50, y: owner.chestY,
      vx: owner.facing * 520, r: 14, alive: true,
      color: owner.def.accent,
    });
    sfx.special();
    void foe;
  }

  addSparks(x, y, color, n) {
    for (let i = 0; i < n; i += 1) {
      const a = this.rng() * Math.PI * 2;
      const sp = 120 + this.rng() * 260;
      this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.35, max: 0.35, color, size: 3 + this.rng() * 4 });
    }
  }

  /** Resolve one attack's active frames against the foe. */
  resolveAttack(att, foe) {
    if (!att.attackActive || att.moveHit) return;
    const def = MOVES[att.move];
    if (def.projectile) {
      // The bolt leaves on the first active frame.
      if (att.moveFrame === def.startup) this.spawnProjectile(att);
      att.moveHit = true;
      return;
    }
    const reach = att.x + att.facing * def.range;
    const foeNear = att.facing === 1
      ? foe.x + 30 > att.x && foe.x - 30 < reach
      : foe.x - 30 < att.x && foe.x + 30 > reach;
    const heightOk = Math.abs(foe.chestY - att.chestY) < 110;
    if (!foeNear || !heightOk) return;
    att.moveHit = true;
    const result = foe.takeHit(def.damage, def.knockback, att.x);
    att.gainMeter(def.meter);
    const hx = foe.x - foe.facing * 20;
    if (result === 'block') {
      sfx.block();
      this.addSparks(hx, foe.chestY, '#9fb7c9', 8);
    } else {
      sfx.hit();
      this.hitstop = 4;
      this.shake = 7;
      this.addSparks(hx, foe.chestY, att.def.accent, 16);
    }
    if (result === 'ko') this.endRound(att.index);
  }

  /** One fixed step of the fight. `intents` is [p1, p2] from input.js. */
  step(dt, intents) {
    this.phaseTime += dt;
    if (this.phase === PHASE.TITLE) return;
    if (this.phase === PHASE.INTRO) {
      if (this.phaseTime > 1.4) { this.phase = PHASE.FIGHT; this.phaseTime = 0; this.banner = ''; sfx.bell(); }
      return;
    }
    if (this.phase === PHASE.ROUND_END) {
      this.updateParticles(dt);
      if (this.phaseTime > 2.6) this.nextRound();
      return;
    }
    if (this.phase === PHASE.MATCH_END) {
      this.updateParticles(dt);
      return;
    }
    // FIGHT
    if (this.hitstop > 0) { this.hitstop -= 1; return; }
    this.timer -= dt;
    const [a, b] = this.fighters;
    if (this.cpuP2) intents[1] = this.cpuIntent(b, a);
    a.update(dt, intents[0], b);
    b.update(dt, intents[1], a);
    // Keep bodies from passing through each other.
    const gap = 64;
    if (Math.abs(a.x - b.x) < gap && Math.abs(a.y - b.y) < 120) {
      const mid = (a.x + b.x) / 2;
      if (a.x < b.x) { a.x = mid - gap / 2; b.x = mid + gap / 2; }
      else { a.x = mid + gap / 2; b.x = mid - gap / 2; }
      a.clamp(); b.clamp();
    }
    this.resolveAttack(a, b);
    this.resolveAttack(b, a);
    // Projectiles fly and hit.
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.x += p.vx * dt;
      const foe = this.fighters[1 - p.owner];
      if (Math.abs(p.x - foe.x) < 46 && Math.abs(p.y - foe.chestY) < 100) {
        p.alive = false;
        const result = foe.takeHit(MOVES.special.damage, MOVES.special.knockback, p.x - Math.sign(p.vx) * 10);
        if (result === 'block') { sfx.block(); this.addSparks(p.x, p.y, '#9fb7c9', 8); }
        else { sfx.hit(); this.hitstop = 4; this.shake = 7; this.addSparks(p.x, p.y, '#ffd23f', 16); }
        if (result === 'ko') this.endRound(p.owner);
      }
      if (p.x < 20 || p.x > ARENA.width - 20) p.alive = false;
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
    this.updateParticles(dt);
    // Timer decides a round nobody finished.
    if (this.timer <= 0) {
      this.timer = 0;
      const winner = a.hp === b.hp ? (a.meter >= b.meter ? 0 : 1) : (a.hp > b.hp ? 0 : 1);
      this.endRound(winner);
    }
    void STEP;
  }

  updateParticles(dt) {
    for (const s of this.sparks) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 500 * dt; s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 40);
  }

  /** Simple CPU for player two: walks in, blocks sometimes, swings in range. */
  cpuIntent(me, foe) {
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 1 : -1;
    const r = this.rng();
    const out = { move: 0, jump: false, block: false, jab: false, kick: false, special: false };
    if (me.state === STATE.ATTACK || me.state === STATE.HIT) return out;
    if (foe.state === STATE.ATTACK && foe.attackActive && dist < 160 && r < 0.45) { out.block = true; return out; }
    if (dist > 120) { out.move = toward; if (r < 0.02) out.jump = true; return out; }
    if (dist <= 118 && r < 0.12) { out.kick = true; return out; }
    if (dist <= 78 && r < 0.2) { out.jab = true; return out; }
    if (me.meter >= 25 && dist > 200 && r < 0.08) { out.special = true; return out; }
    if (r < 0.05) out.move = -toward;
    return out;
  }
}

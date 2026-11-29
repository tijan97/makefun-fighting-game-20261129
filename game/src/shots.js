// Ember Clash — screenshot scenes. Each scene plays the REAL match forward
// from a fresh start for a fixed number of steps, steered by scripted inputs,
// so the frame is what a short real game looks like and the same scene always
// gives the same frame. The shipped game is the playable one; ?shot= only
// picks the staged frame for the maker's screenshots.
import { PHASE } from './engine.js';
import { STEP } from './config.js';

function idle() { return { move: 0, jump: false, block: false, jab: false, kick: false, special: false }; }

/**
 * Drive `match` into the named scene and return nothing; render() then draws it.
 * start: title screen, both fighters idle. fight: mid-fight, a kick landing
 * and a bolt in the air. ko: the round's end, P2 down, winner banner up.
 */
export function stageShot(name, match) {
  if (name === 'ko') {
    match.resetMatch();
    match.phase = PHASE.FIGHT;
    match.phaseTime = 0;
    match.banner = '';
    const total = 60 * 14;
    for (let i = 0; i < total; i += 1) {
      const p1 = idle();
      const p2 = idle();
      const a = match.fighters[0];
      const b = match.fighters[1];
      const dist = Math.abs(b.x - a.x);
      if (match.phase !== PHASE.FIGHT) break;
      if (dist > 110) p1.move = 1;
      else if (i % 48 < 6) p1.kick = true;
      else if (i % 48 === 20 && a.meter >= 25) p1.special = true;
      else if (i % 48 === 30) p1.jab = true;
      if (i % 90 === 45) p2.block = true;
      match.step(STEP, [p1, p2]);
    }
    // If the scripted bout did not finish the round, finish it honestly:
    // keep landing kicks until the round ends.
    let guard = 0;
    while (match.phase === PHASE.FIGHT && guard < 60 * 20) {
      const p1 = idle();
      const p2 = idle();
      const a = match.fighters[0];
      const b = match.fighters[1];
      if (Math.abs(b.x - a.x) > 110) p1.move = 1;
      else p1.kick = true;
      match.step(STEP, [p1, p2]);
      guard += 1;
    }
    return;
  }
  if (name === 'fight') {
    match.resetMatch();
    match.phase = PHASE.FIGHT;
    match.phaseTime = 0;
    match.banner = '';
    // Walk together, trade jabs, then freeze exactly while Kira's kick is in
    // its active frames (startup 8, active 5): the extended leg and the
    // dashed range arc are both visible.
    const total = 60 * 2 + 10;
    for (let i = 0; i < total; i += 1) {
      const p1 = idle();
      const p2 = idle();
      const a = match.fighters[0];
      const b = match.fighters[1];
      const dist = Math.abs(b.x - a.x);
      if (dist > 118) { p1.move = 1; p2.move = -1; }
      else if (i === 60) { p1.jab = true; p2.jab = true; }
      else if (i === 60 * 2) { p1.kick = true; p2.block = true; }
      else if (i % 40 === 20) { p1.jab = true; }
      match.step(STEP, [p1, p2]);
    }
    return;
  }
  if (name === 'bolt') {
    match.resetMatch();
    match.phase = PHASE.FIGHT;
    match.phaseTime = 0;
    match.banner = '';
    // Earn the meter honestly (jabs + kick), throw the Ember Bolt, and freeze
    // two frames after it leaves Kira's hands, glowing mid-flight.
    const total = 60 * 3 + 35;
    for (let i = 0; i < total; i += 1) {
      const p1 = idle();
      const p2 = idle();
      const a = match.fighters[0];
      const b = match.fighters[1];
      const dist = Math.abs(b.x - a.x);
      if (dist > 100 && i < 150) { p1.move = 1; p2.move = -1; }
      else if (i === 60) { p1.jab = true; }
      else if (i === 90) { p1.jab = true; }
      else if (i === 120) { p1.jab = true; }
      else if (i === 150) { p1.kick = true; }
      else if (i >= 170 && i < 200) { p2.move = 1; }
      else if (i === 60 * 3 + 20) { p1.special = true; p2.move = 1; }
      match.step(STEP, [p1, p2]);
    }
    return;
  }
  // start (and anything else): title screen over the idle arena.
  match.phase = PHASE.TITLE;
  match.banner = '';
}

// main.js — boot + the one loop. Interactive play: pick a tool, click to
// place parts (snapped to a 20 px grid, welded to neighbours), fire the
// catapult, watch the tower fall, repair it stronger. ?shot=build|test|
// collapse|result&seed=N stages a deterministic screenshot scene instead
// of running the loop, paints it twice and sets window.__shotReady.
import { CHALLENGES, GROUND_Y, STEP, TOOL_DEFS, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createPhysics } from './physics.js';
import { createParticles } from './particles.js';
import { buildDemoTower, buildRepairedTower, buildStarterTower } from './levels.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

if (shot) {
  const view = stageShot(shot, seed);
  let painted = 0;
  (function paint() {
    drawScene(ctx, view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
} else {
  runGame();
}

function runGame() {
  const random = createRandom((Math.random() * 1e9) | 0);
  const clouds = Array.from({ length: 6 }, () => ({ x: random() * 1300, y: 90 + random() * 180, v: 2 + random() * 4 }));
  let phys = createPhysics(random);
  let particles = createParticles(random);
  buildStarterTower(phys);

  const state = {
    tool: 'wood', angle: 0, phase: 'build', paused: false, speed: 1,
    challenge: CHALLENGES[0], challengeIdx: 0, score: 0, shotsLeft: 3,
    armAngle: -0.5, armTarget: -0.5, time: 0, mouse: { x: 640, y: 400 },
    ghost: null, result: null, demoTimer: -1, demoStep: 0,
  };

  function refreshGhost() {
    if (state.phase !== 'build') { state.ghost = null; return; }
    const def = TOOL_DEFS.find((t) => t.id === state.tool);
    if (!def || def.id === 'erase') { state.ghost = null; return; }
    const gx = Math.round(state.mouse.x / 20) * 20;
    const gy = Math.round(state.mouse.y / 20) * 20;
    state.ghost = { kind: def.id, label: `${def.label} ${def.sub}`, x: gx, y: gy, angle: state.angle, w: def.w, h: def.h };
  }

  function placeAt(x, y) {
    const def = TOOL_DEFS.find((t) => t.id === state.tool);
    if (!def || def.id === 'erase') return;
    if (y > GROUND_Y - 10 || y < 90 || x < 560 || x > 1060) return; // build zone: above the platform
    const gx = Math.round(x / 20) * 20, gy = Math.round(y / 20) * 20;
    const part = phys.addPart(def.id, gx, gy, state.angle, def.w, def.h);
    // Weld to anything it touches, so the tower reads as built, not dumped.
    for (const other of phys.parts) {
      if (other === part || other.broken) continue;
      const dx = Math.abs(part.body.position.x - other.body.position.x);
      const dy = Math.abs(part.body.position.y - other.body.position.y);
      if (dx < (part.w + other.w) / 2 + 6 && dy < (part.h + other.h) / 2 + 6) phys.joinParts(part, other);
    }
    particles.burst(gx, gy, 5, ['#ffd98a', '#c98f4e'], 2);
  }

  function eraseAt(x, y) {
    let best = null, bestD = 60;
    for (const p of phys.parts) {
      if (p.broken) continue;
      const d = Math.hypot(p.body.position.x - x, p.body.position.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best) { phys.removePart(best); particles.burst(x, y, 8, ['#ff5a4e', '#ffd98a'], 3); }
  }

  function fire() {
    if (state.shotsLeft <= 0 || state.phase === 'result') return;
    state.phase = 'siege';
    state.shotsLeft -= 1;
    state.armTarget = 0.9;
    phys.fireBall(1);
    setTimeout(() => { state.armTarget = -0.5; }, 450);
  }

  function finishSiege() {
    const dmg = phys.damageShare();
    const score = Math.round(dmg * 1000) + (state.shotsLeft * 150);
    state.score = Math.max(state.score, score);
    const stars = dmg >= 0.8 ? '★★★' : dmg >= 0.65 ? '★★☆' : dmg >= 0.4 ? '★☆☆' : '☆☆☆';
    const won = state.challenge.kind === 'damage' ? dmg * 100 >= state.challenge.target
      : state.challenge.kind === 'height' ? phys.towerHeight() >= state.challenge.target : dmg > 0.5;
    state.result = {
      title: won ? 'CHALLENGE COMPLETE!' : 'SIEGE OVER',
      stars, score: state.score, damagePct: Math.round(dmg * 100),
      line: won ? `${state.challenge.name} — cleared!` : `Damage ${Math.round(dmg * 100)}% — repair and try again.`,
    };
    state.phase = 'result';
  }

  function repair() {
    phys = createPhysics(random);
    particles = createParticles(random);
    buildRepairedTower(phys);
    state.phase = 'build'; state.result = null;
    state.shotsLeft = state.challenge.shots; state.score = 0; state.armAngle = -0.5; state.armTarget = -0.5;
  }

  function reset() {
    phys = createPhysics(random);
    particles = createParticles(random);
    buildStarterTower(phys);
    state.phase = 'build'; state.result = null;
    state.shotsLeft = state.challenge.shots; state.score = 0;
  }

  function demo() {
    reset();
    phys = createPhysics(random);
    particles = createParticles(random);
    buildDemoTower(phys);
    state.phase = 'build'; state.result = null; state.shotsLeft = 3; state.score = 0;
    state.demoTimer = 0; state.demoStep = 0;
  }

  function onPointer(kind, p) {
    if (kind === 'move') { state.mouse = p; refreshGhost(); return; }
    if (kind === 'up') return;
    if (kind === 'key') {
      const def = TOOL_DEFS.find((t) => t.key === p.key);
      if (def) { state.tool = def.id; refreshGhost(); return; }
      if (p.key === ' ') { fire(); return; }
      if (p.key === 'd') { demo(); return; }
      if (p.key === 'r') { repair(); return; }
      if (p.key === 'p') { state.paused = !state.paused; return; }
      if (p.key === 'v') { state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1; return; }
      if (p.key === 'c') {
        state.challengeIdx = (state.challengeIdx + 1) % CHALLENGES.length;
        state.challenge = CHALLENGES[state.challengeIdx];
        state.shotsLeft = state.challenge.shots;
        return;
      }
      return;
    }
    if (kind === 'tool') { state.tool = p.id; refreshGhost(); return; }
    if (kind === 'action') {
      if (p.id === 'demo') demo();
      else if (p.id === 'fire') fire();
      else if (p.id === 'repair') repair();
      else if (p.id === 'reset') reset();
      else if (p.id === 'pause') state.paused = !state.paused;
      else if (p.id === 'speed') state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1;
      return;
    }
    if (kind === 'field') {
      if (state.phase === 'result') { repair(); return; }
      if (state.tool === 'erase') { eraseAt(p.x, p.y); return; }
      state.phase = 'build';
      placeAt(p.x, p.y);
    }
  }
  createInput(canvas, onPointer);

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min((now - last) / 1000, 0.25);
    last = now;
    if (!state.paused) {
      while (acc >= STEP) {
        acc -= STEP;
        state.time += STEP;
        state.armAngle += (state.armTarget - state.armAngle) * 0.08;
        for (let s = 0; s < state.speed; s += 1) { phys.step(particles); particles.step(); }
        if (state.demoTimer >= 0) {
          state.demoTimer += STEP;
          if (state.demoTimer > 1.2 && state.demoStep === 0) { fire(); state.demoStep = 1; state.demoTimer = 1.2; }
          else if (state.demoTimer > 4 && state.demoStep === 1) { fire(); state.demoStep = 2; }
          else if (state.demoTimer > 7 && state.demoStep === 2) { finishSiege(); state.demoTimer = -1; }
        }
        // Auto-result once the dust settles after the last shot.
        if (state.phase === 'siege' && state.shotsLeft === 0) {
          const moving = phys.parts.some((pt) => !pt.broken && Math.hypot(pt.body.velocity.x, pt.body.velocity.y) > 0.6);
          const ballFlying = phys.balls.some((b) => b.alive);
          if (!moving && !ballFlying && phys.events.shake < 0.5) finishSiege();
        }
      }
    } else acc = 0;
    const snap = phys.snapshot();
    drawScene(ctx, {
      clouds, time: state.time, shake: phys.events.shake,
      parts: snap.parts, joints: snap.joints, balls: snap.balls, flashes: phys.events.flashes,
      particles, tool: state.tool, speed: state.speed, paused: state.paused,
      challenge: state.challenge, score: state.score, shotsLeft: state.shotsLeft,
      damage: phys.damageShare(), height: phys.towerHeight(),
      phase: state.phase, armAngle: state.armAngle,
      showTrajectory: state.phase === 'build' || state.shotsLeft > 0,
      ghost: state.ghost, result: state.result,
    });
  }
  refreshGhost();
  requestAnimationFrame(frame);
}

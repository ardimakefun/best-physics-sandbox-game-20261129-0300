// shots.js — the four deterministic screenshot scenes. Each one rebuilds the
// world from the same seed, plays the real physics forward a fixed number of
// 1/60 s steps, and returns the view model the renderer draws: every frame is
// a real render of the game's own code, and the same seed always gives the
// same frame. ?shot=build|test|collapse|result&seed=N
import { createRandom } from './random.js';
import { createPhysics } from './physics.js';
import { createParticles } from './particles.js';
import { buildDemoTower, buildRepairedTower } from './levels.js';
import { CHALLENGES, TOOL_DEFS } from './config.js';

function baseView(game, extra = {}) {
  const snap = game.phys.snapshot();
  return {
    clouds: game.clouds, time: game.time, shake: game.phys.events.shake,
    parts: snap.parts, joints: snap.joints, balls: snap.balls, flashes: game.phys.events.flashes,
    particles: game.particles, tool: game.tool, speed: 1, paused: false,
    challenge: CHALLENGES[0], score: game.score, shotsLeft: game.shotsLeft,
    damage: game.phys.damageShare(), height: game.phys.towerHeight(),
    phase: 'build', armAngle: -0.5, showTrajectory: false, ghost: null, result: null,
    ...extra,
  };
}

function settle(game, steps) {
  for (let i = 0; i < steps; i += 1) { game.phys.step(game.particles); game.particles.step(); game.time += 1 / 60; }
}

/** Build a fresh game object (world + tower) for the given seed. */
export function createStagedGame(seed) {
  const random = createRandom(seed);
  const clouds = Array.from({ length: 6 }, () => ({ x: random() * 1300, y: 90 + random() * 180, v: 2 + random() * 4 }));
  const phys = createPhysics(random);
  const particles = createParticles(random);
  buildDemoTower(phys);
  return { random, clouds, phys, particles, time: 0, tool: 'wood', score: 0, shotsLeft: 3 };
}

/** Stage one named scene and return its view model. */
export function stageShot(name, seed) {
  const game = createStagedGame(seed);
  const wood = TOOL_DEFS[0];
  if (name === 'test') {
    settle(game, 90);
    game.phys.fireBall(1);
    settle(game, 30); // ball clearly mid-flight (checker probe: it only reaches the tower ~step 52), trail behind it, tower still standing
    game.score = 0;
    return baseView(game, { phase: 'siege', armAngle: 0.9, showTrajectory: true, shotsLeft: 2 });
  }
  if (name === 'collapse') {
    settle(game, 90);
    game.phys.fireBall(1); settle(game, 150);
    // The tower-foot bomb goes off as the second ball lands: the collapse has a cause.
    if (game.phys.bombs[0]) game.phys.explode(game.phys.bombs[0], game.particles);
    game.phys.fireBall(1); settle(game, 55); // earlier still: blocks airborne + dust, none yet flown off the right edge
    game.score = Math.round(game.phys.damageShare() * 1000);
    return baseView(game, { phase: 'siege', armAngle: 0.9, shotsLeft: 1 });
  }
  if (name === 'result') {
    settle(game, 90);
    game.phys.fireBall(1); settle(game, 150);
    if (game.phys.bombs[0]) game.phys.explode(game.phys.bombs[0], game.particles);
    game.phys.fireBall(1); settle(game, 150);
    game.phys.fireBall(1); settle(game, 170);
    const dmg = game.phys.damageShare();
    const score = Math.round(dmg * 1000) + 250;
    const stars = dmg >= 0.8 ? '★★★' : dmg >= 0.65 ? '★★☆' : dmg >= 0.4 ? '★☆☆' : '☆☆☆';
    const won = dmg >= 0.8;
    return baseView(game, {
      phase: 'result', armAngle: 0.9, shotsLeft: 0, score,
      result: {
        title: won ? 'TOWER TOPPLED!' : 'TOWER DOWN!',
        stars, score, damagePct: Math.round(dmg * 100),
        line: won ? 'Challenge complete — 80% toppled with 3 shots.' : 'Good siege! Repair the tower and try for 3 stars.',
      },
    });
  }
  // build (default): settled tower + ghost preview of the next wood beam.
  settle(game, 90);
  return baseView(game, {
    phase: 'build', armAngle: -0.5, showTrajectory: true, shotsLeft: 3,
    ghost: { kind: 'wood', label: 'Wood beam', x: 820, y: 170, angle: 0, w: wood.w, h: wood.h },
  });
}

export { buildRepairedTower };

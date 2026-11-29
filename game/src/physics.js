// physics.js — the Matter.js world: ground, tower parts, joints, breakage,
// bombs, balloons and the catapult. One fixed 1/60 s step at a time; nothing
// here reads the clock, so a fixed number of steps from a seed is deterministic.
import { GROUND_Y, PART_RULES, STEP, TOWER_X, CATAPULT_X, CATAPULT_Y } from './config.js';

const M = window.Matter;
const { Engine, Bodies, Body, Composite, Constraint, Events, Vector } = M;

/** A part record: its Matter body plus game rules (material, home position, hp). */
export function createPhysics(random) {
  const engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1;
  engine.positionIterations = 10;
  engine.velocityIterations = 8;
  engine.constraintIterations = 4;
  const world = engine.world;
  const parts = [];       // { body, kind, home:{x,y}, hp, broken, born }
  const joints = [];      // VISUAL bolts: { a, b, offA, offB, rest, hot } — drawn, not simulated
  const tethers = [];     // real Matter constraints, balloon ties only
  const balls = [];       // fired cannonballs { body, trail: [{x,y}], alive }
  const bombs = [];       // armed bombs { part, fuse }
  const events = { shake: 0, flashes: [] }; // flashes: floating damage numbers
  let stepCount = 0;
  let exploded = 0;

  const ground = Bodies.rectangle(640, GROUND_Y + 66, 1400, 132, { isStatic: true, friction: 0.9, label: 'ground' });
  const platform = Bodies.rectangle(TOWER_X, GROUND_Y - 8, 340, 16, { isStatic: true, friction: 0.8, label: 'platform' });
  const catBase = Bodies.rectangle(CATAPULT_X, GROUND_Y - 22, 110, 44, { isStatic: true, friction: 0.8, label: 'catapult' });
  Composite.add(world, [ground, platform, catBase]);

  function bodyFor(kind, x, y, angle, w, h) {
    const r = PART_RULES[kind];
    const opts = { density: r.density, friction: r.friction, restitution: r.restitution, angle, label: kind, sleepThreshold: 60 };
    if (kind === 'wheel' || kind === 'bomb' || kind === 'balloon') {
      const rad = kind === 'balloon' ? 26 : w / 2;
      const b = Bodies.circle(x, y, rad, opts);
      if (kind === 'balloon') b.plugin = { balloon: true };
      return b;
    }
    if (kind === 'spring') return Bodies.rectangle(x, y, w, h, { ...opts, chamfer: { radius: 6 } });
    return Bodies.rectangle(x, y, w, h, opts);
  }

  /** Add one buildable part. Returns the part record (or null if off-field). */
  function addPart(kind, x, y, angle = 0, w = 0, h = 0) {
    const def = { wood: [96, 20], stone: [84, 28], glass: [72, 20], spring: [64, 26], balloon: [56, 64], wheel: [54, 54], bomb: [46, 46] }[kind];
    const ww = w || def[0], hh = h || def[1];
    const body = bodyFor(kind, x, y, angle, ww, hh);
    Composite.add(world, body);
    const part = { body, kind, home: { x, y }, hp: PART_RULES[kind].hp, broken: false, born: stepCount, w: ww, h: hh };
    parts.push(part);
    if (kind === 'bomb') bombs.push({ part, fuse: -1 });
    return part;
  }

  /** Remove a part (and its joints) from the world. */
  function removePart(part) {
    if (part.broken) return;
    part.broken = true;
    for (let i = joints.length - 1; i >= 0; i -= 1) {
      if (joints[i].a === part || joints[i].b === part) joints.splice(i, 1);
    }
    for (let i = tethers.length - 1; i >= 0; i -= 1) {
      if (tethers[i].a === part || tethers[i].b === part) { Composite.remove(world, tethers[i].c); tethers.splice(i, 1); }
    }
    Composite.remove(world, part.body);
    const bi = bombs.findIndex((b) => b.part === part);
    if (bi >= 0) bombs.splice(bi, 1);
  }

  /** Bolt two parts together where they touch: a visible joint that can strain and snap.
   *  The bolt is VISUAL — the tower stands on friction and exact stacking, the
   *  way a Jenga tower does. A real Matter constraint is added only to tie a
   *  balloon down; spring-linked stacks tip over on their own in Matter. */
  function joinParts(a, b) {
    if (!a || !b || a === b || a.broken || b.broken) return null;
    const mid = { x: (a.body.position.x + b.body.position.x) / 2, y: (a.body.position.y + b.body.position.y) / 2 };
    const j = {
      a, b,
      offA: Vector.sub(mid, a.body.position), offB: Vector.sub(mid, b.body.position),
      rest: Vector.magnitude(Vector.sub(a.body.position, b.body.position)), strain: 0, hot: 0,
    };
    joints.push(j);
    if (a.kind === 'balloon' || b.kind === 'balloon') {
      const c = Constraint.create({
        bodyA: a.body, bodyB: b.body, pointA: j.offA, pointB: j.offB,
        stiffness: 0.5, damping: 0.1, length: j.rest,
      });
      Composite.add(world, c);
      tethers.push({ c, a, b });
    }
    return j;
  }
  /** World position of a body-local anchor offset. */
  function anchorOf(body, off) {
    const cos = Math.cos(body.angle), sin = Math.sin(body.angle);
    return { x: body.position.x + off.x * cos - off.y * sin, y: body.position.y + off.x * sin + off.y * cos };
  }

  /** Weld every pair of parts whose bodies overlap or nearly touch. */
  function weldTower() {
    for (let i = 0; i < parts.length; i += 1) {
      for (let j = i + 1; j < parts.length; j += 1) {
        const a = parts[i], b = parts[j];
        if (a.broken || b.broken || a.kind === 'wheel' || b.kind === 'wheel' || a.kind === 'balloon' || b.kind === 'balloon') continue;
        const dx = Math.abs(a.body.position.x - b.body.position.x);
        const dy = Math.abs(a.body.position.y - b.body.position.y);
        if (dx < (a.w + b.w) / 2 + 6 && dy < (a.h + b.h) / 2 + 6) joinParts(a, b);
      }
    }
  }

  /** Fire one cannonball from the catapult toward the tower. */
  function fireBall(power = 1) {
    const ball = Bodies.circle(CATAPULT_X + 55, CATAPULT_Y - 120, 17, { density: 0.004, friction: 0.3, restitution: 0.25, label: 'ball' });
    Body.setVelocity(ball, { x: 15.5 * power, y: -11.5 * power });
    Composite.add(world, ball);
    const rec = { body: ball, trail: [], alive: true };
    balls.push(rec);
    return rec;
  }

  /** Detonate a bomb: radial impulse, shake, flash number, debris. */
  function explode(bombRec, particles) {
    const p = bombRec.part.position || bombRec.part.body.position;
    exploded += 1;
    events.shake = 14;
    events.flashes.push({ x: p.x, y: p.y - 30, text: 'BOOM!', life: 1, color: '#ff9a3c' });
    for (const part of parts) {
      if (part.broken) continue;
      const d = Vector.sub(part.body.position, p);
      const dist = Math.max(40, Vector.magnitude(d));
      if (dist < 260) {
        const f = (1 - dist / 260) * 0.055;
        Body.applyForce(part.body, part.body.position, { x: (d.x / dist) * f, y: (d.y / dist) * f - 0.02 });
        Body.set(part.body, { isSleeping: false });
      }
    }
    for (const b of balls) {
      if (!b.alive) continue;
      const d = Vector.sub(b.body.position, p);
      const dist = Math.max(40, Vector.magnitude(d));
      if (dist < 260) Body.applyForce(b.body, b.body.position, { x: (d.x / dist) * 0.03, y: (d.y / dist) * 0.03 - 0.015 });
    }
    if (particles) particles.burst(p.x, p.y, 26, ['#ff9a3c', '#ff5a4e', '#ffd98a', '#5a5348'], 7);
    removePart(bombRec.part);
  }

  // Hard hits break glass, dent wood/stone, arm bombs and strain joints.
  Events.on(engine, 'collisionStart', (ev) => {
    for (const pair of ev.pairs) {
      // Breakage is judged by impact SPEED (relative velocity) only: using
      // penetration depth as well breaks parts that merely spawn touching.
      const speed = Vector.magnitude(Vector.sub(pair.bodyA.velocity, pair.bodyB.velocity));
      for (const body of [pair.bodyA, pair.bodyB]) {
        const part = parts.find((q) => q.body === body);
        if (!part || part.broken) continue;
        if (speed > PART_RULES[part.kind].breakSpeed) {
          part.hp -= 1;
          if (part.hp <= 0) {
            events.flashes.push({ x: part.body.position.x, y: part.body.position.y - 24, text: part.kind === 'glass' ? 'SHATTER!' : `-${Math.round(speed)}`, life: 1, color: '#ffd98a' });
            removePart(part);
          }
        }
        if (part.kind === 'bomb') {
          const rec = bombs.find((b) => b.part === part);
          if (rec && rec.fuse < 0 && speed > 4) rec.fuse = 72; // 1.2 s
        }
      }
    }
  });

  /** One fixed step: balloons lift, fuses tick, joints strain, trails grow. */
  function step(particles) {
    stepCount += 1;
    for (const part of parts) {
      if (part.broken || part.kind !== 'balloon') continue;
      // Gentle lift, capped: a tethered balloon bobs, it never drags the tower skyward.
      if (part.body.position.y > part.home.y - 80) Body.applyForce(part.body, part.body.position, { x: 0, y: -0.0008 });
      if (part.body.position.y < 60) Body.setVelocity(part.body, { x: part.body.velocity.x, y: Math.max(part.body.velocity.y, 0) });
    }
    for (let i = bombs.length - 1; i >= 0; i -= 1) {
      const rec = bombs[i];
      if (rec.fuse >= 0) { rec.fuse -= 1; if (rec.fuse === 0) explode(rec, particles); }
    }
    // Visual bolts strain as their two parts drift apart, glow red, then snap.
    for (let i = joints.length - 1; i >= 0; i -= 1) {
      const j = joints[i];
      if (j.a.broken || j.b.broken) { joints.splice(i, 1); continue; }
      const pa = anchorOf(j.a.body, j.offA), pb = anchorOf(j.b.body, j.offB);
      const cur = Math.hypot(pb.x - pa.x, pb.y - pa.y);
      j.strain = Math.abs(cur - j.rest) / Math.max(20, j.rest);
      j.hot = Math.max(0, j.hot - 0.02);
      if (j.strain > 0.8) {
        j.hot = 1;
        joints.splice(i, 1);
        if (particles) particles.burst((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, 6, ['#ffd98a', '#c98f4e'], 3);
      } else if (j.strain > 0.22) j.hot = Math.max(j.hot, j.strain);
    }
    Engine.update(engine, STEP * 1000);
    for (const b of balls) {
      if (!b.alive) continue;
      b.trail.push({ x: b.body.position.x, y: b.body.position.y });
      if (b.trail.length > 26) b.trail.shift();
      if (b.body.position.y > 900 || b.body.position.x > 1300) { b.alive = false; Composite.remove(world, b.body); }
    }
    if (events.shake > 0) events.shake *= 0.88;
    for (const f of events.flashes) f.life -= 0.012;
    events.flashes = events.flashes.filter((f) => f.life > 0);
    // Dust where a part slides hard on the ground.
    if (particles) {
      for (const part of parts) {
        if (!part.broken && Math.abs(part.body.velocity.x) > 6 && part.body.position.y > GROUND_Y - 60 && random() < 0.25) {
          particles.burst(part.body.position.x, part.body.position.y + part.h / 2, 1, ['#c9a06a', '#b98d5f'], 1);
        }
      }
    }
  }

  /** Share of tower parts displaced from home or destroyed (0..1).
   *  Balloons and wheels do not count: a bobbing balloon or a wheel that
   *  rolled away is not tower damage — same exclusion as towerHeight(). */
  function damageShare() {
    const structural = parts.filter((p) => p.kind !== 'balloon' && p.kind !== 'wheel');
    if (structural.length === 0) return 0;
    let lost = 0;
    for (const p of structural) {
      if (p.broken) { lost += 1; continue; }
      const d = Math.hypot(p.body.position.x - p.home.x, p.body.position.y - p.home.y);
      if (d > 70) lost += 1; else if (d > 34) lost += 0.5;
    }
    return lost / structural.length;
  }

  /** Current tower height in px above the platform (structure only: balloons, bombs and wheels do not count). */
  function towerHeight() {
    let top = GROUND_Y;
    for (const p of parts) {
      if (p.broken || p.kind === 'balloon' || p.kind === 'bomb' || p.kind === 'wheel') continue;
      top = Math.min(top, p.body.position.y - p.h / 2);
    }
    return Math.max(0, GROUND_Y - top);
  }

  function snapshot() {
    return {
      parts: parts.filter((p) => !p.broken).map((p) => ({ kind: p.kind, x: p.body.position.x, y: p.body.position.y, angle: p.body.angle, w: p.w, h: p.h })),
      joints: joints.map((j) => {
        const pa = anchorOf(j.a.body, j.offA), pb = anchorOf(j.b.body, j.offB);
        return { ax: pa.x, ay: pa.y, bx: pb.x, by: pb.y, hot: j.hot };
      }),
      balls: balls.filter((b) => b.alive).map((b) => ({ x: b.body.position.x, y: b.body.position.y, trail: b.trail.slice() })),
      bombs: bombs.map((b) => ({ x: b.part.body.position.x, y: b.part.body.position.y, fuse: b.fuse })),
    };
  }

  return { engine, world, parts, joints, balls, bombs, events, addPart, removePart, joinParts, weldTower, fireBall, explode, step, damageShare, towerHeight, snapshot, get exploded() { return exploded; }, get stepCount() { return stepCount; } };
}

// levels.js — the blueprints: a tower that reads as DESIGNED (repeating bays,
// stone base, glass windows and a spring crown), plus its repaired
// v2. Parts are stacked so each one rests EXACTLY on the one below (no
// overlap): dy is the centre height above the platform top, computed from
// the heights of the parts underneath. Overlapping spawns explode.
import { GROUND_Y, TOWER_X } from './config.js';

const BASE = GROUND_Y - 16; // platform top; dy is measured up from here

/** Demo tower: 3 bays, stone feet, wood frame, glass windows, spring roof. */
export function buildDemoTower(phys) {
  const X = TOWER_X;
  const made = [];
  // NOTE: unlike the other blueprints, this put() returns the part record
  // (not Array.push's length) — the balloon tether below needs the refs.
  const put = (kind, dx, dy, angle = 0, w = 0, h = 0) => { const p = phys.addPart(kind, X + dx, BASE - dy, angle, w, h); made.push(p); return p; };
  // Stone feet (84x28): centre 14 above the platform.
  put('stone', -110, 14); put('stone', 0, 14); put('stone', 110, 14);
  // Bay 1: wood posts (20x96) on the feet, glass window between them.
  put('wood', -110, 76, 0, 20, 96); put('wood', 110, 76, 0, 20, 96);
  put('glass', 0, 38); put('wood', 0, 134, 0, 240, 20);
  // Bay 2: posts on beam 1, two glass windows, beam 2.
  put('wood', -110, 192, 0, 20, 96); put('wood', 110, 192, 0, 20, 96);
  put('glass', -52, 154); put('glass', 52, 154); put('wood', 0, 250, 0, 240, 20);
  // Bay 3 (narrower): posts on beam 2, glass, beam 3.
  put('wood', -70, 308, 0, 20, 96); put('wood', 70, 308, 0, 20, 96);
  put('glass', 0, 270); put('wood', 0, 366, 0, 180, 20);
  // Crown: spring on beam 3, top beam on the spring.
  put('spring', 0, 389); const crown = put('wood', 0, 411, 0, 120, 18);
  // A bomb waiting in the dirt at the tower's foot.
  put('bomb', 190, 7);
  // A wheel parked by the catapult, and a balloon tethered to the crown:
  // both tools now appear in the scene, not just as toolbar icons.
  // The tether is the existing balloon constraint (joinParts); the lift
  // itself is unchanged (capped, see physics.js step()).
  put('wheel', -500, 11);
  phys.weldTower();
  const balloon = put('balloon', 0, 460);
  phys.joinParts(balloon, crown);
  return made;
}

/** Repaired v2: same silhouette, stone core and doubled wood — visibly stronger. */
export function buildRepairedTower(phys) {
  const X = TOWER_X;
  const made = [];
  const put = (kind, dx, dy, angle = 0, w = 0, h = 0) => made.push(phys.addPart(kind, X + dx, BASE - dy, angle, w, h));
  put('stone', -110, 14); put('stone', 0, 14); put('stone', 110, 14);
  put('stone', -110, 76, 0, 28, 96); put('stone', 110, 76, 0, 28, 96);
  put('wood', 0, 38); put('wood', 0, 134, 0, 240, 20);
  put('wood', -110, 192, 0, 20, 96); put('wood', 110, 192, 0, 20, 96);
  put('glass', 0, 154); put('wood', 0, 250, 0, 240, 20);
  put('wood', -70, 308, 0, 20, 96); put('wood', 70, 308, 0, 20, 96);
  put('stone', 0, 270, 0, 60, 22); put('wood', 0, 366, 0, 180, 20);
  put('spring', 0, 389); put('wood', 0, 411, 0, 120, 18);
  phys.weldTower();
  return made;
}

/** A small starter tower for a fresh free-play session. */
export function buildStarterTower(phys) {
  const X = TOWER_X;
  const made = [];
  const put = (kind, dx, dy, angle = 0, w = 0, h = 0) => made.push(phys.addPart(kind, X + dx, BASE - dy, angle, w, h));
  put('stone', -70, 14); put('stone', 70, 14);
  put('wood', -70, 76, 0, 20, 96); put('wood', 70, 76, 0, 20, 96);
  put('glass', 0, 38); put('wood', 0, 134, 0, 240, 20);
  put('wood', 0, 154, 0, 150, 18);
  phys.weldTower();
  return made;
}

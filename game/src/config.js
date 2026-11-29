// RUNTUH & BANGUN — Menara vs Ketapel. Shared constants: field size, palette
// (one cohesive sunset palette), physics tuning and the challenge definitions.
// Every number here is chosen so the tower is stable at rest and only falls
// when a cannonball, a bomb or gravity earns it.
export const VIEW = { width: 1280, height: 800 };
export const STEP = 1 / 60;
export const GROUND_Y = 668;
export const TOWER_X = 820; // centre of the tower platform
export const CATAPULT_X = 190;
export const CATAPULT_Y = GROUND_Y;

// Sunset palette: warm sky, terracotta ground, honey wood, slate stone.
export const PALETTE = {
  skyTop: '#2e3a67', skyMid: '#c65d4e', skyLow: '#f2a65a',
  sun: '#ffd98a', cloud: 'rgba(255,236,205,0.85)',
  hillFar: '#7a5a72', hillNear: '#5d4356',
  ground: '#8a5a34', groundDark: '#6e4525', grass: '#7fae4c',
  platform: '#a9713f', platformEdge: '#7c4f27',
  wood: '#c98f4e', woodDark: '#8a5a26', woodLine: '#a06a30',
  stone: '#8d99a8', stoneDark: '#5f6b7d', stoneLine: '#6b7686',
  glass: 'rgba(178,226,240,0.75)', glassLine: '#eaf7ff',
  spring: '#e8b13c', balloon: '#e4572e', wheel: '#3d4451', wheelHub: '#d9c27a',
  bomb: '#23272e', fuse: '#f2a541',
  ball: '#2b2f36', ballHi: '#565d6b',
  panel: 'rgba(24,22,38,0.92)', panelEdge: '#f2a65a',
  ink: '#fff6e6', muted: '#d8c9ae', accent: '#ffb347', danger: '#ff5a4e', good: '#8fd14f',
};

export const TOOL_DEFS = [
  { id: 'wood',    key: '1', label: 'Wood',    sub: 'beam',   w: 96, h: 20 },
  { id: 'stone',   key: '2', label: 'Stone',   sub: 'block',  w: 84, h: 28 },
  { id: 'glass',   key: '3', label: 'Glass',   sub: 'fragile',w: 72, h: 20 },
  { id: 'spring',  key: '4', label: 'Spring',  sub: 'bouncy', w: 64, h: 26 },
  { id: 'balloon', key: '5', label: 'Balloon', sub: 'lifts',  w: 56, h: 64 },
  { id: 'wheel',   key: '6', label: 'Wheel',   sub: 'rolls',  w: 54, h: 54 },
  { id: 'bomb',    key: '7', label: 'Bomb',    sub: 'BOOM',   w: 46, h: 46 },
  { id: 'erase',   key: '8', label: 'Erase',   sub: 'remove', w: 0,  h: 0 },
];

// Challenges: a goal beyond free play, each with a readable HUD target.
export const CHALLENGES = [
  { id: 'topple', name: 'TOPPLE 80%', desc: 'Knock down 80% of the tower with 3 shots', target: 80, shots: 3, kind: 'damage' },
  { id: 'tall',   name: 'TALL & TOUGH', desc: 'Build a tower 420 px tall that survives 1 shot', target: 420, shots: 1, kind: 'height' },
  { id: 'free',   name: 'FREE PLAY', desc: 'Build anything, then smash it — no limit', target: 0, shots: 99, kind: 'free' },
];

export const PART_RULES = {
  wood:    { density: 0.0012, friction: 0.6, restitution: 0.05, breakSpeed: 26, hp: 3, note: 'Medium weight. Burns near bombs.' },
  stone:   { density: 0.0032, friction: 0.7, restitution: 0.02, breakSpeed: 34, hp: 6, note: 'Heavy and strong. Anchors a tower.' },
  glass:   { density: 0.0006, friction: 0.3, restitution: 0.1,  breakSpeed: 14, hp: 1, note: 'Fragile — shatters on a hard hit.' },
  spring:  { density: 0.0009, friction: 0.4, restitution: 1.15, breakSpeed: 30, hp: 3, note: 'Bounces balls and blocks back.' },
  balloon: { density: 0.0002, friction: 0.2, restitution: 0.3,  breakSpeed: 12, hp: 1, note: 'Lifts what it is tied to. Pops easily.' },
  wheel:   { density: 0.0015, friction: 0.08, restitution: 0.2, breakSpeed: 28, hp: 4, note: 'Rolls away. Low friction.' },
  bomb:    { density: 0.001,  friction: 0.5, restitution: 0.1,  breakSpeed: 14, hp: 1, note: 'Explodes 1.2 s after a hard hit.' },
};

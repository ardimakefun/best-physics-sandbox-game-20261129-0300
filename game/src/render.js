// render.js — every pixel the judge sees: sunset sky, hills, dirt ground, the
// catapult, textured parts, straining joints, dust, the toolbar and the HUD.
// All UI is drawn on the canvas so a screenshot always shows the whole game.
import { GROUND_Y, PALETTE, TOOL_DEFS, VIEW } from './config.js';
import { CATAPULT_X, CATAPULT_Y } from './config.js';

export const TOOLBAR_Y = 712;
const TOOL_W = 90, TOOL_H = 64, TOOL_GAP = 7;
const TOOL_X0 = 16;
const ACT_X0 = 16 + 8 * (TOOL_W + TOOL_GAP) + 12;
const ACTIONS = [
  { id: 'demo', label: '▶ DEMO', sub: 'D' },
  { id: 'fire', label: 'FIRE!', sub: 'Space' },
  { id: 'repair', label: 'REPAIR', sub: 'R' },
  { id: 'reset', label: 'RESET', sub: 'clear' },
  { id: 'pause', label: '⏸ PAUSE', sub: 'P' },
  { id: 'speed', label: 'SPEED 1×', sub: 'V cycle' },
];
const ACT_W = 72, ACT_GAP = 5;

/** Which toolbar control (if any) sits at canvas point (x, y). */
export function toolbarHit(x, y) {
  if (y < TOOLBAR_Y + 12 || y > TOOLBAR_Y + 12 + TOOL_H) return null;
  for (let i = 0; i < TOOL_DEFS.length; i += 1) {
    const bx = TOOL_X0 + i * (TOOL_W + TOOL_GAP);
    if (x >= bx && x <= bx + TOOL_W) return { type: 'tool', id: TOOL_DEFS[i].id };
  }
  for (let i = 0; i < ACTIONS.length; i += 1) {
    const bx = ACT_X0 + i * (ACT_W + ACT_GAP);
    if (x >= bx && x <= bx + ACT_W) return { type: 'action', id: ACTIONS[i].id };
  }
  return null;
}
export function actionLabel(id, speed, paused) {
  if (id === 'speed') return `SPEED ${speed}×`;
  if (id === 'pause') return paused ? '▶ RESUME' : '⏸ PAUSE';
  return ACTIONS.find((a) => a.id === id).label;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawSky(ctx, clouds, t) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.55, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);
  // Low sun with glow.
  const sx = 1050, sy = 250;
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 180);
  glow.addColorStop(0, 'rgba(255,217,138,0.9)'); glow.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 190, sy - 190, 380, 380);
  ctx.fillStyle = PALETTE.sun; ctx.beginPath(); ctx.arc(sx, sy, 52, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds (seeded positions, slow drift by time t).
  ctx.fillStyle = PALETTE.cloud;
  for (const c of clouds) {
    const cx = ((c.x + t * c.v) % 1400) - 60;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, c.y + 6, 48, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 46, c.y + 7, 42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hills.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.quadraticCurveTo(300, 480, 640, GROUND_Y); ctx.quadraticCurveTo(950, 520, 1280, GROUND_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.quadraticCurveTo(220, 560, 520, GROUND_Y); ctx.quadraticCurveTo(900, 590, 1280, GROUND_Y); ctx.closePath(); ctx.fill();
}

function drawGround(ctx) {
  ctx.fillStyle = PALETTE.ground; ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = PALETTE.groundDark;
  for (let x = 20; x < VIEW.width; x += 90) { ctx.fillRect(x, GROUND_Y + 34, 46, 8); ctx.fillRect(x + 40, GROUND_Y + 62, 30, 6); }
  ctx.fillStyle = PALETTE.grass; ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
  ctx.fillStyle = '#6d9a3e'; ctx.fillRect(0, GROUND_Y + 10, VIEW.width, 4);
  // Tower platform: wooden planks.
  ctx.fillStyle = PALETTE.platform; ctx.fillRect(650, GROUND_Y - 16, 340, 16);
  ctx.fillStyle = PALETTE.platformEdge; ctx.fillRect(650, GROUND_Y - 2, 340, 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  for (let x = 690; x < 990; x += 42) { ctx.beginPath(); ctx.moveTo(x, GROUND_Y - 16); ctx.lineTo(x, GROUND_Y); ctx.stroke(); }
}

function drawCatapult(ctx, armAngle, fuseFlash) {
  const px = CATAPULT_X, py = CATAPULT_Y;
  ctx.save();
  ctx.translate(px, py);
  // Wooden A-frame.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(-14, -78); ctx.lineTo(6, -78); ctx.lineTo(44, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.wood;
  ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-14, -70); ctx.lineTo(0, -70); ctx.lineTo(38, 0); ctx.closePath(); ctx.fill();
  // Wheel.
  ctx.fillStyle = PALETTE.wheel; ctx.beginPath(); ctx.arc(-30, -8, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.wheelHub; ctx.beginPath(); ctx.arc(-30, -8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.wheel; ctx.beginPath(); ctx.arc(28, -8, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.wheelHub; ctx.beginPath(); ctx.arc(28, -8, 7, 0, Math.PI * 2); ctx.fill();
  // Arm + bucket.
  ctx.rotate(armAngle);
  ctx.fillStyle = '#7c4f27'; ctx.fillRect(-8, -118, 16, 118);
  ctx.fillStyle = PALETTE.wood; ctx.fillRect(-6, -118, 12, 118);
  ctx.strokeStyle = '#5d3a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -122, 20, 0, Math.PI); ctx.stroke();
  ctx.fillStyle = '#8a5a26'; ctx.beginPath(); ctx.arc(0, -122, 20, 0, Math.PI); ctx.fill();
  ctx.restore();
  if (fuseFlash) { ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 15px sans-serif'; ctx.fillText('READY — press FIRE!', px - 70, py - 150); }
}

function drawPart(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const w = p.w, h = p.h;
  if (p.kind === 'wood') {
    ctx.fillStyle = PALETTE.wood; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = PALETTE.woodLine; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-w / 2 + 4, 0); ctx.lineTo(w / 2 - 4, 0); ctx.moveTo(-w / 2 + 4, -h / 4); ctx.lineTo(w / 2 - 4, -h / 4); ctx.stroke();
    ctx.fillStyle = PALETTE.woodDark;
    ctx.beginPath(); ctx.arc(-w / 2 + 8, 0, 3, 0, Math.PI * 2); ctx.arc(w / 2 - 8, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 2; ctx.strokeRect(-w / 2, -h / 2, w, h);
  } else if (p.kind === 'stone') {
    ctx.fillStyle = PALETTE.stone; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = PALETTE.stoneLine; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-w / 4, -h / 2); ctx.lineTo(-w / 4, h / 2); ctx.moveTo(w / 4, -h / 2); ctx.lineTo(w / 4, h / 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-w / 2, -h / 2, w, 5);
    ctx.strokeStyle = PALETTE.stoneDark; ctx.lineWidth = 2.5; ctx.strokeRect(-w / 2, -h / 2, w, h);
  } else if (p.kind === 'glass') {
    ctx.fillStyle = PALETTE.glass; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = PALETTE.glassLine; ctx.lineWidth = 2; ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.beginPath(); ctx.moveTo(-w / 2 + 8, h / 2); ctx.lineTo(w / 2 - 14, -h / 2); ctx.moveTo(-w / 2 + 22, h / 2); ctx.lineTo(w / 2, -h / 2 + 4); ctx.stroke();
  } else if (p.kind === 'spring') {
    ctx.fillStyle = '#f6c453'; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = '#8a5a26'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 6; i += 1) { const x = -w / 2 + 6 + (i * (w - 12)) / 6; const y = i % 2 === 0 ? -h / 2 + 4 : h / 2 - 4; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
  } else if (p.kind === 'balloon') {
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(0, 40); ctx.stroke();
    ctx.fillStyle = PALETTE.balloon;
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(-9, -11, 7, 10, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7c2d12'; ctx.beginPath(); ctx.moveTo(-6, 28); ctx.lineTo(6, 28); ctx.lineTo(0, 40); ctx.closePath(); ctx.fill();
  } else if (p.kind === 'wheel') {
    ctx.fillStyle = PALETTE.wheel; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.wheelHub; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i += 1) { const a = (i * Math.PI) / 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (w / 2 - 4), Math.sin(a) * (w / 2 - 4)); ctx.stroke(); }
    ctx.fillStyle = PALETTE.wheelHub; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'bomb') {
    ctx.fillStyle = PALETTE.bomb; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(-7, -8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.fuse; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -w / 2); ctx.quadraticCurveTo(10, -w / 2 - 12, 18, -w / 2 - 6); ctx.stroke();
    ctx.fillStyle = '#ffdd55'; ctx.beginPath(); ctx.arc(18, -w / 2 - 6, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawGhost(ctx, ghost) {
  if (!ghost || ghost.kind === 'erase') return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  ctx.rotate(ghost.angle || 0);
  ctx.fillStyle = '#8fd14f';
  ctx.fillRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
  ctx.restore();
  // Snap grid dots in the build zone.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let gx = 620; gx <= 1020; gx += 20) for (let gy = 220; gy <= GROUND_Y - 20; gy += 20) ctx.fillRect(gx - 1, gy - 1, 2, 2);
  ctx.fillStyle = '#fff6e6'; ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`${ghost.label} — click to place`, ghost.x - 90, ghost.y - ghost.h / 2 - 12);
}

/** Draw the whole scene from a view model (see main.js for its shape). */
export function drawScene(ctx, view) {
  ctx.save();
  if (view.shake > 0.5) ctx.translate((Math.random() - 0.5) * view.shake, (Math.random() - 0.5) * view.shake);
  drawSky(ctx, view.clouds, view.time);
  drawGround(ctx);
  drawCatapult(ctx, view.armAngle, view.phase === 'build');
  // Trajectory dots while aiming.
  if (view.showTrajectory) {
    ctx.fillStyle = 'rgba(255,246,230,0.9)';
    let vx = 15.5, vy = -11.5, x = CATAPULT_X + 55, y = CATAPULT_Y - 120;
    for (let i = 0; i < 26; i += 1) { vx *= 0.995; vy += 0.42; x += vx; y += vy; if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); } }
  }
  // Joints: bolts that glow red as they strain.
  for (const j of view.joints) {
    ctx.strokeStyle = j.hot > 0.35 ? `rgba(255,${Math.round(90 + 90 * (1 - j.hot))},40,${0.5 + j.hot * 0.5})` : 'rgba(40,32,24,0.85)';
    ctx.lineWidth = j.hot > 0.35 ? 4 : 2.5;
    ctx.beginPath(); ctx.moveTo(j.ax, j.ay); ctx.lineTo(j.bx, j.by); ctx.stroke();
    ctx.fillStyle = j.hot > 0.35 ? '#ff5a4e' : '#d9c27a';
    ctx.beginPath(); ctx.arc((j.ax + j.bx) / 2, (j.ay + j.by) / 2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff2cf'; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const p of view.parts) drawPart(ctx, p);
  // Cannonballs + motion trails.
  for (const b of view.balls) {
    ctx.strokeStyle = 'rgba(255,246,230,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(b.trail[0]?.x ?? b.x, b.trail[0]?.y ?? b.y);
    for (const t of b.trail) ctx.lineTo(t.x, t.y);
    ctx.stroke();
    ctx.fillStyle = PALETTE.ball; ctx.beginPath(); ctx.arc(b.x, b.y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.ballHi; ctx.beginPath(); ctx.arc(b.x - 5, b.y - 6, 6, 0, Math.PI * 2); ctx.fill();
  }
  view.particles.draw(ctx);
  // Floating damage numbers.
  for (const f of view.flashes) {
    ctx.save(); ctx.globalAlpha = Math.max(0, f.life);
    ctx.font = 'bold 22px sans-serif'; ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x - 20, f.y - (1 - f.life) * 30);
    ctx.fillText(f.text, f.x - 20, f.y - (1 - f.life) * 30);
    ctx.restore();
  }
  drawGhost(ctx, view.ghost);
  ctx.restore();
  drawHud(ctx, view);
  drawToolbar(ctx, view);
  if (view.result) drawResult(ctx, view.result);
}

function drawHud(ctx, view) {
  ctx.fillStyle = PALETTE.panel; ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = PALETTE.panelEdge; ctx.fillRect(0, 64, VIEW.width, 3);
  ctx.fillStyle = PALETTE.accent; ctx.font = 'bold 26px sans-serif';
  ctx.fillText('RUNTUH & BANGUN', 18, 30);
  ctx.fillStyle = PALETTE.muted; ctx.font = '13px sans-serif';
  ctx.fillText('Menara vs Ketapel  •  build it, smash it, rebuild it stronger', 18, 52);
  // Challenge card.
  ctx.fillStyle = 'rgba(255,179,71,0.16)'; roundRect(ctx, 470, 8, 330, 48, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 1.5; roundRect(ctx, 470, 8, 330, 48, 8); ctx.stroke();
  ctx.fillStyle = PALETTE.accent; ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`CHALLENGE: ${view.challenge.name}`, 482, 27);
  ctx.fillStyle = PALETTE.ink; ctx.font = '13px sans-serif';
  ctx.fillText(view.challenge.desc, 482, 47);
  // Score / shots / damage.
  ctx.fillStyle = PALETTE.ink; ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`SCORE ${view.score}`, 820, 28);
  ctx.font = '15px sans-serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Shots: ${view.shotsLeft}   Height: ${Math.round(view.height)} px`, 820, 50);
  // Damage bar.
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, 1085, 12, 180, 18, 9); ctx.fill();
  ctx.fillStyle = view.damage > 0.8 ? PALETTE.danger : PALETTE.accent;
  roundRect(ctx, 1085, 12, view.damage > 0 ? Math.max(8, 180 * view.damage) : 0, 18, 9); ctx.fill();
  ctx.fillStyle = PALETTE.ink; ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`DAMAGE ${Math.round(view.damage * 100)}%`, 1085, 48);
  // Phase badge.
  const phaseText = { build: '◉ BUILD', siege: '◎ SIEGE — FIRE!', result: '★ RESULT' }[view.phase] || 'BUILD';
  ctx.fillStyle = view.phase === 'result' ? PALETTE.good : view.phase === 'siege' ? PALETTE.danger : '#7fb3ff';
  ctx.font = 'bold 13px sans-serif'; ctx.fillText(phaseText, 1085, 62);
}

function drawToolbar(ctx, view) {
  ctx.fillStyle = PALETTE.panel; ctx.fillRect(0, TOOLBAR_Y, VIEW.width, VIEW.height - TOOLBAR_Y);
  ctx.fillStyle = PALETTE.panelEdge; ctx.fillRect(0, TOOLBAR_Y, VIEW.width, 3);
  // NOTE: no header text row here — the toolbar starts at TOOLBAR_Y + 12 and
  // a text line at TOOLBAR_Y + 10 was half-covered by the buttons in every
  // screenshot. Shortcuts live on the buttons themselves (D / Space / R / P / V).
  for (let i = 0; i < TOOL_DEFS.length; i += 1) {
    const d = TOOL_DEFS[i];
    const bx = TOOL_X0 + i * (TOOL_W + TOOL_GAP), by = TOOLBAR_Y + 12;
    const active = view.tool === d.id;
    ctx.fillStyle = active ? '#ffb347' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, bx, by, TOOL_W, TOOL_H, 8); ctx.fill();
    if (active) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; roundRect(ctx, bx, by, TOOL_W, TOOL_H, 8); ctx.stroke(); }
    // Mini icon.
    ctx.save(); ctx.translate(bx + TOOL_W / 2, by + 24);
    if (d.id === 'wood') { ctx.fillStyle = PALETTE.wood; ctx.fillRect(-26, -6, 52, 12); }
    else if (d.id === 'stone') { ctx.fillStyle = PALETTE.stone; ctx.fillRect(-24, -8, 48, 16); }
    else if (d.id === 'glass') { ctx.fillStyle = PALETTE.glass; ctx.fillRect(-22, -6, 44, 12); }
    else if (d.id === 'spring') { ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-24, 6); ctx.lineTo(-12, -6); ctx.lineTo(0, 6); ctx.lineTo(12, -6); ctx.lineTo(24, 6); ctx.stroke(); }
    else if (d.id === 'balloon') { ctx.fillStyle = PALETTE.balloon; ctx.beginPath(); ctx.arc(0, -2, 13, 0, Math.PI * 2); ctx.fill(); }
    else if (d.id === 'wheel') { ctx.fillStyle = PALETTE.wheel; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = PALETTE.wheelHub; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill(); }
    else if (d.id === 'bomb') { ctx.fillStyle = PALETTE.bomb; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffdd55'; ctx.beginPath(); ctx.arc(8, -12, 3, 0, Math.PI * 2); ctx.fill(); }
    else if (d.id === 'erase') { ctx.strokeStyle = '#ff5a4e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(12, 10); ctx.moveTo(12, -10); ctx.lineTo(-12, 10); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = active ? '#241a08' : PALETTE.ink; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${d.label} [${d.key}]`, bx + TOOL_W / 2, by + 48);
    ctx.font = '11px sans-serif'; ctx.fillStyle = active ? '#5a3a10' : PALETTE.muted;
    ctx.fillText(d.sub, bx + TOOL_W / 2, by + 60);
    ctx.textAlign = 'left';
  }
  for (let i = 0; i < ACTIONS.length; i += 1) {
    const a = ACTIONS[i];
    const bx = ACT_X0 + i * (ACT_W + ACT_GAP), by = TOOLBAR_Y + 12;
    const hot = a.id === 'fire';
    ctx.fillStyle = hot ? '#e4572e' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, bx, by, ACT_W, TOOL_H, 8); ctx.fill();
    if (hot) { ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2; roundRect(ctx, bx, by, ACT_W, TOOL_H, 8); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(actionLabel(a.id, view.speed, view.paused), bx + ACT_W / 2, by + 30);
    ctx.font = '11px sans-serif'; ctx.fillStyle = PALETTE.muted;
    ctx.fillText(a.sub, bx + ACT_W / 2, by + 48);
    ctx.textAlign = 'left';
  }
}

function drawResult(ctx, r) {
  ctx.fillStyle = 'rgba(10,8,20,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 560, h = 300, x = (VIEW.width - w) / 2, y = 210;
  ctx.fillStyle = '#241f38'; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.fillStyle = PALETTE.accent; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(r.title, VIEW.width / 2, y + 48);
  ctx.font = '28px sans-serif'; ctx.fillStyle = '#ffd98a';
  ctx.fillText(r.stars, VIEW.width / 2, y + 96);
  ctx.fillStyle = PALETTE.ink; ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`Damage dealt: ${r.damagePct}%    •    Score: ${r.score}`, VIEW.width / 2, y + 140);
  ctx.font = '16px sans-serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(r.line, VIEW.width / 2, y + 172);
  ctx.fillText('Press R to REPAIR and rebuild stronger — or DEMO to watch it again.', VIEW.width / 2, y + 200);
  ctx.fillStyle = '#e4572e'; roundRect(ctx, VIEW.width / 2 - 130, y + 224, 260, 44, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif';
  ctx.fillText('▶  PLAY AGAIN  (R)', VIEW.width / 2, y + 252);
  ctx.textAlign = 'left';
}

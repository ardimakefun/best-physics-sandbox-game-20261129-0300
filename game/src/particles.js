// particles.js — dust, shards and sparks. Pure visual state, stepped in the
// same fixed ticks as the physics, so a staged screenshot always looks alike.
export function createParticles(random) {
  const list = [];
  function burst(x, y, n, colors, speed = 4) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = (0.4 + random() * 0.6) * speed;
      list.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.35,
        size: 2 + random() * 5, color: colors[Math.floor(random() * colors.length)],
        life: 1, decay: 0.012 + random() * 0.02, grav: 0.12, spin: (random() - 0.5) * 0.3, angle: random() * 6,
      });
    }
    if (list.length > 420) list.splice(0, list.length - 420);
  }
  function step() {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.vx *= 0.985; p.angle += p.spin; p.life -= p.decay;
      if (p.life <= 0 || p.y > 760) list.splice(i, 1);
    }
  }
  function draw(ctx) {
    for (const p of list) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    }
  }
  return { burst, step, draw, get count() { return list.length; } };
}

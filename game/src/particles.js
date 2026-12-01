// Short-lived particles: water drops, harvest sparkles, floating coin text.
// No allocation in the hot path beyond the burst calls themselves.
export function createParticles() {
  const list = [];

  function burst(x, y, color, count, speed, kind) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.6);
      list.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - speed * 0.4,
        life: 0.6 + Math.random() * 0.5,
        age: 0,
        color,
        size: 3 + Math.random() * 4,
        kind: kind || 'dot',
      });
    }
  }

  function waterDrops(x, y) {
    burst(x, y, '#5db9e8', 14, 130, 'drop');
  }

  function harvestSparkle(x, y, color) {
    burst(x, y, color, 16, 110, 'star');
    burst(x, y, '#ffd94d', 8, 70, 'dot');
  }

  function floatText(x, y, text, color) {
    list.push({ x, y, vx: 0, vy: -46, life: 1.1, age: 0, color, size: 20, kind: 'text', text });
  }

  function confetti(x, y) {
    const colors = ['#e23b3b', '#f2c94c', '#7ec850', '#5db9e8', '#e07b2e'];
    for (let i = 0; i < 40; i += 1) {
      list.push({
        x: x + (Math.random() - 0.5) * 300,
        y: y - Math.random() * 60,
        vx: (Math.random() - 0.5) * 160,
        vy: 60 + Math.random() * 120,
        life: 1.4 + Math.random(),
        age: 0,
        color: colors[i % colors.length],
        size: 4 + Math.random() * 4,
        kind: 'dot',
      });
    }
  }

  function step(dt) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.age += dt;
      if (p.age >= p.life) {
        list.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'drop' || p.kind === 'star') p.vy += 260 * dt;
    }
  }

  return { list, burst, waterDrops, harvestSparkle, floatText, confetti, step };
}

// Software fallback. Sample the same three Bézier shafts and paint the two
// vanes separately, with narrower ribs around the central shaft.
export function canvasRenderer(canvas, feathers) {
  const g = canvas.getContext('2d');
  function paint(row, state) {
    const [us, life, arts, dark, time, level, finger, amp, kick] = state;
    const [width, layer, j, seed, pitch, shade] = row.slice(24);
    const ctrl = Array.from(
      { length: 8 },
      (_, i) => row[i] * us + row[i + 8] * life + row[i + 16] * arts
    );
    const [x0, y0, x1, y1, x2, y2, x3, y3] = ctrl;
    const wave = 1.09272788 * time - 0.85 * j;
    const pressed = level * Math.exp(-(((j - finger) * 6.4) ** 2));
    const loose = layer === 6;
    let opacity = 1;
    if (loose) {
      const phase = (time - (j ? 6.21 : 0.68)) / 11.5;
      const age = Math.min(1, (phase - Math.floor(phase)) * (j ? 2.25 : 2.61));
      opacity = amp * Math.min(1, age * 8, (1 - age) * 4);
      if (opacity < 0.01) return;
      const start = j ? 281 : 367;
      const y = start + (542 - start) * (age - 0.037 * Math.sin(12.566 * age));
      const x = (j ? 210 : 145) + Math.sin(age * 7) * 15 - 0.45 * Math.max(0, y - (j ? 294 : 398));
      g.save();
      g.translate(x, y);
      g.rotate(0.9 * Math.sin(age * 9.28 + 1.5 * j) + 0.54 - 1.27 * age);
      g.scale(1, 0.43 + 0.64 * Math.abs(Math.cos(age * 10.2 + 1.65 * j)));
      g.translate(-x3 / 2, 0);
    }
    const left = [],
      right = [],
      spine = [];
    const count = layer < 1 ? 36 : 15;
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        u = 1 - t;
      let x = x0 * u ** 3 + 3 * x1 * t * u * u + 3 * x2 * t * t * u + x3 * t ** 3;
      let y = y0 * u ** 3 + 3 * y1 * t * u * u + 3 * y2 * t * t * u + y3 * t ** 3;
      const dx = u * u * (x1 - x0) + 2 * t * u * (x2 - x1) + t * t * (x3 - x2);
      const dy = u * u * (y1 - y0) + 2 * t * u * (y2 - y1) + t * t * (y3 - y2);
      const len = Math.max(1, Math.hypot(dx, dy));
      const w = width * Math.sin(t * Math.PI) ** 0.42 * (0.86 + 0.31 * t) * (1 - life * t * 0.18);
      const jitter = 1 - 0.053 * Math.sin(seed + i * 7) - 0.025 * Math.cos(i * 11);
      if (!loose) {
        const inertia = t * (0.13 + 0.87 / (1 + layer)),
          beat = amp * Math.sin(wave - 0.9 * inertia);
        x += inertia * (13 * pressed + kick * 8) + t * (5 * beat - 10 * beat * beat);
        y +=
          6 +
          inertia * (5 * amp * Math.sin(wave - 1) + ((pressed * dy) / len) * 13) -
          0.042 * beat * t * x;
      }
      spine.push([x, y]);
      left.push([x + (dy / len) * w * jitter, y - (dx / len) * w * jitter]);
      right.push([x - (dy / len) * w * 0.87 * jitter, y + (dx / len) * w * 0.87 * jitter]);
    }
    const gray = (n) => {
      const a = Math.round(Math.min(255, Math.max(0, n)));
      return 'rgb(' + a + ',' + a + ',' + a + ')';
    };
    const value =
      (111 + life * 46 + arts * 64 + dark * 37 + pressed * 55 + amp * Math.sin(wave + pitch) * 13) *
      shade;
    g.globalAlpha = opacity * (0.97 - 0.48 * arts);
    for (const edge of [left, right]) {
      const v = value + (edge === left ? 22 : -25);
      const shadeLine = g.createLinearGradient(x0, y0, x3, y3);
      [v * 0.38, v * 0.78, v * 1.2, v].forEach((n, i) => shadeLine.addColorStop(i / 3, gray(n)));
      g.fillStyle = shadeLine;
      g.beginPath();
      for (const p of spine) g.lineTo(...p);
      for (let i = count; i >= 0; i--) g.lineTo(...edge[i]);
      g.closePath();
      g.fill();
      g.lineWidth = 0.38;
      g.strokeStyle = 'rgba(0,0,0,.4)';
      g.stroke();
      g.beginPath();
      g.strokeStyle = 'rgba(255,255,255,.28)';
      for (let i = 1; i < count - 1; i++) {
        g.moveTo(...spine[i]);
        g.lineTo(...edge[Math.min(count, i + 2)]);
      }
      g.stroke();
    }
    g.beginPath();
    for (const p of spine) g.lineTo(...p);
    g.lineWidth = 0.62;
    g.strokeStyle = 'rgba(255,255,255,.76)';
    g.stroke();
    if (loose) g.restore();
  }
  return (state) => {
    g.setTransform(canvas.width / 402, 0, 0, canvas.height / 554, 0, 0);
    g.clearRect(0, 0, 402, 554);
    for (const feather of feathers) paint(feather, state);
  };
}

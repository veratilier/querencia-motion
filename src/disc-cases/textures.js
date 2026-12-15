// 所有贴图在本机绘制。坐标使用 SceneKit 的盒子尺寸，纹理以 6 倍采样。
function surface(w, h, draw) {
  const el = document.createElement('canvas');
  el.width = w * 6;
  el.height = h * 6;
  const g = el.getContext('2d');
  g.scale(6, 6);
  g.translate(w / 2, h / 2);
  draw(g);
  return el;
}
function gradient(g, x, y, X, Y, colors) {
  const a = g.createLinearGradient(x, y, X, Y);
  colors.forEach((c, i) => a.addColorStop(i / (colors.length - 1), c));
  return a;
}
function ring(g, r, color, width = 0.28) {
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}
function paint(g, r, color) {
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
}
const silver = ['#696b72', '#f9f9f9', '#898891', '#d9dadf', '#f6f7fa', '#777982', '#e0e0e3'];
function trayArt(disc, i) {
  return surface(149, 131, (g) => {
    g.fillStyle = gradient(g, -75, -65, 68, 65, ['#111216', '#3a393f', '#131417', '#2f2e34', '#0c0d0f']);
    g.fillRect(-75, -66, 150, 132);
    g.strokeStyle = gradient(g, -50, -65, 40, 65, silver);
    g.lineWidth = 1.8;
    g.strokeRect(-74, -65, 148, 130);
    g.lineWidth = 0.35;
    g.strokeRect(-72.5, -63.4, 145, 126.8);
    g.fillStyle = '#dddcd9';
    g.fillRect(-72, -63, 12, 126);
    g.save();
    g.translate(-66, 0);
    g.rotate(Math.PI / 2);
    g.fillStyle = '#151518';
    g.textBaseline = 'middle';
    g.font = 'bold 4.7px Arial,sans-serif';
    g.fillText(disc.artist.toUpperCase(), -60, 0.1, 47);
    g.textAlign = 'center';
    g.font = '4.2px monospace';
    g.fillText(String(i + 1).padStart(2, '0'), -5, 0);
    g.textAlign = 'right';
    g.font = '5.2px Georgia,serif';
    g.fillText(disc.title, 60, 0, 56);
    g.restore();
    for (let k = 0; k < 12; k++) {
      g.fillStyle = k % 2 ? '#ffffff18' : '#00000017';
      g.fillRect(-72 + k, -63, 0.65, 126);
    }
    g.translate(7, 0);
    for (const x of [-49, 49])
      for (const y of [-48, 48]) {
        g.save();
        g.translate(x, y);
        paint(g, 12, '#131418');
        ring(g, 12, gradient(g, -8, -9, 8, 9, ['#07080a', '#505157', '#17181b']), 1.1);
        g.restore();
      }
    paint(g, 63, '#0b0b0d');
    ring(g, 63.1, gradient(g, 40, -60, -40, 60, silver), 0.8);
    ring(g, 61.6, '#39393e', 0.5);
  });
}
function ward(g) {
  paint(g, 60, gradient(g, -28, -56, 48, 43, ['#25272d', '#484950', '#191a1f']));
  g.save();
  g.lineJoin = 'round';
  for (let k = 0; k < 16; k++) {
    g.rotate(Math.PI / 8);
    g.beginPath();
    g.moveTo(0, -41);
    g.quadraticCurveTo(0, -51, 16, -52);
    g.quadraticCurveTo(10, -46, 14, -39);
    g.fillStyle = '#ecebeaac';
    g.fill();
  }
  [42, 39.5, 35, 32].forEach((r) => ring(g, r, '#e5e5e8', r === 32 ? 1.4 : 0.52));
  for (let j = 0; j < 100; j++) {
    g.fillStyle = '#eeeff3aa';
    g.fillRect(-0.1, -38, 0.2, j % 5 === 0 ? 2.2 : 1);
    g.rotate((2 * Math.PI) / 100);
  }
  g.beginPath();
  for (let i = 0; i <= 5; i++)
    g.lineTo(31 * Math.sin(i * 0.8 * Math.PI), -31 * Math.cos(i * 0.8 * Math.PI));
  g.strokeStyle = '#e7e8eb';
  g.lineWidth = 2.3;
  g.stroke();
  g.font = '3.5px Georgia,serif';
  g.fillStyle = '#f0eff1';
  g.textAlign = 'center';
  g.fillText('Q U E R E N C I A', 0, 29);
  g.restore();
}

// 冰蓝火环。沿圆周叠加不同频率的波动，得到不规则的发光边缘。
function halo(g) {
  const img = g.createImageData(720, 720),
    data = img.data;
  let seed = 17;
  for (let y = 0, i = 0; y < 720; y++)
    for (let x = 0; x < 720; x++, i += 4) {
      const dx = x - 360,
        dy = y - 360,
        r = Math.sqrt(dx * dx + dy * dy) / 360;
      if (r > 1) continue;
      const a = Math.atan2(dy, dx),
        s = Math.sin;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const grain = seed / 4294967296;
      const w =
        s(12 * a + 4 * r) +
        0.69 * s(33 * a - 6 * r) +
        0.55 * s(62 * a + 9 * r) +
        0.28 * s(149 * a + 13 * r) +
        0.16 * s(323 * a - 27 * r);
      const d = Math.abs(r - 0.628 - 0.012 * w);
      const glow =
        Math.exp(-d * 14) * (1 + 0.34 * w) + 0.47 * Math.exp(-Math.abs(r - 0.37 - 0.007 * w) * 45);
      const flame = Math.exp(-d * 85) * (0.95 + 0.45 * s(19 * a + 2 * w) + 0.22 * grain);
      const mist =
        (1 + s(6 * a + 17 * r + s(11 * a + 21 * r))) *
        (0.6 + 0.3 * s(37 * a + 26 * r)) *
        Math.exp(-d * 4);
      const b = glow + mist * 0.31 + grain * 0.1;
      data[i] = 4 + grain * 11 + b * 30 + 205 * flame;
      data[i + 1] = 9 + grain * 14 + b * 96 + 192 * flame;
      data[i + 2] = 18 + grain * 13 + b * 171 + 180 * flame;
      data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
}
function discArt(disc, image) {
  return surface(120, 120, (g) => {
    if (image) {
      const len = Math.min(image.width, image.height);
      g.drawImage(image, (image.width - len) / 2, (image.height - len) / 2, len, len, -60, -60, 120, 120);
    } else if (disc.design === 'halo') halo(g);
    else ward(g);
    if (disc.tint) {
      g.globalAlpha = 0.28;
      g.fillStyle = disc.tint;
      g.fillRect(-60, -60, 120, 120);
      g.globalAlpha = 1;
    }
    for (let k = 0; k < 115; k++) ring(g, 11 + k * 0.42, '#eaeaff0e', 0.09);
    for (let i = 0; i < 4; i++) {
      g.save();
      g.rotate((i * Math.PI) / 2 + 0.45);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-17, -61);
      g.lineTo(20, -61);
      g.closePath();
      g.fillStyle = gradient(g, -16, -54, 18, -54, ['#fff0', '#dbeeff18', '#feffff42', '#fff0']);
      g.fill();
      g.restore();
    }
    const metal = gradient(g, -50, -41, 50, 45, silver);
    ring(g, 59, metal, 1.9);
    ring(g, 57.6, '#ffffffab', 0.32);
    ring(g, 55.1, '#ffffff64', 0.24);
    paint(g, 14, '#17181be0');
    ring(g, 14, metal, 0.72);
    ring(g, 12.9, '#fafafa80', 0.32);
    paint(g, 10.8, '#777983');
    ring(g, 10, metal, 0.84);
    paint(g, 7.4, '#101116');
    for (let k = 0; k < 14; k++) {
      g.rotate(Math.PI / 7);
      g.fillStyle = '#84848b';
      g.fillRect(-0.52, -6.8, 1.04, 3.05);
    }
    ring(g, 3.8, '#c1c2c8', 0.25);
  });
}
function lidArt() {
  return surface(132, 131, (g) => {
    g.fillStyle = gradient(g, -64, -65, 62, 36, [
      '#dae0ef40',
      '#ffffff04',
      '#ffffff39',
      '#ffffff06',
      '#e1e6ff12',
    ]);
    g.fillRect(-66, -66, 132, 132);
    g.strokeStyle = gradient(g, -66, -63, 61, 63, silver);
    g.lineWidth = 1.3;
    g.strokeRect(-65.35, -64.85, 130.7, 129.7);
    g.lineWidth = 0.36;
    g.strokeRect(-63.6, -63.25, 127.2, 126.5);
    for (const x of [-29, 29])
      for (const y of [-63, 63]) {
        g.fillStyle = '#ffffff66';
        g.fillRect(x - 7, y - 1.4, 14, 2.8);
        g.strokeRect(x - 7, y - 1.4, 14, 2.8);
      }
    g.save();
    g.translate(53, 50);
    ring(g, 3.5, '#bbbbbc80', 0.28);
    g.restore();
  });
}

export { surface, trayArt, lidArt, discArt };

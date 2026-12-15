// 对应 Querencia 的 DiscLayout.pose。坐标原点在正中，向右、向上、向前分别是正 X、Y、Z。
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
function smooth(t, a, b) {
  const u = clamp((t - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}
function casePose(index, offset, opening = 0) {
  const d = index - offset,
    distance = Math.abs(d),
    side = Math.sign(d),
    oblique = Math.min(1, distance);
  const x = d * 42 + side * 22 * oblique,
    y = -52 * Math.sin(d * 0.98),
    z = 24 + 54 * d;
  const rx = -0.24 - 0.18 * d,
    ry = 0.65 + oblique * 0.43,
    rz = 0.19 - 0.105 * d;
  const scale = 1.04 - Math.min(0.2, distance * 0.088);
  const t = opening * 0.52,
    f = smooth(t, 0, 0.28),
    h = smooth(t, 0.29, 0.52);
  if (index === Math.round(offset)) {
    const a = 1 - f;
    return {
      x: x * a + 61 * h,
      y: y * a,
      z: z * a + 72 * f,
      rx: rx * a,
      ry: ry * a,
      rz: rz * a,
      scale: scale * a + 1.46 * f - 0.34 * h,
      hinge: -3.113 * h,
      hidden: false,
    };
  }
  return { x: x + side * f * 199, y: y - side * f * 84, z, rx, ry, rz, scale, hinge: 0, hidden: f >= 1 };
}
function caseWindow(count, offset) {
  const size = Math.min(count, 5);
  const first = clamp(Math.round(offset) - Math.floor(size / 2), 0, count - size);
  return Array.from({ length: size }, (_, i) => first + i);
}

export { clamp, smooth, casePose, caseWindow };

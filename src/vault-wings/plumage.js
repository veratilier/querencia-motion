const main = [
  [373, 75],
  [347, 90],
  [361, 104],
  [312, 115],
  [312, 132],
  [251, 158],
  [245, 190],
  [226, 213],
  [235, 242],
  [211, 263],
  [216, 285],
  [172, 299],
  [188, 330],
  [167, 347],
  [158, 368],
  [157, 390],
  [121, 393],
  [134, 421],
  [117, 443],
  [111, 460],
  [95, 482],
  [83, 465],
  [79, 510],
  [61, 496],
  [42, 523],
  [21, 500],
  [17, 515],
  [-6, 484],
  [-11, 495],
  [-28, 476],
];
const willow = [
  [367, 77],
  [329, 114],
  [305, 103],
  [368, 123],
  [300, 142],
  [242, 161],
  [245, 192],
  [198, 220],
  [231, 240],
  [188, 261],
  [210, 291],
  [167, 287],
  [190, 318],
  [119, 336],
  [166, 376],
  [140, 384],
  [106, 364],
  [139, 426],
  [102, 408],
  [88, 420],
  [103, 488],
  [66, 459],
  [47, 535],
  [42, 476],
  [25, 514],
  [15, 466],
  [3, 499],
  [-16, 471],
  [-28, 483],
  [-29, 469],
];

const add = ([x, y], [u, v]) => [x + u, y + v];
const sub = ([x, y], [u, v]) => [x - u, y - v];
const mul = ([x, y], s) => [x * s, y * s];
const mix = (a, b, t) => add(a, mul(sub(b, a), t));

function shoulder(t) {
  const f = 1 - t;
  return add(
    add(mul([81, 194], f ** 3), mul([-7, 258], 3 * f * f * t)),
    add(mul([73, 379], 3 * f * t * t), mul([-42, 427], t ** 3))
  );
}

// Keep the Swift generator's 64-bit sequence so every shaft has the same
// control points and material across reloads, screen sizes and renderers.
export function plumage() {
  let seed = 839327n;
  function dice(lo, hi) {
    seed = BigInt.asUintN(64, seed * 6364136223846793005n + 1442695040888963407n);
    return lo + ((hi - lo) * Number(seed >> 40n)) / 16777216;
  }
  const feathers = [];
  function plume(root, ends, width, tier, along, bow, curl, angle) {
    const row = [],
      j = dice(-0.065, 0.065);
    ends.forEach((end, index) => {
      const v = sub(end, root);
      const n = mul([-v[1], v[0]], 1 / Math.max(1, Math.hypot(...v)));
      const reach = [1, 1.27, 1.16][index],
        k = bow * reach;
      const c1 = add(mix(root, end, 0.26 + j), mul(n, k));
      const c2 = add(mix(root, end, 0.68 + j), mul(n, k * 0.88 + curl * reach));
      row.push(...root, ...c1, ...c2, ...end);
    });
    row.push(
      width,
      tier,
      along,
      dice(0.1, 99.9),
      angle,
      dice(0.72, 1.09),
      dice(-0.24, 0.24),
      dice(0.3, 0.9)
    );
    feathers.push(row);
  }
  main.forEach((end, i) => {
    const t = i / (main.length - 1);
    const root = add(shoulder(Math.max(0, t - 0.03)), [dice(-4, 5), dice(-8, 6)]);
    const cloud = add(end, [Math.sin(i * 9) * 10 - 8, Math.cos(i * 2) * 11 + 6]);
    const width = (17.7 - 5 * t) * dice(0.82, 1.18);
    const bend = dice(-8, 7) - 14 * Math.cos(t * 4.8) - (i < 7 ? 19 - 1.3 * i : 0);
    const tip = dice(-7, 10) + (i < 7 ? 13 + (i % 3) * 7 : 0);
    plume(root, [end, willow[i], cloud], width, 0, t, bend, tip, dice(-0.34, 0.29));
  });
  // Four rows of coverts overlap the roots of the primary feathers.
  for (let layer = 1; layer <= 4; layer++) {
    const count = [0, 22, 25, 29, 34][layer];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1),
        p = t * (main.length - 1),
        slot = Math.min(main.length - 2, Math.floor(p));
      const aim = mix(main[slot], main[slot + 1], p - slot);
      const v = sub(aim, shoulder(t)),
        dir = mul(v, 1 / Math.hypot(...v));
      const root = add(shoulder(t), [-layer * 5 + dice(-6, 6), dice(-10, 6) + 3 * layer]);
      const len = Math.max(
        29 + (4 - layer) * 8,
        Math.hypot(...sub(aim, root)) * [0, 0.56, 0.35, 0.22, 0.136][layer]
      );
      const tip = add(add(root, mul(dir, len * dice(0.81, 1.12))), [
        dice(-8, 7),
        dice(-6, 7) - (t < 0.22 ? 10 : 0),
      ]);
      const w = [0, 12, 10.5, 8.4, 6.5][layer] * dice(0.71, 1.24),
        bend = dice(-13, 5),
        lean = dice(-0.36, 0.43);
      const wind = add(tip, [dice(-6, 12), dice(-12, 7)]);
      plume(root, [tip, wind, add(tip, mul(dir, 8))], w, layer, t, bend, 0, lean);
    }
  }
  for (let i = 0; i < 34; i++) {
    const t = i / 33;
    const root = add(shoulder(t), [dice(-29, -14), dice(-10, 7) + 13]);
    const end = add(shoulder(Math.max(0, t - 0.096)), [dice(-8, 18), dice(-18, 3)]);
    plume(root, [end, add(end, [8, -7]), end], dice(4.3, 8.4), 5, t, dice(-9, 1), 1, dice(-0.33, 0.22));
  }
  for (let i = 0; i < 2; i++)
    plume([0, 0], Array(3).fill([i ? 31 : 35, 0]), i ? 4.8 : 5.4, 6, i, -5, 0, 0);
  return feathers;
}

import * as T from 'three';
import { clamp, smooth, casePose } from './layout.js';

// 同一条时间轴正向抽出、反向归架。两种排列以侧立的光盘盒为交接点。
export const pullMs = 1120,
  returnMs = 880,
  openMs = 1118;
const pivot = { x: 0, y: 0, z: 78, rx: -0.08, ry: 1.35, rz: 0.14, scale: 1.2 };
const mix = (a, b, t) => a + (b - a) * t;
export const awayAt = (t) => smooth(t, 0.025, 0.195);

export function shelfPose(index, indices, offset, t) {
  const middle = (indices.length - 1) * 0.5;
  const slot = index - indices[0] - middle,
    position = clamp(offset - indices[0] - middle, -2, 2);
  const delta = slot - position,
    distance = Math.abs(delta);
  const side = delta < 0 ? -1 : 1,
    spread = Math.min(1, distance);
  const emphasis = 1 - smooth(distance, 0, 1);
  const scale = 1 - 0.19 * spread - 0.038 * clamp(distance - 1, 0, 2);
  const x = slot * 48 - 6 * position + side * spread * 32;
  const y = -54 + 66 * scale + 5 * emphasis,
    z = 78 * emphasis - 31 * distance;
  const rx = -0.105 - 0.1 * spread,
    ry = -side * spread * 1.069 + 0.09 * emphasis,
    rz = -side * spread * 0.065;
  if (index !== Math.round(offset)) {
    const a = awayAt(t);
    return {
      x: x + side * 11 * a,
      y: y - 10 * a,
      z: z - 30 * a,
      rx,
      ry: ry - side * 0.18 * a,
      rz,
      hinge: 0,
      scale: scale - 0.07 * a,
      opacity: 1 - a,
      hidden: a === 1,
    };
  }
  const lift = smooth(t, 0.05, 0.42),
    swivel = smooth(t, 0.16, 0.49);
  const tuck = Math.sin(lift * Math.PI),
    arc = Math.sin(smooth(t, 0.155, 0.49) * Math.PI);
  return {
    x: mix(x, pivot.x, lift) - 5 * tuck,
    y: mix(y, pivot.y, lift) + 4 * tuck + 38 * arc,
    z: mix(z, pivot.z, lift) + 30 * tuck,
    rx: mix(rx, pivot.rx, swivel) - 0.11 * tuck,
    ry: mix(ry, pivot.ry, swivel) - 0.19 * tuck,
    rz: mix(rz, pivot.rz, swivel) - 0.06 * tuck,
    scale: mix(scale, pivot.scale, lift),
    hinge: 0,
    opacity: 1 - smooth(t, 0.46, 0.54),
  };
}

export function spreadPose(index, offset, t, opening) {
  const end = casePose(index, offset, opening);
  if (t >= 1) return end;
  const d = index - offset,
    distance = Math.min(2, Math.abs(d)),
    side = d < 0 ? -1 : 1;
  const u = smooth(t, 0.47 + distance * 0.033, 0.87 + distance * 0.065);
  const arc = Math.sin(Math.PI * u),
    depth = Math.abs(d) * 16 + (d > 0 ? 8 : 0);
  return {
    x: mix(pivot.x, end.x, u) + 4 * d * arc,
    y: mix(pivot.y, end.y, u) - 5 * side * distance * arc,
    z: mix(pivot.z - depth, end.z, u) + (14 - 4 * distance) * arc,
    rx: mix(pivot.rx, end.rx, u) - 0.1 * arc,
    ry: mix(pivot.ry, end.ry, u) - 0.11 * side * distance * arc,
    rz: mix(pivot.rz, end.rz, u) + 0.055 * side * arc,
    scale: mix(pivot.scale, end.scale, u) + 0.026 * arc,
    hinge: 0,
    opacity: smooth(t, 0.4, 0.48),
  };
}

// 金属底座、两侧挡板、37 道槽和前缘铭牌。
export function makeRack(chrome, ink, steel) {
  const rack = new T.Group();
  rack.rotation.x = 0.145;
  function rail(w, h, d, x, y, z, material) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), material);
    part.position.set(x, y, z);
    rack.add(part);
  }
  rail(334, 12, 111, 0, 0, 0, chrome);
  rail(330, 10, 109, 0, 3, 0, steel);
  rail(330, 2, 6, 0, 8, 52, chrome);
  rail(328, 7, 2, 0, 0, 55, ink);
  for (const x of [-157, 157]) {
    rail(12, 6, 88, x, -7, 3, ink);
    rail(5, 35, 101, x * 1.035, 20, -2, chrome);
    rail(3, 20, 98, x * 1.01, 15, -3, steel);
    for (const dx of [-7, 0, 7]) {
      const stud = new T.Mesh(new T.SphereGeometry(1.35, 10, 8), chrome);
      stud.position.set(x * 0.95 + dx, 0, 56);
      rack.add(stud);
    }
  }
  for (let j = -18; j <= 18; j++) rail(1.25, 2, 91, j * 8.5, 8, -1, ink);
  rail(39, 4, 1, 0, 0, 56, chrome);
  for (let j = -2; j <= 2; j++) rail(1, 2.6, 1, j * 4, 0, 57, ink);
  return rack;
}

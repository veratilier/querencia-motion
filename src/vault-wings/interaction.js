import { plumage } from './plumage.js';
import { renderer } from './renderer.js';
import { canvasRenderer } from './canvas.js';

const stage = document.querySelector('main');
const initial = Number(new URLSearchParams(location.search).get('wing'));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const scheme = matchMedia('(prefers-color-scheme: dark)');
let group = [1, 2, 3].includes(initial) ? initial - 1 : 0,
  paused = motion.matches;
let held = -1,
  pointer = null,
  releaseTimer;
const weights = [0, 1, 2].map((_, i) => Number(i === group)),
  speed = [0, 0, 0];
let time = 0,
  level = 0,
  finger = 0,
  whole = paused ? 0 : 1,
  kick = 0,
  stamp = 0,
  frame = 0;
const feathers = plumage();
let canvas = document.querySelector('canvas'),
  draw,
  visible = true,
  software = false;

function mount() {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (gl) {
    try {
      draw = renderer(gl, feathers);
      canvas.addEventListener(
        'webglcontextlost',
        (e) => {
          e.preventDefault();
          fallback();
        },
        { once: true }
      );
      return;
    } catch (error) {
      console.warn('Vault Wings', error);
    }
  }
  fallback();
}
function fallback() {
  if (software) return;
  software = true;
  const next = canvas.cloneNode(false);
  canvas.replaceWith(next);
  canvas = next;
  draw = canvasRenderer(canvas, feathers);
  resize();
}
function resize() {
  const ratio = Math.min(software ? 1.6 : 2.5, window.devicePixelRatio || 1);
  const width = Math.max(1, Math.round(stage.clientWidth * ratio));
  const height = Math.max(1, Math.round(stage.clientHeight * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  request();
}
function request() {
  if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
}
function tick(now) {
  frame = 0;
  if (!visible || document.hidden) return;
  if (!paused && stamp && now - stamp < (software ? 31 : 15)) {
    request();
    return;
  }
  const dt = stamp ? Math.min(0.045, (now - stamp) / 1000) : 0;
  stamp = now;
  if (!paused) {
    time = (time + dt) % 1150;
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 3; i++) {
        speed[i] += (((Number(i === group) - weights[i]) * 143 - speed[i] * 20) * dt) / 4;
        weights[i] += (speed[i] * dt) / 4;
      }
    level += (Number(held >= 0) - level) * (1 - Math.exp(-dt * 8));
    if (held >= 0) finger += (held - finger) * (1 - Math.exp(-dt * 17));
    whole += (Number(held < 0) - whole) * (1 - Math.exp(-dt * 2.6));
    kick *= Math.exp(-dt * 3.6);
  } else {
    for (let i = 0; i < 3; i++) {
      weights[i] = Number(i === group);
      speed[i] = 0;
    }
    level = held >= 0 ? 1 : 0;
    finger = Math.max(held, 0);
    kick = 0;
  }
  draw([
    ...weights,
    Number(scheme.matches),
    time,
    level,
    finger,
    whole,
    kick,
    Number(!paused),
    1 / canvas.width,
    1 / canvas.height,
  ]);
  if (!paused) request();
}
function setPaused(stop) {
  paused = !!stop;
  stamp = 0;
  request();
}
function hold(at) {
  clearTimeout(releaseTimer);
  if (at >= 0 && level < 0.03) finger = at;
  held = at;
  request();
}
function setWing(wing) {
  if (![1, 2, 3].includes(wing)) throw new RangeError('Expected wing 1, 2 or 3');
  if (wing - 1 === group) return;
  group = wing - 1;
  pointer = null;
  hold(-1);
  kick = 1;
  window.dispatchEvent(new CustomEvent('vault:change', { detail: { wing } }));
}
function cycle(d) {
  setWing(1 + (group + 3 + d) % 3);
}
// Project the finger onto each primary shaft. Blend the nearby shafts by
// distance so the ripple follows the hand, including at the curved shoulder.
const primaries = feathers.filter((row) => row[25] === 0);
function nearest(e) {
  const b = stage.getBoundingClientRect();
  const x = ((e.clientX - b.left) * 402) / b.width,
    y = ((e.clientY - b.top) * 554) / b.height;
  let sum = 0,
    total = 0;
  for (const row of primaries) {
    const c = Array.from(
      { length: 8 },
      (_, i) => weights[0] * row[i] + weights[1] * row[i + 8] + weights[2] * row[i + 16]
    );
    let best = Infinity;
    let lastX = c[0],
      lastY = c[1];
    for (let k = 1; k <= 16; k++) {
      const t = k / 16,
        u = 1 - t;
      const px = u ** 3 * c[0] + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t ** 3 * c[6];
      const py = u ** 3 * c[1] + 3 * u * u * t * c[3] + 3 * u * t * t * c[5] + t ** 3 * c[7];
      const dx = px - lastX,
        dy = py - lastY;
      const along = Math.max(
        0,
        Math.min(1, ((x - lastX) * dx + (y - lastY) * dy) / (dx * dx + dy * dy + 1e-6))
      );
      best = Math.min(best, (lastX + along * dx - x) ** 2 + (lastY + along * dy - y) ** 2);
      lastX = px;
      lastY = py;
    }
    const weight = 1 / (best + 120) ** 2;
    sum += row[26] * weight;
    total += weight;
  }
  return sum / total;
}
stage.onpointerdown = (e) => {
  if (pointer || !e.isPrimary || e.button !== 0) return;
  pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
  stage.setPointerCapture(e.pointerId);
  hold(nearest(e));
};
stage.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId) return;
  const i = nearest(e);
  if (held !== i) hold(i);
};
function end(e) {
  if (pointer?.id !== e.pointerId) return;
  const dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y;
  pointer = null;
  hold(-1);
  if (e.type !== 'pointerup') return;
  if (Math.abs(dx) > 44 && Math.abs(dx) > 1.3 * Math.abs(dy)) cycle(dx < 0 ? 1 : -1);
  else if (Math.hypot(dx, dy) < 9) {
    hold(nearest(e));
    releaseTimer = setTimeout(() => hold(-1), 280);
  }
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  stage.addEventListener(event, end);
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    cycle(e.key === 'ArrowRight' ? 1 : -1);
  }
  if (e.key === ' ') {
    e.preventDefault();
    if (!e.repeat) setPaused(!paused);
  }
  if (e.target === stage && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    hold(Math.min(1, Math.max(0, held < 0 ? 0.45 : held + (e.key === 'ArrowUp' ? -0.04 : 0.04))));
    releaseTimer = setTimeout(() => hold(-1), 480);
  }
});
stage.onblur = () => hold(-1);
mount();
resize();
window.VaultWings = { setWing, setPaused, getWing: () => group + 1 };
motion.addEventListener('change', () => {
  if (motion.matches) whole = 0;
  setPaused(motion.matches);
});
scheme.addEventListener('change', request);
document.addEventListener('visibilitychange', () => {
  stamp = 0;
  request();
});
new ResizeObserver(resize).observe(stage);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  stamp = 0;
  request();
}).observe(stage);

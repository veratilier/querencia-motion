import { playlists } from './discs.js';
import { clamp, smooth, caseWindow } from './layout.js';
import { shelfPose, spreadPose, awayAt, pullMs, returnMs, openMs } from './shelf.js';
import { makeModel } from './model.js';
import { trayArt, discArt } from './textures.js';

const $ = (id) => document.getElementById(id);
const host = $('cases'),
  model = makeModel(host),
  live = new Map();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let library = [],
  shelf = 0,
  track = 0,
  turn = 0,
  opening = 0;
let drag = null,
  locked = false,
  generation = 0,
  settled = 0;
const album = () => library[Math.round(shelf)];
const items = () => (turn === 0 ? library : album().tracks);
const position = () => (turn === 0 ? shelf : track);
const limit = (x) => clamp(x, 0, items().length - 1);

function bind(key, item, i) {
  if (live.has(key)) return;
  const token = {};
  live.set(key, token);
  model.build(key, trayArt(item, i), discArt(item));
  if (!item.cover) return;
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onload = () => {
    if (live.get(key) !== token) return;
    model.replace(key, discArt(item, image));
    display();
  };
  image.src = item.cover;
}

function display() {
  const poses = [];
  if (turn < 1) {
    const indices = caseWindow(library.length, shelf);
    for (const i of indices) {
      bind('s' + i, library[i], i);
      poses.push(['s' + i, shelfPose(i, indices, shelf, turn)]);
    }
  }
  if (turn > 0) {
    const tracks = album().tracks;
    for (const i of caseWindow(tracks.length, track)) {
      bind('t' + i, tracks[i], i);
      poses.push(['t' + i, spreadPose(i, track, turn, opening)]);
    }
  }
  for (const key of live.keys()) {
    if (!poses.some(([id]) => key === id)) {
      model.remove(key);
      live.delete(key);
    }
  }
  model.draw(poses, awayAt(turn));
  caption();
}

function caption() {
  const browsing = turn < 0.5,
    open = opening > 0;
  const list = browsing ? library : album().tracks;
  const i = Math.round(browsing ? shelf : track);
  const opacity = browsing ? 1 - smooth(turn, 0, 0.3) : smooth(turn, 0.64, 1);
  const group = document.querySelector('.caption');
  group.style.opacity = opacity;
  group.style.transform = 'translateY(' + 12 * (1 - opacity) + 'px)';
  $('hint').style.opacity = opacity;
  $('back').hidden = browsing;
  $('back').style.opacity = opacity;
  const mode = browsing ? 'shelf' : open ? 'open' : 'tracks';
  if (host.dataset.mode === mode && host.dataset.index === String(i)) return;
  host.dataset.mode = mode;
  host.dataset.index = i;
  $('counter').textContent =
    (browsing ? 'PLAYLISTS' : 'SPN') +
    '  ·  ' +
    String(i + 1).padStart(2, '0') +
    ' / ' +
    String(list.length).padStart(2, '0');
  $('title').textContent = list[i].title;
  $('toggle').setAttribute('aria-expanded', String(!browsing && open));
  $('prev').disabled = open || i === 0;
  $('next').disabled = open || i === list.length - 1;
  $('prev').setAttribute('aria-label', browsing ? '上一份歌单' : '上一张');
  $('next').setAttribute('aria-label', browsing ? '下一份歌单' : '下一张');
  $('hint').textContent = browsing
    ? (list.length > 1 ? '左右滑动选歌单　·　' : '') + '轻点抽出'
    : open
      ? '轻点合上'
      : (list.length > 1 ? '左右滑动选盘　·　' : '') + '轻点开盒';
}

function animate(ms, update) {
  if (reduced.matches || !ms) {
    update(1);
    display();
    return Promise.resolve();
  }
  const token = generation;
  return new Promise((resolve) => {
    let start;
    function frame(t) {
      if (token !== generation) {
        resolve();
        return;
      }
      start ??= t;
      const u = clamp((t - start) / ms, 0, 1);
      update(u);
      display();
      if (u < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}
function selection() {
  const index = Math.round(position()),
    item = items()[index];
  return { playlistId: album().id, trackId: turn === 1 ? item.id : null, index, title: item.title };
}
function emit(name) {
  window.dispatchEvent(new CustomEvent('spn:' + name, { detail: selection() }));
}
async function run(action) {
  if (locked || drag) return;
  const token = generation;
  locked = true;
  try {
    await action(() => token === generation);
  } finally {
    if (token === generation) locked = false;
  }
}

function move(i, tap = false) {
  return run(async (valid) => {
    if (!items()[i]) return;
    if (opening > 0) {
      await animate(openMs, (u) => (opening = 1 - u));
      if (valid()) emit('close');
      return;
    }
    const browsing = turn === 0,
      from = position();
    if (i !== from) {
      await animate(tap ? 300 : browsing ? 390 : 400, (u) => {
        const f = tap ? smooth(u, 0, 1) : u === 1 ? 1 : 1 - Math.exp(-7 * u) * Math.cos(6 * u);
        const next = limit(from + (i - from) * f);
        if (browsing) shelf = next;
        else track = next;
      });
      if (!valid()) return;
    }
    if (i !== settled) {
      settled = i;
      emit('select');
    }
    if (!valid() || !tap) return;
    if (browsing) {
      if (i !== from) return;
      track = Math.min(2, Math.floor(album().tracks.length / 2));
      await animate(pullMs, (u) => (turn = u));
      if (!valid()) return;
      settled = track;
      emit('enter');
    } else {
      await animate(openMs, (u) => (opening = u));
      if (valid()) emit('open');
    }
  });
}
function back() {
  return run(async (valid) => {
    if (!turn) return;
    if (opening > 0) {
      await animate(openMs, (u) => (opening = 1 - u));
      if (!valid()) return;
      emit('close');
      if (!valid()) return;
    }
    await animate(returnMs, (u) => (turn = 1 - u));
    if (valid()) {
      settled = shelf;
      emit('back');
    }
  });
}

$('prev').onclick = () => move(Math.round(position()) - 1);
$('next').onclick = () => move(Math.round(position()) + 1);
$('toggle').onclick = () => move(Math.round(position()), true);
$('back').onclick = back;
host.addEventListener('pointerdown', (e) => {
  if (locked || drag || !e.isPrimary || e.button !== 0) return;
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    last: e.clientX,
    time: e.timeStamp,
    from: position(),
    swipe: false,
    velocity: 0,
  };
  host.setPointerCapture(e.pointerId);
});
host.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId || opening) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!drag.swipe && (Math.abs(dx) < 12 || Math.abs(dx) < 1.3 * Math.abs(dy))) return;
  const dt = Math.max(1, e.timeStamp - drag.time);
  drag.velocity = (e.clientX - drag.last) / dt;
  drag.last = e.clientX;
  drag.time = e.timeStamp;
  drag.swipe = true;
  const next = limit(drag.from - dx / 90);
  if (turn === 0) shelf = next;
  else track = next;
  display();
});
function end(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const d = drag;
  drag = null;
  const cancel = e.type !== 'pointerup';
  if (d.swipe) {
    const max = turn === 0 ? 1.3 : 1;
    const push = cancel || e.timeStamp - d.time > 100 ? 0 : clamp(-d.velocity * 0.95, -max, max);
    move(Math.round(limit(position() + push)));
  } else if (!cancel && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) {
    const r = host.getBoundingClientRect();
    const key = model.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    if (key != null) move(Number(key.slice(1)), true);
  }
}
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) host.addEventListener(name, end);
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  const i = Math.round(position());
  if (!opening && ['ArrowLeft', 'ArrowRight'].includes(e.key)) move(i + (e.key === 'ArrowLeft' ? -1 : 1));
  if (e.key === 'Escape') {
    if (opening) move(i, true);
    else back();
  }
  if (e.key === 'Enter' && e.target === document.body) move(i, true);
});

// 后端数据可随时替换。新的歌单取消旧动画及还没加载完的封面。
function setPlaylists(data, index = 0) {
  if (
    !Array.isArray(data) ||
    !data.length ||
    data.some((p) => !Array.isArray(p?.tracks) || !p.tracks.length)
  )
    throw new TypeError('请至少传入一个歌单，每个歌单需包含至少一首歌。');
  const normalize = (item, i) => {
    if (!item || typeof item.title !== 'string') throw new TypeError('歌单和歌曲需要 title 字符串。');
    return {
      id: item.id ?? i,
      title: item.title,
      artist: String(item.artist ?? ''),
      cover: item.cover,
      design: item.design,
      tint: item.tint,
    };
  };
  const next = data.map((p, i) => ({ ...normalize(p, i), tracks: p.tracks.map(normalize) }));
  generation++;
  locked = false;
  drag = null;
  for (const key of live.keys()) model.remove(key);
  live.clear();
  delete host.dataset.mode;
  library = next;
  turn = track = opening = 0;
  settled = shelf = clamp(Number.isInteger(index) ? index : 0, 0, library.length - 1);
  display();
}
function resize() {
  model.resize();
  display();
}
model.resize();
setPlaylists(playlists, 2);
window.SPNDiscCases = { setPlaylists, selection };
host.addEventListener('webglcontextrestored', resize, true);
if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
else window.addEventListener('resize', resize);

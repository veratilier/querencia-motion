import {albums} from './albums.js';
import {drawTonearm} from './arm.js';
import coverArt from './heart.webp';
import coverPaper from './paper.webp';

const el = selector => document.querySelector(selector);
const deck = el('.deck');
const select = el('select');
const button = el('button');
const slider = el('.timeline');
const arm = el('.arm');
const wax = el('.wax');
const disc = el('.disc');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.max(0, Math.min(1, value));
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const times = ['00:00','04:00','08:00','12:00','16:00','20:00'];
let album = 0, position = 0, spin = 0, version = 0;
let playing = !reduced.matches, swapping = false, held = false;
let frame = 0, previous = 0, lastSample = -1;

drawTonearm(arm);
el('.sleeve').style.backgroundImage = 'linear-gradient(#eee5d788,#eee5d788),url(' + coverPaper + ')';
el('.illustration img').src = coverArt;
albums.forEach((item, index) => select.add(new Option(item.name, index)));

function render() {
  const item = albums[album];
  const sample = Math.round(position * (item.values.length - 1));
  wax.style.transform = 'rotate(' + spin + 'deg)';
  arm.style.transform = 'rotate(' + (10 + 34 * position) + 'deg)';
  slider.value = Math.round(position * 1000);
  if (sample === lastSample) return;
  lastSample = sample;
  const labels = item.labels || times;
  const value = (item.prefix || '') + item.values[sample] + (item.unit ? ' ' + item.unit : '');
  el('output').textContent = value;
  el('.record-label').textContent = value;
  slider.setAttribute('aria-valuetext', labels[sample] + ', ' + value);
  const stamps = document.querySelectorAll('.time span');
  stamps[0].textContent = labels[0];
  stamps[1].textContent = labels[sample];
  stamps[2].textContent = labels.at(-1);
}
function load(index) {
  album = index;
  select.value = index;
  position = spin = 0;
  lastSample = -1;
  const item = albums[index];
  deck.style.setProperty('--label', item.color);
  const ctx = el('.bands').getContext('2d');
  ctx.clearRect(0, 0, 480, 480);
  ctx.strokeStyle = item.color;
  item.values.forEach((_, i) => {
    const angle = Math.PI * 2 / item.values.length;
    ctx.beginPath();
    ctx.arc(240, 240, 194, i * angle - Math.PI / 2, (i + 1) * angle - Math.PI / 2 - .035);
    ctx.globalAlpha = .42 + (i % 3) * .13;
    ctx.lineWidth = 1.5 + i % 3;
    ctx.stroke();
  });
  el('.illustration img').hidden = index !== 0;
  el('.illustration span').hidden = index === 0;
  el('.illustration span').textContent = item.symbol;
  el('.cover-value').textContent = item.name;
  el('.cover-caption').textContent = 'QUERENCIA';
  render();
}
function tick(now) {
  const elapsed = previous ? Math.min(now - previous, 100) : 0;
  previous = now;
  position = clamp(position + elapsed / 48000);
  if (!reduced.matches) spin = (spin + elapsed * .045) % 360;
  render();
  if (position === 1) { playing = false; schedule(); return; }
  frame = requestAnimationFrame(tick);
}
function schedule() {
  cancelAnimationFrame(frame);
  previous = 0;
  button.textContent = playing ? 'Ⅱ' : '▶';
  button.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  if (playing && !document.hidden && !held && !swapping) frame = requestAnimationFrame(tick);
}
async function change(index) {
  const ticket = ++version;
  swapping = true;
  select.value = index;
  deck.classList.add('parked','stowed');
  schedule();
  if (!reduced.matches) await delay(500);
  if (ticket !== version) return;
  load(index);
  deck.classList.remove('stowed');
  if (!reduced.matches) await delay(450);
  if (ticket !== version) return;
  deck.classList.remove('parked');
  swapping = false;
  schedule();
}
function seek(value) {
  const next = clamp(value);
  spin += (next - position) * 720;
  position = next;
  render();
}
button.onclick = () => {
  if (!playing && position === 1) seek(0);
  playing = !playing;
  schedule();
};
select.onchange = () => change(Number(select.value));
slider.oninput = () => seek(Number(slider.value) / 1000);
document.addEventListener('visibilitychange', schedule);
reduced.addEventListener('change', () => { if (reduced.matches) playing = false; schedule(); });

let drag;
function angle(event, center) {
  return Math.atan2(event.clientY - center.y, event.clientX - center.x);
}
deck.onpointerdown = event => {
  if (drag || swapping || event.button !== 0) return;
  const target = event.target.closest('.arm,.disc,.sleeve');
  if (!target) return;
  const rect = disc.getBoundingClientRect();
  const center = {x:rect.left + rect.width/2, y:rect.top + rect.height/2};
  drag = {id:event.pointerId, target, center, startX:event.clientX, startY:event.clientY,
          startPosition:position, lastAngle:angle(event, center)};
  held = true;
  target.setPointerCapture(event.pointerId);
  schedule();
};
deck.onpointermove = event => {
  if (!drag || drag.id !== event.pointerId) return;
  if (drag.target === arm) {
    seek(drag.startPosition + (drag.startX - event.clientX) / (deck.clientWidth * .22));
  } else if (drag.target === disc) {
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dy) > Math.max(9, Math.abs(dx) * .35)) drag.scrubbing = true;
    if (!drag.scrubbing) return;
    const next = angle(event, drag.center);
    const delta = next - drag.lastAngle;
    seek(position + Math.atan2(Math.sin(delta), Math.cos(delta)) / (Math.PI * 2));
    drag.lastAngle = next;
  }
};
function finish(event) {
  if (!drag || drag.id !== event.pointerId) return;
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;
  const swap = event.type === 'pointerup' && (drag.target.classList.contains('sleeve') || drag.target === disc && !drag.scrubbing) &&
    Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy);
  drag = null;
  held = false;
  if (swap) change((album + (dx < 0 ? 1 : -1) + albums.length) % albums.length);
  else schedule();
}
deck.onpointerup = deck.onpointercancel = deck.onlostpointercapture = finish;
load(0);
schedule();

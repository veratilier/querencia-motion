const stage = document.querySelector('canvas');
const dark = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let position = 0, drag = null;
function update() {
  window.setMoonStage(position, !document.hidden, dark.matches, drag !== null, reduced.matches);
}
stage.onpointerdown = event => {
  if (event.button !== 0 || drag) return;
  drag = {id:event.pointerId, x:event.clientX, start:position};
  stage.setPointerCapture(event.pointerId);
  update();
};
stage.onpointermove = event => {
  if (drag?.id !== event.pointerId) return;
  position = drag.start + (drag.x - event.clientX) / Math.min(130,stage.clientWidth / 3);
  update();
};
stage.onlostpointercapture = () => { drag = null; update(); };
stage.onkeydown = event => {
  if (!['ArrowRight','ArrowLeft'].includes(event.key)) return;
  event.preventDefault();
  position += event.key === 'ArrowRight' ? 1 : -1;
  update();
};
document.addEventListener('visibilitychange', update);
for (const m of [dark,reduced]) m.addEventListener('change', update);
update();

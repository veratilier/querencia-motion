const paper = document.createElement('canvas');
paper.width = 440;
paper.height = 720;
const ink = paper.getContext('2d');
ink.fillStyle = '#fbf5e7';
ink.fillRect(0,0,440,720);
ink.lineWidth = .7;
ink.strokeStyle = '#d6d1c3';
for (let y = 92; y < 674; y += 31) {
  ink.beginPath();
  ink.moveTo(0,y);
  ink.lineTo(440,y);
  ink.stroke();
}
const face = paper.toDataURL('image/jpeg', .85).split(',')[1];
const stage = document.querySelector('main');
let staticBook;
let serial = 0, playing = false, reverseNext = false, pointer = null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
window.journalOpenSpread = true;
window.webkit = {messageHandlers:{journalTurn:{postMessage({event,id}) {
  if (id===serial && event==='done') {playing=false; rest();}
}}}};
function leafWidth() {return stage.clientWidth/2 - Math.min(20,stage.clientWidth*.09);}
function rest() {
  if (!book || playing) return;
  book.resize(stage.clientWidth,stage.clientHeight,leafWidth(),stage.clientHeight,Math.min(devicePixelRatio,1.45));
  book.render({left:0,right:0,focus:0,zoom:1});
}
function flip(reverse=reverseNext,opening=false) {
  if (playing) return;
  if (staticBook) {
    staticBook.dispose?.();
    stage.replaceChildren();
    book=undefined;
    staticBook=undefined;
  }
  playing=true;
  reverseNext=!reverse;
  const pair=[face,face];
  window.playTurn({id:++serial,opening,reverse,side:0,leafWidth:leafWidth(),pages:Array.from({length:opening?1:5},()=>pair)});
}
stage.onpointerdown = e => {
  if (e.button!==0 || pointer) return;
  pointer={id:e.pointerId,x:e.clientX};stage.setPointerCapture(e.pointerId);
};
stage.onpointerup = e => {
  if (pointer?.id!==e.pointerId) return;
  const dx=e.clientX-pointer.x;
  pointer=null;
  flip(Math.abs(dx)>18 ? dx>0 : reverseNext);
};
stage.onlostpointercapture=()=>{pointer=null;};
stage.onkeydown=e=>{
  if(!['Enter',' ','ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();
  flip(e.key==='ArrowLeft'?true:e.key==='ArrowRight'?false:reverseNext);
};
new ResizeObserver(rest).observe(stage);
if (reduced.matches) {
  try { book=buildDiaryBook(stage,()=>paper,7); }
  catch { book=buildPaperCanvas(stage,()=>paper); }
  rest();
  staticBook=book;
} else flip(false,true);

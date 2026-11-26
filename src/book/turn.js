const mount = document.querySelector('main');
const notify = (event, id) => window.webkit.messageHandlers.journalTurn.postMessage({event, id});
const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t*t*(3-2*t); };
const mix = (a,b,t) => a+(b-a)*t;
let book, spreads = [], currentID;
window.stopTurn = function () {
  currentID = undefined;
  mount.style.visibility = 'hidden';
};

function loadFace(encoded) {
  const image = new Image();
  image.src = 'data:image/jpeg;base64,' + encoded;
  return image.decode().then(() => image);
}

window.playTurn = async function ({id, opening, reverse, side, pages, leafWidth}) {
  currentID = id;
  try {
    const decoded = await Promise.all(pages.map(pair => Promise.all(pair.map(loadFace))));
    if (id !== currentID) return;
    spreads = decoded;
    const sheet = (day, page) => spreads[day][page];
    const usePaperCanvas = () => {
      book?.dispose?.();
      mount.replaceChildren();
      book = buildPaperCanvas(mount,sheet);
    };
    if (!book) {
      try { book = buildDiaryBook(mount,sheet,7); } catch { usePaperCanvas(); }
    }
    let w = mount.clientWidth, h = mount.clientHeight;
    if (w < 1 || h < 1) throw Error('Missing journal bounds');
    let wide, leaf;
    const gutter = window.journalOpenSpread ? 36 : w - leafWidth;
    const resize = () => {
      w = mount.clientWidth; h = mount.clientHeight;
      wide = !!window.journalOpenSpread;
      leaf = Math.max(1,wide ? w/2-Math.min(20,w*.09) : w-gutter);
      book.resize(w,h,leaf,h,Math.min(devicePixelRatio,1.45));
    };
    try { resize(); book.loadSpreads(spreads.length); }
    catch { usePaperCanvas(); resize(); }
    mount.style.visibility = 'visible';

    const count = opening ? 3 : spreads.length - 1;
    const from = reverse ? count : 0, direction = reverse ? -1 : 1;
    const length = opening ? 2.8 : 1.3+(count-1)*.20;
    let elapsed = 0, previous;
    function frame(now) {
      if (id !== currentID) return;
      try {
        if (mount.clientWidth!==w || mount.clientHeight!==h || !!window.journalOpenSpread!==wide) resize();
        const rest = wide ? 1 : .96;
        const fit = wide ? .87 : Math.min(.51,(w-26)/(2.08*leaf));
        const landing = wide ? 0 : book.focus(0);
        const first=previous===undefined;
        if (!first) elapsed+=Math.min(.05,Math.max(0,(now-previous)/1000));
        previous=now;
        const t=elapsed;
        let pose;
        if (opening) {
          const open=smooth((t-.22)/.77), land=smooth((t-2.25)/.55);
          const turns=Array.from({length:count},(_,j)=>({
            p:smooth((t-1.03-j*.21)/.74), a:0, b:0, title:j===0
          })).filter(v=>v.p>0 && v.p<1);
          pose={left:0,right:0,turns,opening:open,showCover:t<1.03,frontispiece:t<=1.03,
            zoom:mix(mix(.66,fit,open),rest,land),focus:mix(.5*(1-open),landing,land)};
        } else {
          const pull=smooth(t/.42)*(1-smooth((t-length+.55)/.55));
          const turns=Array.from({length:count},(_,j)=>{
            const a=from+j*direction,b=a+direction,q=smooth((t-.30-j*.20)/(j===count-1?.72:.60));
            return {q,p:reverse?1-q:q,a:Math.min(a,b),b:Math.max(a,b)};
          });
          const done=from+direction*turns.filter(v=>v.q===1).length;
          const started=from+direction*turns.filter(v=>v.q>0).length;
          pose={left:reverse?started:done,right:reverse?done:started,
            zoom:mix(rest,fit,pull),focus:mix(wide ? 0 : book.focus(side),landing,smooth((t-.38)/.5))*(1-pull),
            progress:6*(from+direction*turns.reduce((v,o)=>v+o.q,0))/count,
            turns:turns.filter(v=>v.q>0 && v.q<1)};
        }
        try {
          book.render(pose);
          if (first && book.hasPaper && !book.hasPaper()) throw Error('Empty book surface');
        } catch {
          usePaperCanvas(); resize(); book.render(pose);
        }
        if (first) {
          if (opening && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            mount.animate([{opacity: 0}, {opacity: 1}], {duration: 160, easing: 'ease-out'});
          }
          notify('show',id);
        }
        if (t<length) requestAnimationFrame(frame);
        else notify('done',id);
      } catch { notify('done',id); }
    }
    frame(performance.now());
  } catch { notify('done',id); }
};

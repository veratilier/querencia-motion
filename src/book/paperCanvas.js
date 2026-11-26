// Project the two boards and each curved sheet onto the same reading plane.
// This path also works in WebKit windows without a working WebGL surface.
export function buildPaperCanvas(mount, getSheet) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  mount.append(canvas);
  const ctx = canvas.getContext('2d');
  const cover = document.createElement('canvas'), title = document.createElement('canvas');
  const liner = document.createElement('canvas');
  liner.width = 96; liner.height = 96;
  const lining = liner.getContext('2d');
  lining.fillStyle = '#dfd9c9'; lining.fillRect(0,0,96,96);
  let width, height, leaf, ratio;

  function drawStock(surface, jacket) {
    surface.width = 480;
    surface.height = Math.round(480 * height / leaf);
    const g = surface.getContext('2d'), w = surface.width, h = surface.height;
    g.fillStyle = jacket ? '#616259' : '#f7f1e1';
    g.fillRect(0, 0, w, h);
    if (jacket) {
      g.fillStyle = '#f2ebdc0d';
      for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
      g.fillStyle = '#33332e20';
      for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h);
      g.strokeStyle = '#d5c7a18a';
      for (const inset of [20, 24]) g.strokeRect(inset, inset, w - 2*inset, h - 2*inset);
    }
    g.textAlign = 'center';
    g.fillStyle = jacket ? '#ede1c3' : '#705744';
    g.font = 'italic 50px Georgia';
    g.fillText('Diary', w/2, h*.42);
    g.font = '14px Georgia';
    g.fillText('Q U E R E N C I A', w/2, h*.42 + 40);
  }

  function resize(w, h, l, lh, dpr) {
    width = w; height = h; leaf = l; ratio = dpr;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    drawStock(cover, true); drawStock(title, false);
  }

  function render({left, right, focus, zoom, turns, progress=0, opening=1, showCover=false, frontispiece=false}) {
    const w = zoom * leaf, h = zoom * height;
    const x = width/2 - focus*w, y = (height-h)/2;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(x, y);
    function stack(side, image, fraction) {
      const start = side < 0 ? -w : 0;
      const depth = Math.max(2, w*(.009+.014*fraction));
      ctx.save();
      ctx.shadowColor = '#201a1948'; ctx.shadowBlur = 5*ratio; ctx.shadowOffsetY = 2*ratio;
      ctx.fillStyle = '#66655d';
      ctx.fillRect(start-1, 0, w+2, h+depth+1.5);
      ctx.restore();
      ctx.fillStyle = '#d9d0bb'; ctx.fillRect(start, h-1, w, depth+1);
      ctx.fillStyle = '#8e867e60';
      for (let z=1; z<depth; z+=2) ctx.fillRect(start,h+z,w,.6);
      ctx.drawImage(image, start, 0, w, h);
      const shadow = ctx.createLinearGradient(0,0,side*w*.05,0);
      shadow.addColorStop(0,'#221b1c38'); shadow.addColorStop(1,'#221b1c00');
      ctx.fillStyle=shadow; ctx.fillRect(side<0 ? -w*.05 : 0,0,w*.05,h);
    }

    function flip(p, front, back, rigid=false) {
      const angle=p*Math.PI, rise=Math.sin(angle);
      const strips=rigid ? 24 : 48;
      let lastX=0, lastZ=0;
      for(let i=0;i<strips;i++) {
        const u=(i+.5)/strips;
        const tilt=angle+(rigid ? 0 : Math.min(rise,angle/1.5,(Math.PI-angle)/1.5)*(1.4-2.8*u));
        const nextX=lastX+w*Math.cos(tilt)/strips, nextZ=lastZ+w*Math.sin(tilt)/strips;
        const face=nextX>=lastX ? front : back;
        const top=-lastZ*.28, bottom=h+lastZ*.07;
        const nextTop=-nextZ*.28;
        const dx=nextX-lastX;
        if(Math.abs(dx)>.01) {
          const sw=face.width/strips, sy=face.height;
          ctx.save();
          // A half-pixel overlap hides raster seams between neighboring strips.
          const overlap=Math.min(.45,Math.abs(dx)/2);
          const sx=dx>=0 ? i*sw : (strips-i-1)*sw;
          ctx.transform(1,(nextTop-top)/dx,0,1,dx>=0?lastX:nextX,dx>=0?top:nextTop);
          const destWidth=Math.abs(dx)+overlap, destHeight=bottom-top;
          ctx.drawImage(face,sx,0,sw,sy,0,0,destWidth,destHeight);
          const shade=rise*(.08+.20*(1-Math.abs(Math.cos(tilt))));
          ctx.fillStyle='rgba(34,26,23,'+shade+')';
          ctx.fillRect(0,0,destWidth,destHeight);
          ctx.restore();
        }
        lastX=nextX; lastZ=nextZ;
      }
    }
    if (!showCover || opening>.98) stack(-1,getSheet(left,0),.22+.09*progress);
    stack(1,frontispiece ? title : getSheet(right,1),.78-.09*progress);
    if (showCover) flip(opening,cover,liner,true);
    for (const turn of turns) flip(turn.p,turn.title ? title : getSheet(turn.a,1),getSheet(turn.b,0));
    ctx.restore();
  }
  return {resize, render, loadSpreads() {}, focus:side=>(width/leaf)*(side-.5)*(1-32/width)};
}

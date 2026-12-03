// Same 44 × 130 design space and fixed bearing as the native tonearm.
export function drawTonearm(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.scale(3, 3);
  const brass = ctx.createLinearGradient(10, 0, 32, 0);
  ['#57402a', '#bd9362', '#f4dfab', '#896440', '#392a20'].forEach((c,i)=>brass.addColorStop(i/4,c));
  const circle=(x,y,r,fill)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
  };
  circle(22,25,12,brass);circle(22,25,9,'#574433');
  const tube=new Path2D('M22 9 L22 32 C22 45 30 49 28 62 C27 78 10 81 11 101');
  ctx.lineCap='round';
  for(const [width,stroke] of [[6,'#4c3323'],[4.7,brass],[1,'#f2d6a2']]){
    ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(tube);
  }
  ctx.fillStyle=brass;ctx.fillRect(15,3,14,17);
  ctx.fillStyle='#5d4535';for(let y=5;y<18;y+=4)ctx.fillRect(15,y,14,1.4);
  circle(22,25,7,brass);circle(22,25,3,'#574535');
  ctx.translate(11,101);ctx.rotate(Math.PI/10);
  ctx.fillStyle='#cabda3';ctx.fill(new Path2D('M-2 7 L-3 19 L2 7 Z'));
  circle(0,0,10,brass);circle(0,0,7,'#483a30');
  ctx.fillStyle=brass;for(let j=0;j<8;j++){ctx.rotate(Math.PI/4);ctx.fillRect(-.8,-6,1.6,3.5)}
  circle(0,0,2,'#e5cc9f');
}

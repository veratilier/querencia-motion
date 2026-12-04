import samples from './cards.json';
import snow from './art/snow.webp';
import rain from './art/rain.webp';
import moon from './art/moon.webp';
import {providers} from './finder.mjs';
import {setupFinder} from './search.js';

const art = {snow, rain, moon};
const $ = s => document.querySelector(s);
let local;
try { local = JSON.parse(localStorage.getItem('querencia-motion.hitokoto.v1')); } catch {}
local ??= {added:[], saved:{}, notes:{}};
function persist() { try { localStorage.setItem('querencia-motion.hitokoto.v1',JSON.stringify(local)); } catch {} }
const cards = [...local.added, ...samples].sort((a,b)=>b.day.localeCompare(a.day));
const track = $('.track'), reduced = matchMedia('(prefers-reduced-motion:reduce)');
let current = 0, editing, frame = 0;
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}
function link(text,url) {
  const n = el('a','',text); n.href=url; n.target='_blank'; n.rel='noopener'; return n;
}
function paint() {
  frame = 0;
  const center = track.clientWidth / 2;
  let nearest = Infinity;
  [...track.children].forEach((item,i) => {
    const {left,width} = item.getBoundingClientRect();
    const distance = Math.abs(left + width/2 - center);
    item.lastElementChild.style.transform = 'scale(' + (1-(reduced.matches?0:.055)*Math.min(1,distance/(width+36))) + ')';
    if (distance < nearest) { nearest=distance; current=i; }
  });
  $('#position').textContent = (current+1)+' / '+cards.length;
  $('#prev').disabled=current===0; $('#next').disabled=current===cards.length-1;
}
function schedule(){ if (!frame) frame=requestAnimationFrame(paint); }
function go(index, animate=true){
  const item=track.children[index]; if(!item)return;
  track.scrollTo({left:track.scrollLeft+item.getBoundingClientRect().left+(item.offsetWidth-track.clientWidth)/2,behavior:animate&&!reduced.matches?'smooth':'instant'});
  schedule();
}
function render(){
  track.replaceChildren();
  cards.forEach((data,i) => {
    const item=el('div','item'), card=el('article','card');
    if (!i || data.day!==cards[i-1].day) item.append(el('span','date',data.day.replaceAll('-','\n/\n')));
    const cover=el('img','cover'); cover.src=art[data.cover]??data.cover; cover.alt=data.credit;
    const body=el('div','reading'), source=el('p','source'), meta=el('div','meta');
    if(data.sourceURL)source.append(link('— '+data.source+' —',data.sourceURL)); else source.textContent='— '+data.source+' —';
    meta.append('#'+data.category+(providers[data.provider]?' · '+providers[data.provider]:''),el('br'),link('配图 · '+(data.licence??'CC0'),data.artURL));
    body.append(el('blockquote','',data.text),source,meta);
    const actions=el('div','actions'), save=el('button'), notes=el('button','','笔记'), share=el('button','','分享');
    function mark(){save.textContent=local.saved[data.id]?'已收藏':'收藏';save.setAttribute('aria-pressed',String(Boolean(local.saved[data.id])));}
    mark();save.onclick=()=>{local.saved[data.id]=!local.saved[data.id];persist();mark();};
    notes.onclick=()=>{editing=data.id;$('#note').value=local.notes[editing]??'';$('#notes').showModal();};
    share.onclick=async()=>{const text=data.text+'\n— '+data.source+(data.sourceURL?'\n'+data.sourceURL:'');
      try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);share.textContent='已复制';}}
      catch(error){if(error.name!=='AbortError')window.prompt('复制摘句',text);}};
    actions.append(save,notes,share);card.append(cover,body,actions);item.append(card);track.append(item);
  });schedule();
}
$('#noteForm').onsubmit=e=>{e.preventDefault();local.notes[editing]=$('#note').value;persist();$('#notes').close();};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#prev').onclick=()=>go(current-1);$('#next').onclick=()=>go(current+1);
track.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(current+(e.key==='ArrowRight'?1:-1));}};
track.addEventListener('scroll',schedule,{passive:true});new ResizeObserver(schedule).observe(track);reduced.addEventListener('change',schedule);
setupFinder(cards, card=>{cards.unshift(card);local.added.unshift(card);persist();render();go(0,false);});
render();

import {genres,providers,searchWorks,readWork,excerpts,findImages,makeCard} from './finder.mjs';

export function setupFinder(recent, add) {
  const $=id=>document.getElementById(id), dialog=$('finder'), status=$('status');
  let pending, work, image;
  const manual=$('results'), editor=$('selection');
  function option(select,value,label){select.add(new Option(label,value));}
  option($('provider'),'all','跨来源搜索');
  for(const [id,name] of Object.entries(providers))option($('provider'),id,name);
  for(const name of Object.keys(genres))option($('genre'),name,name);
  function reset(){pending?.abort();manual.replaceChildren();editor.hidden=true;status.textContent='';work=null;image=null;}
  function seed() {
    reset();
    const id=$('provider').value;
    const english = {
      '散文':[['Walden','forest lake']], '哲学':[['On Liberty','open sea']],
      '诗歌':[['Poems','night sky']], '小说':[['The Secret Garden','garden gate']],
      '轻文学':[['A Room with a View','Florence landscape']]
    }[$('genre').value];
    const pairs=id==='all'?[...genres[$('genre').value], ...english]:id==='ebooks'||id==='en'?english:
      id==='anthology'?[['幽梦影','moon landscape'],['关雎','river bird']]:genres[$('genre').value];
    const [q,picture]=pairs[Math.floor(Math.random()*pairs.length)];
    $('query').value=q;$('imageQuery').value=picture;
  }
  function button(text,action){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;return b;}
  async function run(action) {
    pending?.abort();const controller=new AbortController();pending=controller;
    const timer=setTimeout(()=>controller.abort(new Error('查询超时，请重试或切换书库。')),35000);
    try{await action(controller.signal);}catch(e){if(pending===controller && dialog.open)status.textContent=e.message;}
    finally{clearTimeout(timer);}
  }
  function commit(sentence){
    add(makeCard(work,sentence,image,$('genre').value,recent));dialog.close();seed();
  }
  async function choose(hit,automatic,signal) {
    editor.hidden=true;status.textContent='正在读取《'+hit.title+'》…';
    const selected=await readWork(hit,signal);
    const lines=excerpts(selected).filter(s=>!recent.some(c=>c.text===s));
    if(!lines.length)throw new Error('这部作品没有合适的新句子，请换一本。');
    status.textContent='正在 Commons 核对配图许可…';
    const images=(await findImages($('imageQuery').value.trim(),signal)).filter(img=>!recent.some(c=>c.artURL===img.artURL));
    signal.throwIfAborted();
    if(!images.length)throw new Error('未找到可用的新配图，请换一个配图关键词，再点作品。');
    work=selected;image=images[0];
    if(automatic){commit(lines[Math.floor(Math.random()*Math.min(lines.length,20))]);return;}
    manual.replaceChildren();
    for(const s of lines.slice(0,8))manual.append(button(s,()=>{$('sentence').value=s;}));
    $('sentence').value=lines[0];$('origin').href=work.sourceURL;$('images').replaceChildren();
    for(const img of images.slice(0,6)){
      const b=button('',()=>{image=img;for(const n of $('images').children)n.setAttribute('aria-pressed',String(n===b));});
      b.setAttribute('aria-pressed',String(img===image));b.setAttribute('aria-label',img.credit);
      const thumb=document.createElement('img');thumb.src=img.cover;thumb.alt=img.credit;b.append(thumb);$('images').append(b);
    }
    status.textContent=providers[hit.provider]+' · 选择原句，也可以在下方截取更短的一段。';editor.hidden=false;
  }
  async function search(automatic,signal){
    editor.hidden=true;manual.replaceChildren();status.textContent='正在检索书库…';
    const {hits,failed}=await searchWorks($('query').value,$('provider').value,signal);
    signal.throwIfAborted();
    const available=hits.filter(h=>!automatic||!recent.some(c=>c.provider===h.provider&&c.source===h.title));
    if(!available.length)throw new Error('没有找到新的匹配作品。试试书名或作者的原文拼写。'+(failed.length?'部分书库暂不可用。':''));
    status.textContent='选择作品，读取原文。'+(failed.length?'暂不可用：'+failed.map(id=>providers[id]).join('、'):'');
    for(const hit of available)manual.append(button(providers[hit.provider]+' · '+hit.title,()=>run(sig=>choose(hit,false,sig))));
    if(automatic){
      let error;
      for(const hit of available.slice(0,3)){
        try{await choose(hit,true,signal);return;}catch(e){signal.throwIfAborted();error=e;}
      }
      throw error;
    }
  }
  $('collect').onclick=()=>{try{commit($('sentence').value);}catch(e){status.textContent=e.message;}};
  $('provider').onchange=seed;$('genre').onchange=seed;
  $('query').oninput=reset;$('imageQuery').oninput=reset;
  $('find').onclick=()=>{dialog.showModal();};
  $('search').onsubmit=e=>{e.preventDefault();run(signal=>search(false,signal));};
  $('discover').onclick=()=>{if($('search').reportValidity())run(signal=>search(true,signal));};
  dialog.onclose=reset;seed();
}

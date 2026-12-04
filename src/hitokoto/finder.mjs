// Shared by the static demo and the optional local curator.
export const genres = {
  '散文': [['背影', 'railway station'], ['荷塘月色', 'lotus pond']],
  '诗歌': [['雨巷', 'rain street'], ['再別康橋', 'willow river']],
  '哲学': [['人生觀', 'mountain trail'], ['論自由', 'open sea']],
  '轻文学': [['故都的秋', 'autumn garden'], ['春風', 'spring landscape']],
  '小说': [['故鄉 魯迅', 'village'], ['社戲', 'river boat']]
};

async function request(host, fields, signal) {
  const params = new URLSearchParams({format:'json', formatversion:'2', origin:'*', ...fields});
  const response = await fetch('https://' + host + '/w/api.php?' + params, {signal});
  if (!response.ok) throw new Error('来源暂时无法访问（HTTP ' + response.status + '），请重试。');
  let data;
  try { data = await response.json(); } catch { throw new Error('书库暂时限制了请求，请稍后重试。'); }
  if (data.error) throw new Error(data.error.info || '来源查询失败');
  return data;
}

function plain(html) {
  const entities = {nbsp:' ', amp:'&', lt:'<', gt:'>', quot:'"', apos:"'"};
  return html.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '').replace(/<br\s*\/?\s*>/gi,'\n')
    .replace(/<[^>]*>/g,'').replace(/&(nbsp|amp|lt|gt|quot|apos|#x[0-9a-f]+|#\d+);/gi, (match, key) => {
      if (key[0] !== '#') return entities[key.toLowerCase()] ?? match;
      const n = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2),16) : Number(key.slice(1));
      return n <= 0x10ffff ? String.fromCodePoint(n) : match;
    }).replace(/[\u200b\ufeff]/g,'').trim();
}

async function searchWiki(host, query, signal) {
  const data = await request(host, {action:'query', list:'search', srsearch:query, srnamespace:'0', srlimit:'8', srprop:'snippet'}, signal);
  return (data.query?.search ?? []).map(hit => ({title:hit.title, snippet:plain(hit.snippet)}));
}

async function readWiki(host, title, signal) {
  const data = await request(host, {action:'parse', page:title, redirects:'1', prop:'text|properties|categories'}, signal);
  const page = data.parse;
  if ('disambiguation' in (page.properties ?? {}) || page.categories?.some(c => /disambiguation|versions[_ ]pages|消[歧岐義义]|多版本/i.test(c.category))) {
    throw new Error('这是索引页，请选具体作品或版本。');
  }
  const body = page.text.replace(/<div\b[^>]*class="[^"]*(?:wst-header-notes-content|headertemplate|licensetpl)[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');
  const html = body.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi,'')
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
  const paragraphs = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(match => plain(match[1]))
    .filter(text => text.length >= 10 && !/Creative Commons|public domain|copyright|Wikisource|disambiguation page|different versions of|維基文庫|维基文库|版权协议|版權協議|公有領域|公有领域/i.test(text));
  return {title:data.parse.title, sourceURL:'https://' + host + '/wiki/' + encodeURIComponent(data.parse.title.replaceAll(' ','_')), paragraphs};
}

export function excerpts(work) {
  const segmenter = new Intl.Segmenter(work.language || 'zh', {granularity:'sentence'});
  return [...new Set(work.paragraphs.flatMap(p => p.split('\n').flatMap(line =>
    [...segmenter.segment(line)].map(part => part.segment.trim())))
    .filter(s => s.length >= 8 && s.length <= (work.language === 'en' ? 280 : 140))
    .filter(s => work.language !== 'en' || (s.split(/\s+/).length >= 5 && /[a-z]/.test(s))))];
}

export async function findImages(words, signal) {
  const data = await request('commons.wikimedia.org', {action:'query', generator:'search', gsrsearch:words + ' public domain filetype:bitmap',
    gsrnamespace:'6', gsrlimit:'30', prop:'imageinfo', iiprop:'url|mime|extmetadata', iiurlwidth:'960',
    iiextmetadatafilter:'LicenseShortName'}, signal);
  return (data.query?.pages ?? []).sort((a,b)=>a.index-b.index).flatMap(page => {
    const image = page.imageinfo?.[0], licence = image?.extmetadata?.LicenseShortName?.value ?? '';
    if (!/^(?:Public domain|CC0)(?:\s|$)/i.test(licence) || !/^image\/(jpeg|png|webp)$/.test(image?.mime)
      || !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(image?.thumburl) || !image?.descriptionurl?.startsWith('https://commons.wikimedia.org/')) return [];
    return [{cover:image.thumburl, credit:page.title.slice(5).replaceAll('_',' '), artURL:image.descriptionurl, licence}];
  });
}

export function makeCard(work, sentence, image, category, recent = [], day = new Date().toLocaleDateString('sv-SE')) {
  const text = sentence.trim();
  if (!text || !work.paragraphs.some(p => p.includes(text))) throw new Error('摘句必须逐字出现在所选原文中。');
  if (!image || !image.artURL || !image.licence) throw new Error('请选一张有出处的配图。');
  if (recent.some(c => c.text === text || c.artURL === image.artURL)) throw new Error('这句话或这张配图已经收录，请换一条。');
  return {id:crypto.randomUUID(), day, text, source:work.title, sourceURL:work.sourceURL, provider:work.provider, category, ...image};
}

export const providers = {zh:'中文维基文库', en:'英文维基文库', anthology:'中华古籍选集', ebooks:'Standard Ebooks'};
const archive = 'chinese-poetry/chinese-poetry';
const revision = 'b8594f81a89752241442f2ce267d6f66f96704ee';
const collections = [['幽梦影','张潮','幽梦影/youmengying.json'],['诗经','','诗经/shijing.json']];
const collectionCache = new Map();
async function get(url, signal, format) {
  const r = await fetch(url,{signal});
  if (!r.ok) throw new Error('书库暂时无法访问（HTTP '+r.status+'）');
  return format === 'json' ? r.json() : r.text();
}
async function searchAnthology(query, signal) {
  const batches = await Promise.all(collections.map(async ([book,author,path]) => {
    if (!collectionCache.has(path)) collectionCache.set(path, await get('https://raw.githubusercontent.com/'+archive+'/'+revision+'/'+path,signal,'json'));
    const hits = [];
    for (const [i,entry] of collectionCache.get(path).entries()) {
      const title = book+' · '+(entry.title || '第'+(i+1)+'则');
      const paragraphs = [entry.content].flat();
      if (![title,author,...paragraphs].some(v=>v.includes(query))) continue;
      hits.push({title, snippet:paragraphs[0].slice(0,90), paragraphs, sourceURL:'https://github.com/'+archive+'/blob/'+revision+'/'+path});
      if (hits.length === 5) break;
    }
    return hits;
  }));
  return batches.flat();
}
async function searchEditions(query,signal) {
  const params = new URLSearchParams({q:'org:standardebooks '+query.replace(/[^\p{L}\p{N} -]/gu,' '),per_page:'6'});
  const data = await get('https://api.github.com/search/repositories?'+params,signal,'json');
  return data.items.filter(item=>item.owner.login==='standardebooks' && item.name.includes('_')).map(item=>({
    title:item.name.split('_').slice(1).join(' · ').replaceAll('-',' '), snippet:item.description??'', repo:item.full_name, branch:item.default_branch
  }));
}
function attribute(tag,key) { return tag.match(new RegExp('\\s'+key+'="([^"]+)"'))?.[1]; }
async function readEdition(hit,signal) {
  const root='https://raw.githubusercontent.com/'+hit.repo+'/'+encodeURIComponent(hit.branch)+'/src/epub/';
  const manifest=await get(root+'content.opf',signal);
  const items=new Map([...manifest.matchAll(/<item\s[^>]+>/g)].map(([tag])=>[attribute(tag,'id'),attribute(tag,'href')]));
  const chapters=[...manifest.matchAll(/<itemref\s[^>]+>/g)].map(([tag])=>items.get(attribute(tag,'idref')))
    .filter(path=>/^text\/[\w.-]+\.xhtml$/.test(path) && !/(titlepage|imprint|copyright|colophon|dedication|endnotes|illustrations|halftitle)/.test(path));
  const title=plain(manifest.match(/<dc:title\b[^>]*>([^<]+)</)?.[1]??hit.title);
  const bookURL=manifest.match(/<dc:identifier[^>]*>(https:\/\/standardebooks\.org\/ebooks\/[\w/-]+)</)?.[1];
  for (const path of chapters.slice(0,5)) {
    const html=await get(root+path,signal);
    const paragraphs=[...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(m=>plain(m[1]).replace(/\s+/g,' ')).filter(p=>p.length>20);
    if(paragraphs.length) return {title, paragraphs, sourceURL:bookURL?bookURL+'/text/'+path.slice(5,-6):'https://github.com/'+hit.repo+'/blob/'+hit.branch+'/src/epub/'+path};
  }
  throw new Error('选中的版本缺少可读的开篇段落。');
}

export async function searchWorks(query, provider='all', signal) {
  query=query.trim();
  if(!query||query.length>80)throw new Error('请输入 1 到 80 个字符。');
  const ids=provider==='all'?Object.keys(providers):[provider];
  const results=await Promise.allSettled(ids.map(async id=>{
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel();
    else signal?.addEventListener('abort', cancel, {once:true});
    const timer = setTimeout(cancel, 10000);
    try {
      const hits=id==='anthology'?await searchAnthology(query,controller.signal):id==='ebooks'?await searchEditions(query,controller.signal):
        await searchWiki(id+'.wikisource.org',query,controller.signal);
      return hits.map(hit=>({...hit,provider:id}));
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); }
  }));
  const failed=ids.filter((_,i)=>results[i].status==='rejected');
  if(failed.length===ids.length)throw new Error('所选书库暂时无法访问，请重试。');
  const lists=results.map(r=>r.status==='fulfilled'?r.value:[]);
  const hits=[];
  for(let i=0;i<Math.max(0,...lists.map(l=>l.length));i++)for(const list of lists)if(list[i])hits.push(list[i]);
  return {hits,failed};
}
export async function readWork(hit,signal) {
  const work=hit.provider==='anthology'?hit:hit.provider==='ebooks'?await readEdition(hit,signal):await readWiki(hit.provider+'.wikisource.org',hit.title,signal);
  return {...work,provider:hit.provider,language:['ebooks','en'].includes(hit.provider)?'en':'zh'};
}

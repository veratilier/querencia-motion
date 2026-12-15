import {build} from 'esbuild';
import {mkdir, readFile, writeFile} from 'node:fs/promises';

const license = await readFile('THREE-LICENSE.txt', 'utf8');
const transparent = "if (new URLSearchParams(location.search).get('background') === 'transparent') document.documentElement.dataset.transparent = '';";

async function bundle(entryPoint, target) {
  const result = await build({entryPoints:[entryPoint], bundle:true, minify:true, platform:'browser', loader:{'.webp':'dataurl'}, target, write:false});
  return result.outputFiles[0].text;
}
async function page(name, output, engine, others, notice = license) {
  const template = await readFile('src/'+name+'/page.html', 'utf8');
  const extras = await Promise.all(others.map(file=>readFile('src/'+name+'/'+file, 'utf8')));
  const scripts = [transparent,engine,...extras].map(source=>'<script>\n'+source.replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n');
  await writeFile(output, template.replace('<!-- LICENSE -->', ()=>'<!--\n'+notice+'\n-->')
    .replace('<!-- SCRIPTS -->', ()=>scripts));
}
await mkdir('moon',{recursive:true});
await mkdir('book',{recursive:true});
await page('moon', 'moon/index.html', await bundle('src/moon/scene.js', 'safari17'), ['interaction.js']);
await page('book', 'book/index.html', await bundle('src/book/book.js', 'esnext'), ['turn.js','interaction.js']);
await mkdir('record-player',{recursive:true});
await page('record-player', 'record-player/index.html', await bundle('src/record-player/player.js', 'safari17'), []);
await mkdir('disc-cases',{recursive:true});
await page('disc-cases', 'disc-cases/index.html', await bundle('src/disc-cases/cases.js', 'safari17'), []);
await mkdir('hitokoto',{recursive:true});
const hitokotoLicense = await readFile('src/hitokoto/LICENSE','utf8');
await page('hitokoto', 'hitokoto/index.html', await bundle('src/hitokoto/carousel.js','safari17'), [], hitokotoLicense);
await mkdir('vault-wings',{recursive:true});
await page('vault-wings', 'vault-wings/index.html', await bundle('src/vault-wings/interaction.js','safari17'), [], 'Vault Wings · Querencia Motion');

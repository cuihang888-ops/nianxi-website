import {build} from 'esbuild';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const demo = new URL('../demos/ruili-home-component/',import.meta.url);
const output = new URL('../reports/ruili-home-component/',import.meta.url);
const result = await build({
  entryPoints:[fileURLToPath(new URL('app.js',demo))],
  bundle:true,
  format:'iife',
  platform:'browser',
  target:'es2022',
  minify:true,
  write:false,
});
const template = await readFile(new URL('index.html',demo),'utf8');
const scriptTag = '<script src="./app.js"></script>';
if (!template.includes(scriptTag)) throw new Error('Missing RuiLi home preview entry script');
const javascript = result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html = template.replace(scriptTag,() => '<script>\n'+javascript+'\n</script>');
await mkdir(output,{recursive:true});
const entry = new URL('index.html',output);
await writeFile(entry,html);
console.log(fileURLToPath(entry));

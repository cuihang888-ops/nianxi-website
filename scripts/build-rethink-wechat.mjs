import {build} from 'esbuild';
import {mkdir,readFile,realpath,readdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=await realpath(fileURLToPath(new URL('../',import.meta.url)));
const preview=process.argv.includes('--reset-preview');
const target=path.join(root,'dist',preview?'wechat-rethink-reset':'wechat-rethink');
const demo=path.join(root,'demos','anheli-rethink');
if(process.platform==='win32'&&!/^D:/i.test(root))throw new Error('Build outside D:');
const source=process.env.WECHAT_PROJECT_ROOT||path.join(root,'wechat');
const {appid,compileType}=JSON.parse(await readFile(path.join(source,'project.config.json'),'utf8'));
if(compileType!=='game'||!/^wx[a-z0-9]{16}$/i.test(appid))throw new Error('Expected a registered WeChat game');
const config={appid,compileType,miniprogramRoot:'./',projectname:preview?'ruili-10000-reset':'ruili-trial',
  setting:{urlCheck:true,es6:false,minified:false,uploadWithSourceMap:false},packOptions:{ignore:[],include:[]}};
const bundle=await build({absWorkingDir:root,entryPoints:[path.join(demo,'wechat-entry.js')],
  bundle:true,platform:'neutral',format:'iife',target:'es2017',write:false,metafile:true,
  minify:true,legalComments:'inline',define:{__RESET_RUILI_PREVIEW__:String(preview)},
  plugins:[{name:'wechat-host',setup(b){
    b.onResolve({filter:/^\.\/browser-host\.js$/},()=>({path:path.join(demo,'wechat-host.js')}));
  }}],
});
if(Object.values(bundle.metafile.outputs).some(o=>o.imports.length))throw new Error('Unbundled import');
const files=new Map([
  ['game.js',bundle.outputFiles[0].contents],
  ['game.json',Buffer.from(JSON.stringify({deviceOrientation:'portrait',showStatusBar:false}))],
  ['project.config.json',Buffer.from(JSON.stringify(config,null,2))],
]);
const bytes=Array.from(files.values()).reduce((s,f)=>s+f.length,0);
if(bytes>4*1024*1024)throw new Error('Preview exceeds 4 MiB');
for(const folder of [path.dirname(target),target]){
  await mkdir(folder,{recursive:true});
  if(await realpath(folder)!==folder)throw new Error('Unexpected output link');
}
for(const entry of await readdir(target,{withFileTypes:true})){
  if(!entry.isFile()||!files.has(entry.name)&&entry.name!=='project.private.config.json')throw new Error('Unexpected output file: '+entry.name);
}
for(const [name,bytes] of files)await writeFile(path.join(target,name),bytes);
console.log({target,bytes,resetPreview:preview,modules:Object.keys(bundle.metafile.inputs).length});

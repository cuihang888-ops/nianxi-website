import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root=new URL('../',import.meta.url);
const demo=new URL('demos/anheli-rethink/',root);
const template=await readFile(new URL('index.html',demo),'utf8');
const marker='<script type="module" src="./scene.js"></script>';
if(!template.includes(marker))throw new Error('Missing scene entry');
const bundle=await build({absWorkingDir:fileURLToPath(root),entryPoints:['demos/anheli-rethink/scene.js'],
  bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',legalComments:'inline'});
const js=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await writeFile(new URL('play.html',demo),template.replace(marker,()=>`<script>${js}</script>`));

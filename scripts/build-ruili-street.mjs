import './build-ruili-home-component.mjs';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';

const root=new URL('../',import.meta.url),out=new URL('demos/ruili-street/bundle.js',root);
await build({entryPoints:[fileURLToPath(new URL('demos/ruili-street/app.js',root))],outfile:fileURLToPath(out),bundle:true,format:'iife',platform:'browser',target:'es2022',logLevel:'warning'});
console.log('Built demos/ruili-street/bundle.js');

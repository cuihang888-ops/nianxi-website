import {build} from 'esbuild';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildWechat} from './build-wechat.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const result=await buildWechat({entryPoint:'wechat/cozy-game.js',outputName:'wechat-cozy'});
await build({absWorkingDir:root,entryPoints:['demos/cozy-trial/app.js'],outfile:path.join(root,'demos/cozy-trial/bundle.js'),bundle:true,platform:'browser',format:'iife',target:'es2020',sourcemap:false,legalComments:'inline'});
console.log(`Built cozy trial: ${result.totalBytes} bytes; dist/wechat-cozy and demos/cozy-trial/bundle.js`);

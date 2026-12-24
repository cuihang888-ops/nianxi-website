import {buildWechat} from './build-wechat.mjs';
const report=await buildWechat({entryPoint:'wechat/street-game.js',outputName:'wechat-street'});
console.log(`Built native RuiLi street: ${report.totalBytes} bytes, ${report.modules.length} modules; dist/wechat-street`);

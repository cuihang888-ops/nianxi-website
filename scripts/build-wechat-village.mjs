import './import-muse-village.mjs';
import {buildWechat} from './build-wechat.mjs';
const report=await buildWechat({entryPoint:'wechat/village-game.js',outputName:'wechat-village'});
console.log(`Built Muse RuiLi village: ${report.totalBytes} bytes; dist/wechat-village`);

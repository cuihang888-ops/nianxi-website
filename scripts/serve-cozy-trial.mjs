import http from 'node:http';
import {readFile} from 'node:fs/promises';
const base=new URL('../demos/cozy-trial/',import.meta.url),allowed=new Map([['/','index.html'],['/index.html','index.html'],['/bundle.js','bundle.js']]);
http.createServer(async(req,res)=>{const p=req.url?.split('?')[0];if(p==='/favicon.ico'){res.writeHead(204);res.end();return;}const name=allowed.get(p);if(!name){res.writeHead(404);res.end();return;}try{const body=await readFile(new URL(name,base));res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(body);}catch{res.writeHead(503);res.end('Build the trial first.');}}).listen(4198,'127.0.0.1',()=>console.log('Cozy trial: http://127.0.0.1:4198/'));

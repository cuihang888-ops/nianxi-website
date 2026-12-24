import http from 'node:http';
import {readFile} from 'node:fs/promises';
const file=new URL('../demos/ruili-fusion/index.html',import.meta.url);
http.createServer(async(req,res)=>{
  if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return;}
  if(!['/','/index.html'].includes(req.url?.split('?')[0])){res.writeHead(404);res.end();return;}
  try{const data=await readFile(file);res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(data);}
  catch{res.writeHead(503);res.end('Preview unavailable');}
}).listen(4191,'127.0.0.1',()=>console.log('Anheli fusion trial: http://127.0.0.1:4191'));

import http from 'node:http';
import {readFile} from 'node:fs/promises';

const street = new URL('../demos/ruili-street/',import.meta.url);
const home = new URL('../reports/ruili-home-component/index.html',import.meta.url);
const routes = new Map([
  ['/',new URL('index.html',street)],
  ['/index.html',new URL('index.html',street)],
  ['/bundle.js',new URL('bundle.js',street)],
  ['/home/',home],
]);
const port = Number(process.argv[2] || 4196);
http.createServer(async (request,response) => {
  const pathname = request.url?.split('?')[0];
  if (pathname === '/favicon.ico') {response.writeHead(204).end();return;}
  const file = routes.get(pathname);
  if (!file) {response.writeHead(404).end();return;}
  try {
    const body = await readFile(file);
    const type = pathname.endsWith('.js') ? 'text/javascript' : 'text/html';
    response.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'}).end(body);
  } catch (error) {
    console.error(error.message);
    response.writeHead(503).end('Build the street and home previews first.');
  }
}).listen(port,'127.0.0.1',() => console.log('RuiLi map: http://127.0.0.1:'+port+'/'));

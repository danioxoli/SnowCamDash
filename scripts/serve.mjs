import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve(process.argv.includes('--dist') ? 'dist' : '.');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
const port=Number(process.env.PORT)||4173;
createServer(async(req,res)=>{
 try{
  let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(pathname.startsWith('/SnowCamDash/')) pathname=pathname.slice('/SnowCamDash'.length);
  if(pathname.endsWith('/')) pathname+='index.html';
  const file=resolve(root,'.'+pathname);
  if(!file.startsWith(root+sep)||pathname.split('/').some(p=>p.startsWith('.'))||!['/index.html','/assets/','/data/','/src/'].some(p=>p.endsWith('/')?pathname.startsWith(p):pathname===p)) throw new Error('Forbidden');
  if(!(await stat(file)).isFile()) throw new Error('Not found');
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(await readFile(file));
 }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`SnowCamDash: http://127.0.0.1:${port}/SnowCamDash/`));

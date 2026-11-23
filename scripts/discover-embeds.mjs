// Read-only discovery of public pages. No authentication, proxying or header bypass.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const cameras=JSON.parse(await readFile('data/cameras.json','utf8'));
const urls=process.argv[2]?JSON.parse(await readFile(process.argv[2],'utf8')):[...new Set(cameras.filter(c=>c.id.startsWith('census-')).flatMap(c=>[c.sourceUrl,c.providerCandidateUrl]).filter(Boolean))];
await mkdir('tmp/embed-discovery',{recursive:true});
const results=[];
const decode=s=>s.replace(/&amp;|&#038;/g,'&').replace(/&quot;/g,'"');
async function inspect(url){
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(25000)});
  const html=await response.text();
  const path=`tmp/embed-discovery/${createHash('sha256').update(url).digest('hex').slice(0,16)}.html`;
  await writeFile(path,html);
  const embeds=[...html.matchAll(/<iframe\b[^>]*>/gi)].map(m=>{const src=m[0].match(/(?:data-src|src)\s*=\s*["']([^"']+)["']/i);return src?{url:new URL(decode(src[1]),response.url).href,tag:m[0].slice(0,1000)}:null}).filter(Boolean);
  const links=[...new Set([...html.matchAll(/(?:href|src|data-src)\s*=\s*["']([^"']+)["']/gi)].map(m=>{try{return new URL(decode(m[1]),response.url).href}catch{return ''}}).filter(u=>/panomax|roundshot|feratel|webcam|youtube|youtu\.be|skaping/i.test(u)))];
  const result={url,finalUrl:response.url,status:response.status,xFrameOptions:response.headers.get('x-frame-options'),csp:response.headers.get('content-security-policy'),path,embeds,links};
  results.push(result);console.log(`${response.status} ${embeds.length} frames ${url}`);
 }catch(error){results.push({url,error:error.message});console.log(`ERROR ${url}: ${error.message}`);}
}
const queue=[...urls];await Promise.all(Array.from({length:4},async()=>{while(queue.length)await inspect(queue.shift());}));
await writeFile(process.argv[3]||'tmp/embed-discovery/results.json',JSON.stringify(results,null,2));
console.log(`${results.length} source pages checked`);

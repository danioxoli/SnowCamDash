// Read-only manual check, separate from deterministic tests. Never claims a camera is live.
import { readFile } from 'node:fs/promises';
const cameras=JSON.parse(await readFile(new URL('../data/cameras.json',import.meta.url),'utf8'));
let failed=false;
for(const cam of cameras){
 if(!cam.embedUrl){console.log(`${cam.id}: source link only; embed not configured`);continue;}
 const url=cam.provider==='YouTube'?`https://www.youtube.com/oembed?url=${encodeURIComponent(cam.sourceUrl)}&format=json`:cam.embedUrl;
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
  let title='Official iframe endpoint';
  if(cam.provider==='YouTube'&&response.ok)title=(await response.json()).title;
  else await response.body?.cancel();
  console.log(`${cam.id}: HTTP ${response.status} — ${title}`);
  if(!response.ok)failed=true;
 }catch(error){console.error(`${cam.id}: ${error.message}`);failed=true;}
}
console.log('HTTP/oEmbed availability is not evidence of a current live camera stream.');
if(failed)process.exitCode=1;

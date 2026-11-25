import fs from 'node:fs';
const [feedPath,registryPath]=process.argv.slice(2);
const feed=JSON.parse(fs.readFileSync(feedPath));const incoming=JSON.parse(fs.readFileSync(registryPath));
const read=p=>JSON.parse(fs.readFileSync(p));const cams=read('data/cameras.json'),reg=read('data/source-registry.json'),inputs=read('data/embed-inputs.json');
for(const e of incoming.entries)if(!reg.entries.some(c=>c.id===e.id))reg.entries.push(e);
let next=0,added=0;const results=[];
await Promise.all(Array.from({length:8},async()=>{while(next<feed.entries.length){const e=feed.entries[next++];const url=e.demo.displayUrl;let check={url,checkedAt:'2026-11-25'};try{const r=await fetch(url,{signal:AbortSignal.timeout(8000)});check={...check,status:r.status,finalUrl:r.url,xFrameOptions:r.headers.get('x-frame-options'),csp:r.headers.get('content-security-policy')};await r.body?.cancel();}catch(err){check.error=err.message;}results.push(check);
if(!cams.some(c=>c.id===e.id)){cams.push({...e,owner:e.owner||'Camera owner credited on the original source',region:e.region||e.country,type:'link',embedUrl:null,art:'alpine-1.svg',importVersion:4});added++;}
inputs.assignments[e.id]=[{url,label:e.name,kind:e.type==='image'?'image':'webcam',discoveredOn:e.sourceUrl}];inputs.checks=inputs.checks.filter(c=>c.url!==url);inputs.checks.push(check);
}}));
reg.version=4;reg.importedAt='2026-11-25';for(const [p,v] of [['data/cameras.json',cams],['data/source-registry.json',reg],['data/embed-inputs.json',inputs]])fs.writeFileSync(p,JSON.stringify(v,null,2));
fs.mkdirSync('reports/import-v4',{recursive:true});fs.writeFileSync('reports/import-v4/checks.json',JSON.stringify({added,feedCount:feed.entries.length,checks:results},null,2));console.log({added,total:cams.length});

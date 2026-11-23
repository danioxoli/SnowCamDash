import fs from 'node:fs';
const pages=[...JSON.parse(fs.readFileSync('tmp/embed-discovery/results.json')),...JSON.parse(fs.readFileSync('tmp/embed-discovery/details.json')),...JSON.parse(fs.readFileSync('tmp/embed-discovery/additional.json'))];
const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&amp;|&#038;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const known=u=>/panomax\.com|roundshot\.com|webtv\.feratel\.com|(?:app|m)\.webcam-hd\.com|skaping\.com|skylinewebcams\.com\/webcam\/|youtube(?:-nocookie)?\.com\/embed\/|liveincam\.com|streamcloud\.it\/embed\/|skiareavalchiavenna\.it\/embed\/|it-wms\.com|webcam\.myortler\.it|PanomaxWidget/.test(u)&&! /\.(?:jpg|jpeg|png|js|svg|css|ico)(?:\?|$)|\/tnm\/|live-image\./i.test(u);
const canonical=value=>{const u=new URL(value);u.hash='';u.searchParams.delete('lang');return u.href;};
const allViews=[];
for(const page of pages){
 if(!page.path||page.status!==200)continue;
 if(/\.(jpg|jpeg|png)(?:\?|$)/i.test(page.url))continue;
 const html=await Promise.race([fs.promises.readFile(page.path,'utf8'),new Promise(resolve=>setTimeout(()=>resolve(''),1000))]);
 const views=[];
 if(known(page.url)){page.views=[];continue;}
 for(const url of [...new Set([...(page.embeds||[]).map(e=>e.url),...(page.links||[]).filter(known)])]){
  if(!known(url)||new URL(url).hostname==='www.skaping.com'&&new URL(url).pathname==='/')continue;
  // Never reuse site-specific credentials or cookie-consent disabling parameters.
  if(new URL(url).searchParams.has('key'))continue;
  const tag=page.embeds?.find(e=>e.url===url)?.tag;
  const pos=tag?html.indexOf(tag):html.indexOf(url.replace(/&/g,'&amp;'));
  const before=html.slice(0,pos<0?0:pos);
  const headings=[...before.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)];
  const title=tag?.match(/title=["']([^"']+)["']/i)?.[1];
  const label=title&&!/^(iframe|webcam|video)$/i.test(title)?clean(title):clean(headings.at(-1)?.[1]||decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).at(-1)||'Panorama'));
  views.push({url,label:label.slice(0,120),kind:'webcam',discoveredOn:page.url});
 }
 if(page.url.includes('france-montagnes.com/sit/')){
  const start=html.indexOf('id="section-webcams"');
  if(start>=0)for(const m of html.slice(start).split('</ul>')[0].matchAll(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)){
   const url=m[1].replaceAll('&amp;','&').replace(/^http:/,'https:');
   if(!url.startsWith('https:'))continue;
   views.push({url,label:clean(m[2]),kind:/\.(jpg|jpeg|png)(?:\?|$)/i.test(url)?'image':known(url)?'webcam':'source-page',discoveredOn:page.url});
  }
 }
 page.views=[...new Map(views.map(v=>[v.url,v])).values()];allViews.push(...page.views);
}
const cameras=JSON.parse(fs.readFileSync('data/cameras.json'));
const assignments={};
for(const cam of cameras.filter(c=>c.id.startsWith('census-'))){
 let related=pages.filter(p=>p.url===cam.sourceUrl);
 if(cam.country==='France'){
  const n=norm(cam.location);
  const detail=pages.find(p=>p.url.includes('france-montagnes.com/sit/')&&norm(p.url.split('/sit/')[1].split('-statan')[0])===n) || pages.find(p=>{if(!p.url.includes('france-montagnes.com/sit/'))return false;const d=norm(p.url.split('/sit/')[1].split('-statan')[0]);return d.length>5&&(n.startsWith(d)||d.startsWith(n));});
  if(detail)related.push(detail);
 }
 const parent=related[0];
 for(const detail of pages.filter(p=>parent?.links?.includes(p.url)&&p.url!==parent.url&&!p.url.includes('france-montagnes.com/sit/')))related.push(detail);
 for(const child of pages.filter(p=>related.some(r=>r.views?.some(v=>v.url===p.url))))if(!related.includes(child))related.push(child);
 const unique=[...new Map(related.flatMap(p=>p.views||[]).map(v=>({...v,url:canonical(v.url)})).map(v=>[v.url,v])).values()];
 // Shared regional directories must not default to a different resort's webcam.
 const shared=cam.country!=='France'&&cameras.filter(c=>c.sourceUrl===cam.sourceUrl).length>1;
 let views=unique;
 if(shared){
  const tokens=cam.location.split(/[\s()/–-]+/).filter(t=>t.length>=5).map(norm);
  const matched=unique.filter(v=>tokens.some(t=>norm(v.label+' '+v.url).includes(t)));
  views=matched.length?matched:unique.map(v=>({...v,label:'Regional collection - '+v.label}));
 }
 // Direct in-page website fallback for sources without an extractable provider view.
 views.push({url:cam.sourceUrl,label:cam.sourceKind==='discovery-directory'?'Regional webcam directory':'Resort webcam page',kind:'source-page',discoveredOn:cam.sourceUrl});
 assignments[cam.id]=views;
}
fs.writeFileSync('tmp/embed-discovery/assignments.json',JSON.stringify(assignments,null,2));
const candidates=[...new Set([...Object.values(assignments).flat().map(v=>v.url),...allViews.map(v=>v.url)])];
fs.writeFileSync('tmp/embed-discovery/endpoint-urls.json',JSON.stringify(candidates));
console.log(`${candidates.length} distinct public endpoints, ${Object.values(assignments).filter(v=>v.some(v=>v.kind==='webcam')).length} resort entries with direct views`);

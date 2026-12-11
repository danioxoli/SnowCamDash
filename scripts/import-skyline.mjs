import fs from 'node:fs';
import crypto from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const manifest=read('internal/discovery/skyline-2026-12-11.json');
const checks=read('internal/discovery/skyline-endpoints-2026-12-11.json');
const cameras=read('data/cameras.json'), registry=read('data/source-registry.json'), inputs=read('data/embed-inputs.json');
const terms='https://www.skylinewebcams.com/it/terms-of-use.html', faq='https://www.skylinewebcams.com/it/support/faq.html';
const canonical=u=>{try{const x=new URL(u);const yt=x.hostname.includes('youtube')&&(x.pathname.split('/embed/')[1]?.split('/')[0]||x.searchParams.get('v'));return yt?'youtube:'+yt:x.origin+x.pathname.replace(/^\/(it|en)\/webcam\//,'/webcam/');}catch{return u;}};
const mappings=[];
for(const entry of manifest.entries){
 const check=checks.find(c=>c.url===entry.url);
 const native=entry.kind==='image';
 const existing=cameras.find(c=>c.id.startsWith('skyline-')&&c.discoveryUrl===entry.sourceUrl)||cameras.find(c=>canonical(c.sourceUrl)===canonical(entry.sourceUrl)||[c.embedUrl,...(c.views||[]).map(v=>v.url)].filter(Boolean).some(u=>canonical(u)===canonical(entry.url)));
 const id=existing?.id||'skyline-'+crypto.createHash('sha256').update(entry.sourceUrl).digest('hex').slice(0,12);
 const policyId=native?'skyline-official-image-2026-12-11':'youtube-via-skyline-2026-12-11';
 const rights={openness:'yellow',embedAllowed:native,providerPolicyId:policyId,basis:native?'Official Share / Embed image-and-link code; conditional permission, not a commercial licence':'Public YouTube embed discovered on Skyline; rights remain with the originating broadcaster',termsUrl:native?terms:'https://www.youtube.com/static?template=terms',reviewedAt:'2026-12-11',commercialUse:native?'Written permission required; not obtained':'Not verified with the originating rights holder',restrictions:native?'Preserve official HTML and branding. No copying, recording, screenshots, rehosting, automated extraction or external live stream access without written authorization.':'Use the official YouTube embed; no downloading, recording or restreaming. Verify broadcaster rights separately.',repostAllowed:false,productionAllowed:false,providerTermsStatus:native?'Official image embed documented; commercial authorization absent':'YouTube terms apply independently of Skyline',verification:'Technical checks do not certify live status, image freshness or copyright clearance.'};
 const view={url:entry.url,label:native?'Official Skyline snapshot':'YouTube mountain view',kind:entry.kind,discoveredOn:entry.sourceUrl,providerPolicyId:policyId,...(native?{officialEmbed:entry.officialEmbed}:{})};
 if(!existing){
  const sourceUrl=native?entry.sourceUrl:'https://www.youtube.com/watch?v='+entry.youtubeId;
  const cam={id,country:entry.country,region:entry.region,location:entry.location,name:entry.name,type:'link',provider:native?'SkylineWebcams':'YouTube',owner:check?.oembed?.author_name||'Camera rights holder credited on the source page',credit:native?'SkylineWebcams · original camera owner':(check?.oembed?.author_name||'Original broadcaster')+' · YouTube',creditUrl:check?.oembed?.author_url||sourceUrl,sourceUrl,discoveryUrl:entry.sourceUrl,embedUrl:null,art:'alpine-1.svg',health:null,rights,importVersion:6,provenance:[{url:entry.sourceUrl,checkedAt:entry.pageCheckedAt,method:'Public official embed metadata; no stream extraction'}]};
  cameras.push(cam);registry.entries.push(structuredClone(cam));inputs.assignments[id]=[view];
 }else if(existing.id.startsWith('skyline-')){
  inputs.assignments[id]=[view];
 }else if(native){
  // Replace only this Skyline website frame, preserving other cameras in a collection.
  const previous=inputs.assignments[id]||existing.views||[];
  inputs.assignments[id]=[...previous.filter(v=>canonical(v.url)!==canonical(entry.sourceUrl)&&v.url!==entry.url),view];
 } // Existing YouTube endpoints are reused, not duplicated.
 if(check && (!existing || native || existing.id.startsWith('skyline-'))){inputs.checks=inputs.checks.filter(c=>c.url!==check.url);inputs.checks.push(check);}
 mappings.push({sourceUrl:entry.sourceUrl,cameraId:id,url:entry.url,kind:entry.kind,providerPolicyId:policyId,reusedExisting:Boolean(existing&&!existing.id.startsWith('skyline-')),technicalCheck:check?.error?'failed':check?.status===200?'http-available':'unverified'});
}
write('data/cameras.json',cameras);write('data/source-registry.json',registry);write('data/embed-inputs.json',inputs);
write('internal/discovery/skyline-import-2026-12-11.json',{checkedAt:'2026-12-11',mappings});
write('internal/skyline-provider-policy.json',{reviewedAt:'2026-12-11',provider:'SkylineWebcams / VisioRay S.r.l.',evidence:[{url:terms,updatedAt:'2026-11-04'},{url:faq},{url:'https://cdn.jsdelivr.net/gh/SkylineWebcams/web@v4.0/share.js',purpose:'Official HTML format'}],policies:[{id:'skyline-official-image-2026-12-11',officialWidget:'Unmodified image plus link supplied by Share / Embed',imageRefresh:'Provider says source updates every two minutes; browser snapshot requires reload',commercialUse:'Written permission required; none obtained',externalLiveVideo:'Camera owner only',automatedExtraction:'Prohibited without written permission; no recurring discovery crawler shipped',rehosting:false,recording:false,removeBranding:false,partnership:'Not documented',productionAllowed:false},{id:'youtube-via-skyline-2026-12-11',officialWidget:'YouTube privacy-enhanced embed',rightsHolder:'Originating broadcaster, not Skyline',commercialUse:'Source-specific review outstanding',evidence:['https://www.youtube.com/static?template=terms','https://support.google.com/youtube/answer/171780'],productionAllowed:false}],contact:'https://www.skylinewebcams.com/it/contact.html',scope:'One-time public-page research. This inventory is not evidence of permission for automated harvesting. No provider permission or partnership has been obtained.'});
console.log({reviewed:mappings.length,reused:mappings.filter(m=>m.reusedExisting).length,total:cameras.length});

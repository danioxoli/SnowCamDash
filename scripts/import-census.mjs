// Input: JSON extracted from the supplied workbook, preserving sheets and row order.
// Usage: node scripts/import-census.mjs path/to/extracted.json
import { readFile, writeFile } from 'node:fs/promises';
const workbook = JSON.parse(await readFile(process.argv[2], 'utf8'));
const file = 'SnowCamDash_Alpi_Appennino_resort_webcam_census_v1_2026-11-22.xlsx';
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const entries = new Map();
function add(sheet, row, values) {
  const [country,region,location,url,classification,terms,discovery,alternative,count] = values;
  const id = `census-${slug(country+'-'+location)}`;
  const level = /VERDE/.test(classification) ? 'green' : /GIALLO/.test(classification) ? 'yellow' : /ROSSO/.test(classification) ? 'red' : 'pending';
  const existing = entries.get(id);
  const provenance = {file,sheet,row};
  if(existing) { existing.provenance.push(provenance); return; }
  const provider = level==='green' ? 'Valtline' : url ? new URL(url).hostname.replace(/^www\./,'') : country==='France' ? 'France Montagnes' : 'Unverified';
  entries.set(id, {id,country,region,location,name:level==='green'?'Webcam collection · provider setup required':url?'Resort webcam collection':'Webcam discovery directory',
    provider,owner:'Camera owners credited on the source website',credit:provider,creditUrl:level==='green'?alternative:url||alternative||discovery,
    sourceUrl:url||alternative||discovery,sourceKind:url?'resort-directory':alternative?'provider-directory':'discovery-directory',
    type:'link',embedUrl:null,art:`alpine-${entries.size%6+1}.svg`,health:null,
    rights:{openness:level,embedAllowed:false,activation:level==='green'?'provider-setup-required':level==='yellow'?'permission-unverified':'not-reviewed',
      basis:level==='green'?'Workbook candidate; provider offers site-specific embed codes. No code issued for SnowCamDash.':'Workbook discovery record; no downstream embedding permission established.',
      termsUrl:terms||null,reviewedAt:'2026-11-22',verification:'Imported workbook classification; individual feed and image freshness not verified',
      commercialUse:'Not verified for this site',repostAllowed:false,restrictions:'Use source links only until a camera-specific embed and its conditions are verified.'},
    providerCandidateUrl:alternative||null,reportedCameraCount:count||null,discoveryUrl:discovery,provenance:[provenance]});
}
for(const [i,r] of workbook['01_Italia_Alpi_Appennino'].slice(1).entries())add('01_Italia_Alpi_Appennino',i+2,['Italy',r[1],r[2],r[4],r[7],r[8],r[10],r[6]]);
for(const [i,r] of workbook['02_Pagine_webcam_verificate'].slice(1).entries())add('02_Pagine_webcam_verificate',i+2,['Italy',r[1],r[2],r[3],r[6],r[8],r[3],r[7]]);
for(const [i,r] of workbook['03_Francia_Alpi'].slice(1).entries())add('03_Francia_Alpi',i+2,['France',r[1],r[2],r[4],r[6],null,r[7],null,r[3]]);
const registry=[...entries.values()];
const current=JSON.parse(await readFile('data/cameras.json','utf8'));
// Preserve independently discovered technical endpoints across workbook reimports.
for(const entry of registry){
 const previous=current.find(c=>c.id===entry.id);
 if(!previous?.embedding)continue;
 for(const key of ['views','embedding','type','embedUrl','provider','name','credit','creditUrl'])entry[key]=previous[key];
 for(const key of ['demoOverride','productionAllowed','providerOpenness','providerTermsStatus'])entry.rights[key]=previous.rights[key];
 entry.rights.activation='demo-technical-check';
}
const old=current.filter(c=>!c.id.startsWith('census-'));
for(const cam of old)Object.assign(cam.rights,{openness:cam.provider==='Foto-Webcam.eu'?'green':'yellow',embedAllowed:true,activation:'available',repostAllowed:false});
await writeFile('data/source-registry.json',JSON.stringify({version:1,importedAt:'2026-11-22',sourceWorkbook:file,entries:registry},null,2)+'\n');
await writeFile('data/cameras.json',JSON.stringify([...old,...registry.filter(c=>['green','yellow'].includes(c.rights.openness))],null,2)+'\n');
console.log(JSON.stringify({registry:registry.length,selectable:registry.filter(c=>['green','yellow'].includes(c.rights.openness)).length,levels:registry.reduce((a,c)=>(a[c.rights.openness]=(a[c.rights.openness]||0)+1,a),{})}));

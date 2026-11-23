import fs from 'node:fs';
const w=JSON.parse(fs.readFileSync(process.argv[2]||'tmp/global-v2.json'));const cams=JSON.parse(fs.readFileSync('data/cameras.json'));const registry=JSON.parse(fs.readFileSync('data/source-registry.json'));const added=[];
const countries={Svizzera:'Switzerland',Germania:'Germany',Austria:'Austria',Slovenia:'Slovenia',Liechtenstein:'Liechtenstein'};
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-');
for(const [sheet,rows] of Object.entries(w).filter(([k])=>/^0[5-9]_/.test(k)))for(const [i,r] of rows.slice(1).entries()){
 const country=countries[r[0]]||r[0],id='global-'+slug(country+'-'+r[2]);if(registry.entries.some(c=>c.id===id))continue;
 const verified=w['02_Pagine_webcam_verificate'].slice(1).find(v=>v[2]===r[2]);
 const sourceUrl=r[4]||verified?.[3]||r[7];const openness=/VERDE/.test(r[6])?'green':/GIALLO/.test(r[6])?'yellow':/ROSSO/.test(r[6])?'red':'pending';
 const provider=new URL(sourceUrl).hostname;
 const c={id,country,region:r[1],location:r[2],name:'Webcam source website',provider,owner:'Camera owners credited by source',credit:provider,creditUrl:sourceUrl,sourceUrl,sourceKind:r[4]?'resort-directory':'discovery-directory',type:'link',embedUrl:null,art:'alpine-1.svg',health:null,rights:{openness,embedAllowed:false,basis:'User-supplied global census v2',termsUrl:verified?.[8]||null,reviewedAt:'2026-11-23',restrictions:'Reuse permission is independent of technical demo availability.',commercialUse:'Unverified',repostAllowed:false},provenance:[{file:'SnowCamDash_webcam_census_global_v2_2026-11-23.xlsx',sheet,row:i+2}]};registry.entries.push(c);if(openness!=='pending'){cams.push(c);added.push(c);}
}
registry.version=2;fs.writeFileSync('data/source-registry.json',JSON.stringify(registry,null,2));fs.writeFileSync('data/cameras.json',JSON.stringify(cams,null,2));fs.writeFileSync('tmp/global-sources.json',JSON.stringify([...new Set(added.map(c=>c.sourceUrl))]));console.log({added:added.length,registry:registry.entries.length});

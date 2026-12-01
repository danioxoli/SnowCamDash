import fs from 'node:fs';
import { createHash } from 'node:crypto';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const cameras = read('data/cameras.json');
const registry = read('data/source-registry.json');
const europe = read('internal/discovery/europe-locations.json');
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const groups = new Map();
const aliases = {
  'italy|foppolo carona brembo ski':'Foppolo',
  'italy|foppolo carona':'Foppolo',
  'italy|foppolo carona belmont':'Foppolo',
  'italy|pian delle betulle':'Pian delle Betulle - Alpe di Paglio',
  'italy|pian delle betulle margno alpe paglio':'Pian delle Betulle - Alpe di Paglio',
  'italy|alpe di paglio':'Pian delle Betulle - Alpe di Paglio',
  'italy|pian delle betulle alpe di paglio':'Pian delle Betulle - Alpe di Paglio',
  'italy|colere':'Colere (Presolana)',
  'france|les deux alpes':'Les 2 Alpes',
};
function add(name, country, region, source, cameraId) {
  const raw = name;
  name = aliases[normalize(country)+'|'+normalize(name)] || name;
  const key = normalize(country)+'|'+normalize(name);
  if (!groups.has(key)) groups.set(key, {id:'place-'+createHash('sha256').update(key).digest('hex').slice(0,16),
    name, country, region:region || country, aliases:[], cameraIds:[], sources:[]});
  const group = groups.get(key);
  if (raw !== group.name && !group.aliases.includes(raw)) group.aliases.push(raw);
  if (cameraId && !group.cameraIds.includes(cameraId)) group.cameraIds.push(cameraId);
  if (source?.url?.startsWith('https://') && !group.sources.some(s=>s.url===source.url)) group.sources.push(source);
}
for (const cam of cameras) add(cam.location,cam.country,cam.region,{name:'Webcam source',url:cam.sourceUrl},cam.id);
for (const row of registry.entries) {
  if (row.location && row.country) add(row.location,row.country,row.region,{name:'Discovery reference',url:row.sourceUrl});
}
for (const place of europe.entries) add(place.name,place.country,null,{name:'Skipedia',url:place.url,checkedAt:europe.checkedAt});
const entries = [...groups.values()].sort((a,b)=>a.country.localeCompare(b.country,'en')||a.name.localeCompare(b.name,'en'));
const result = {version:1, generatedAt:'2026-12-01',
  scope:'Existing source censuses plus all 33 observed Skipedia Europe pages. Not an exhaustive census of mountain places.',
  counts:{locations:entries.length,withSources:entries.filter(e=>e.cameraIds.length).length,withoutSources:entries.filter(e=>!e.cameraIds.length).length},entries};
fs.writeFileSync('data/locations.json',JSON.stringify(result,null,2)+'\n');
console.log(result.counts);

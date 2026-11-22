import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { canEmbed, accessLabel } from '../src/providers.js';
const read = async path => JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const cameras = await read('../data/cameras.json');
const {entries} = await read('../data/source-registry.json');
test('all workbook rows reconcile and green/yellow sources are selectable',()=>{
 assert.equal(entries.length,299);
 assert.equal(entries.reduce((n,e)=>n+e.provenance.length,0),399);
 assert.deepEqual(entries.reduce((a,e)=>(a[e.rights.openness]++,a),{green:0,yellow:0,pending:0}),{green:15,yellow:160,pending:124});
 for(const e of entries) assert.equal(cameras.some(c=>c.id===e.id),e.rights.openness!=='pending');
 assert.equal(cameras.length,181);
});
test('candidate colours never bypass embed authorization',()=>{
 for(const cam of cameras.filter(c=>c.id.startsWith('census-'))){
  assert.equal(canEmbed(cam),false);assert.equal(cam.embedUrl,null);
  assert.ok(accessLabel(cam).toLowerCase().includes('source link'));
 }
 const allowed=cameras.find(c=>c.id==='renon');assert.equal(canEmbed(allowed),true);
 for(const embedUrl of ['https://www.foto-webcam.eu.evil.test/webcam/ritten/?frame=1','javascript:alert(1)','https://evil.test/','https://user@www.foto-webcam.eu/webcam/ritten/?frame=1']) assert.equal(canEmbed({...allowed,embedUrl}),false);
 assert.equal(canEmbed({...allowed,rights:{...allowed.rights,embedAllowed:false}}),false);
});

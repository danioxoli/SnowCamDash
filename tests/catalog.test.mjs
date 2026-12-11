import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { canEmbed, accessLabel } from '../src/providers.js';
const read = async path => JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const cameras = await read('../data/cameras.json');
const registry = await read('../data/source-registry.json');
const entries=registry.entries.filter(e=>e.id.startsWith('census-'));
test('all workbook rows reconcile and green/yellow sources are selectable',()=>{
 assert.equal(entries.length,299);
 assert.equal(entries.reduce((n,e)=>n+e.provenance.length,0),399);
 assert.deepEqual(entries.reduce((a,e)=>(a[e.rights.openness]++,a),{green:0,yellow:0,pending:0}),{green:15,yellow:160,pending:124});
 for(const e of entries) assert.equal(cameras.some(c=>c.id===e.id),e.rights.openness!=='pending');
 assert.equal(cameras.filter(c=>(c.importVersion||0)<5).length,361);
 assert.ok(registry.entries.filter(e=>e.id.startsWith('global-')).length>=239);
 assert.equal(cameras.filter(e=>e.id.startsWith('global-')).length,37);
});
test('demo embedding depends on technical capability, not reuse colour',()=>{
 const livigno=cameras.find(c=>c.location==='Livigno');
 assert.equal(canEmbed(livigno),true);assert.ok(livigno.views.length>2);
 for(const openness of ['green','yellow','red'])assert.equal(canEmbed({...livigno,rights:{openness,embedAllowed:false}}),true);
 assert.equal(canEmbed({...livigno,views:livigno.views.map(v=>({...v,technical:{status:'blocked'}}))}),false);
 const allowed=cameras.find(c=>c.id==='renon');assert.equal(canEmbed(allowed),true);
 for(const embedUrl of ['https://www.foto-webcam.eu.evil.test/webcam/ritten/?frame=1','javascript:alert(1)','https://evil.test/','https://user@www.foto-webcam.eu/webcam/ritten/?frame=1'])assert.equal(canEmbed({...allowed,embedUrl}),false);
 for(const cam of cameras){
  if(cam.views)for(const view of cam.views.filter(v=>v.technical.status==='available'))assert.equal(view.technical.httpStatus,200);
  if(cam.embedding?.status==='unavailable')assert.equal(canEmbed(cam),false);
 }
});

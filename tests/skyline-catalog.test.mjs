import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const cameras=read('data/cameras.json'), manifest=read('internal/discovery/skyline-2026-12-11.json'), mappings=read('internal/discovery/skyline-import-2026-12-11.json').mappings, checks=read('internal/discovery/skyline-endpoints-2026-12-11.json'), reviews=read('internal/authorizations.json').cameras;
test('Skyline discoveries reconcile with selectable sources, evidence and independent permission reviews',()=>{
 assert.equal(manifest.entries.length,344);assert.equal(mappings.length,344);
 for(const source of manifest.entries){
  const mapping=mappings.find(m=>m.sourceUrl===source.sourceUrl);assert.ok(mapping);
  const cam=cameras.find(c=>c.id===mapping.cameraId);assert.ok(cam);
  assert.ok(reviews[cam.id].providerPolicyReviews.some(r=>r.sourceUrl===source.sourceUrl&&!r.productionAllowed));
  assert.equal(cam.rights.productionAllowed,false);
  assert.ok(!/[\u00c3\u00c2]/.test(cam.name),'Display names must retain proper Unicode');
  const check=checks.find(c=>c.url===source.url);assert.equal(check.status,200);assert.ok(!check.error);
  if(source.kind==='image'){assert.match(check.contentType,/^image\//);assert.ok(cam.views.some(v=>v.officialEmbed&&v.url===source.url));}
  else assert.ok(check.oembed.author_name || (check.oembed.embedConfirmed && check.oembed.attributionStatus==='not-supplied'));
 }
});

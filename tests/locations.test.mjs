import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {withLocations,groupLocations,matchesAccess,providerMatches} from '../src/locations.js';
import {filterCameras,stateFromHash,shareHash} from '../src/state.js';
import {canEmbed,availableViews} from '../src/providers.js';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const sources=read('../data/cameras.json');
const places=read('../data/locations.json');
const choices=withLocations(structuredClone(sources),places.entries);

test('location directory covers every source once and preserves every discovered place',()=>{
  const ids=places.entries.flatMap(p=>p.cameraIds);
  assert.equal(new Set(ids).size,sources.length);
  assert.equal(ids.length,sources.length);
  assert.equal(groupLocations(choices).length,places.counts.locations);
  const directory=read('../internal/discovery/europe-locations.json');
  assert.equal(directory.pages.length,33);
  for(const entry of directory.entries) assert.ok(places.entries.some(p=>p.sources.some(s=>s.url===entry.url)),entry.name);
});

test('places without sources can be shared but never become fake webcam views',()=>{
  const pending=choices.filter(c=>c.type==='location');
  assert.equal(pending.length,places.counts.withoutSources);
  for(const cam of pending){
    assert.equal(canEmbed(cam),false);
    assert.deepEqual(availableViews(cam),[]);
    assert.equal(matchesAccess(cam,'pending'),true);
    assert.equal(matchesAccess(cam,'link'),false);
    assert.equal(matchesAccess(cam,'embed'),false);
    assert.equal(providerMatches(cam,'feratel'),false);
  }
  const state={layout:3,cameras:[pending[0].id,'renon',null,null,null,null]};
  assert.deepEqual(stateFromHash('#'+shareHash(state),choices),state);
  const cam=choices.find(c=>c.id==='renon');
  assert.equal(providerMatches(cam,'Foto-Webcam.eu'),true);
  assert.equal(matchesAccess(cam,'pending'),false);
});

test('new endpoints are retained with separate technical evidence and unverified rights',()=>{
  for(const candidate of read('../internal/discovery/local-webcam-candidates.json').entries){
    const cam=sources.find(c=>c.id===candidate.id);
    assert.ok(cam,candidate.id);
    assert.equal(cam.rights.productionAllowed,false);
    for(const view of candidate.views) assert.ok(cam.views.some(v=>v.url===view.url),view.url);
  }
  const colere=sources.find(c=>c.id==='census-italy-colere-presolana');
  assert.equal(availableViews(colere).filter(v=>v.kind==='image').length,3);
  const foppolo=filterCameras(choices,'Foppolo Carona Brembo Ski','Italy');
  assert.ok(foppolo.some(c=>canEmbed(c)),'Directory aliases should find the integrated source');
});

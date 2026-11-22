import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeState, stateFromHash, shareHash, filterCameras, cameraStatus } from '../src/state.js';
const cameras=JSON.parse(await readFile(new URL('../data/cameras.json',import.meta.url),'utf8'));
test('damaged storage and unknown IDs recover to usable defaults',()=>{
  for(const value of [null,{},'broken',{layout:999,cameras:['bogus']},{cameras:{0:'bogus'}}]){
    const state=normalizeState(value,cameras);assert.equal(state.layout,3);assert.equal(state.cameras.length,6);assert.ok(state.cameras.every(id=>cameras.some(c=>c.id===id)));
  }
});
test('sharing round-trips all six selections, including hidden slots',()=>{
  const state={layout:3,cameras:cameras.map(c=>c.id).reverse()};assert.deepEqual(stateFromHash('#'+shareHash(state),cameras),state);assert.equal(stateFromHash('#dashboard',cameras),null);
});
test('malicious URL IDs cannot become executable content',()=>{
  const state=stateFromHash('#layout=6&cams=%3Cscript%3E,https://bad.example',cameras);assert.equal(state.layout,6);assert.deepEqual(state.cameras,cameras.map(c=>c.id));
});
test('search combines country, place and camera; ignores accents and whitespace',()=>{
  assert.equal(filterCameras(cameras,' PLOrr ','Italia')[0].id,'renon');assert.equal(filterCameras(cameras,'Bergerie','Italia').length,0);assert.equal(filterCameras(cameras,'Bergerie')[0].id,'la-plagne');assert.equal(filterCameras(cameras,'no-such-place').length,0);
});
test('only recent provider API evidence produces green or red',()=>{
  const now=Date.parse('2026-11-22T10:00:00Z');
  assert.equal(cameraStatus({type:'iframe-load',state:'online',checkedAt:new Date(now).toISOString()},now),'unknown');
  for(const status of ['online','offline'])assert.equal(cameraStatus({type:'provider-api',state:status,checkedAt:new Date(now-30000).toISOString()},now),status);
  for(const age of [121000,-1000,NaN])assert.equal(cameraStatus({type:'provider-api',state:'online',checkedAt:Number.isFinite(age)?new Date(now-age).toISOString():'invalid'},now),'unknown');
  assert.equal(cameraStatus(null,now),'unknown');
});
test('every camera has attribution, rights review, source and a restricted embed host',()=>{
  assert.ok(cameras.length>=6);assert.equal(new Set(cameras.map(c=>c.id)).size,cameras.length);
  for(const cam of cameras){assert.ok(cam.credit&&cam.owner&&cam.rights.reviewedAt&&cam.rights.basis&&cam.rights.restrictions);assert.equal(new URL(cam.sourceUrl).protocol,'https:');assert.ok(['www.youtube-nocookie.com','www.foto-webcam.eu'].includes(new URL(cam.embedUrl).hostname));assert.equal(cam.health,null);}
});

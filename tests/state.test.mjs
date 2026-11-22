import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeState, stateFromHash, shareHash, filterCameras, cameraStatus } from '../src/state.js';
const cameras=JSON.parse(await readFile(new URL('../data/cameras.json',import.meta.url),'utf8'));
test('first visit, damaged storage and unknown IDs produce empty panels',()=>{
  for(const value of [null,{},'broken',{layout:999,cameras:['bogus']},{cameras:{0:'bogus'}}]){
    const state=normalizeState(value,cameras);assert.equal(state.layout,3);assert.deepEqual(state.cameras,Array(6).fill(null));
  }
});
test('saved selections survive while missing and removed cameras stay empty',()=>{
  const state=normalizeState({layout:6,cameras:['renon',null,'removed','saalbach']},cameras);
  assert.deepEqual(state,{layout:6,cameras:['renon',null,null,'saalbach',null,null]});
});
test('shared URLs preserve empty slots and camera positions',()=>{
  for(const state of [normalizeState(null,cameras),{layout:6,cameras:[null,'renon',null,null,'saalbach',null]}]){
    assert.deepEqual(stateFromHash('#'+shareHash(state),cameras),state);
  }
});
test('sharing round-trips all six selections, including hidden slots',()=>{
  const state={layout:3,cameras:cameras.slice(0,6).map(c=>c.id).reverse()};assert.deepEqual(stateFromHash('#'+shareHash(state),cameras),state);assert.equal(stateFromHash('#dashboard',cameras),null);
});
test('malicious URL IDs cannot become executable content',()=>{
  const state=stateFromHash('#layout=6&cams=%3Cscript%3E,https://bad.example',cameras);assert.equal(state.layout,6);assert.deepEqual(state.cameras,Array(6).fill(null));
});
test('search combines country, place and camera; ignores accents and whitespace',()=>{
  assert.equal(filterCameras(cameras,' PLOrr ','Italy')[0].id,'renon');assert.equal(filterCameras(cameras,'Bergerie','Italy').length,0);assert.equal(filterCameras(cameras,'Bergerie')[0].id,'la-plagne');assert.equal(filterCameras(cameras,'no-such-place').length,0);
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
  for(const cam of cameras){assert.ok(cam.credit&&cam.owner&&cam.rights.reviewedAt&&cam.rights.basis&&cam.rights.restrictions);assert.equal(new URL(cam.sourceUrl).protocol,'https:');if(cam.embedUrl)assert.ok(['www.youtube-nocookie.com','www.foto-webcam.eu'].includes(new URL(cam.embedUrl).hostname));assert.equal(cam.health,null);}
});

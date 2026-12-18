import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { availableViews, cameraProviders } from '../src/providers.js';
import { providerMatches } from '../src/locations.js';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const cameras = read('data/cameras.json');
const manifest = read('internal/discovery/worldcam-2026-12-18.json');
const evidence = read('internal/discovery/worldcam-endpoints-2026-12-18.json');

test('discovery provider filter retains original operators and excludes unrelated sources', () => {
  const sources = cameras.filter(c => providerMatches(c, 'WorldCam'));
  assert.deepEqual(sources.map(c => c.id).sort(), manifest.entries.filter(e => e.discoveryUrl).map(e => e.id).sort());
  const ledro = cameras.find(c => c.id === 'worldcam-valle-ledro');
  assert.equal(providerMatches(ledro, 'Panomax'), true);
  assert.equal(providerMatches(cameras.find(c => c.id === 'sormano-osservatorio'), 'WorldCam'), false);
  assert.deepEqual(cameraProviders({provider:'WorldCam',discoveryProvider:'WorldCam'}), ['WorldCam']);
});

test('new views have checked HTTPS endpoints, CSP coverage and independent rights metadata', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  for (const entry of manifest.entries) {
    const cam = cameras.find(c => c.id === entry.id);
    assert.ok(cam, entry.id);
    assert.equal(cam.rights.productionAllowed, false);
    assert.equal(cam.health, null);
    assert.equal(availableViews(cam).length, entry.views.length);
    for (const view of availableViews(cam)) {
      const check = evidence.find(c => c.url === view.url);
      assert.equal(check.status, 200);
      if (view.kind === 'image') assert.match(check.contentType, /^image\//);
      const directive = html.match(new RegExp(`${view.kind === 'image' ? 'img' : 'frame'}-src ([^;]+);`))[1].split(' ');
      for (const url of [view.url, view.technical.finalUrl]) assert.ok(directive.includes(new URL(url).origin), url);
      assert.equal(cameras.filter(c => c.views?.some(v => v.url === view.url)).length, 1);
    }
  }
});

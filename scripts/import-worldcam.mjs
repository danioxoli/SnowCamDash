import fs from 'node:fs';
const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const write = (path, value) => fs.writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
const manifest = read('internal/discovery/worldcam-2026-12-18.json');
const checks = read('internal/discovery/worldcam-endpoints-2026-12-18.json');
const cameras = read('data/cameras.json');
const registry = read('data/source-registry.json');
const inputs = read('data/embed-inputs.json');
const policies = read('data/providers.json');
// Replay reviewed metadata offline. Never discover new URLs or infer permission here.
for (const entry of manifest.entries) {
  for (const view of entry.views) {
    const check = checks.find(c => c.url === view.url);
    if (check?.status !== 200 || check.error || !check.finalUrl.startsWith('https://') ||
        (view.kind === 'image' && !check.contentType?.startsWith('image/'))) {
      throw new Error(`Missing usable evidence: ${view.url}`);
    }
    if (cameras.some(c => c.id !== entry.id && c.views?.some(v => v.url === view.url))) {
      throw new Error(`Endpoint already belongs to another source: ${view.url}`);
    }
  }
  const { views, ...metadata } = entry;
  const cam = {
    ...metadata,
    ...(entry.discoveryUrl ? { discoveryProvider: 'WorldCam' } : {}),
    credit: entry.owner, creditUrl: entry.sourceUrl,
    type: 'link', embedUrl: null, art: 'alpine-1.svg', health: null, importVersion: 7,
    rights: {
      openness: 'yellow', embedAllowed: false, activation: 'permission-unverified',
      basis: 'Public operator source; WorldCam discovery does not grant downstream reuse rights.',
      termsUrl: null, reviewedAt: manifest.checkedAt,
      verification: 'HTTPS endpoint and content type checked separately from permission; freshness unverified.',
      commercialUse: 'Not verified with the original rights holder',
      restrictions: 'Preserve operator credits and image proportions. No recording, rehosting or bypass of provider restrictions.',
      repostAllowed: false, productionAllowed: false
    },
    provenance: [{ url: entry.sourceUrl, checkedAt: manifest.checkedAt, method: 'Operator-published image or viewer URL' },
      ...(entry.discoveryUrl ? [{url: entry.discoveryUrl, checkedAt: manifest.checkedAt, method: 'WorldCam source link followed to original operator'}] : [])]
  };
  for (const list of [cameras, registry.entries]) {
    const index = list.findIndex(c => c.id === cam.id);
    if (index < 0) list.push(structuredClone(cam)); else list[index] = structuredClone(cam);
  }
  inputs.assignments[cam.id] = views.map(v => ({...v, discoveredOn: entry.sourceUrl}));
  for (const view of views) {
    inputs.checks = inputs.checks.filter(c => c.url !== view.url);
    inputs.checks.push(checks.find(c => c.url === view.url));
  }
}
for (const policy of [
  {provider: 'Osservatorio Astronomico Sormano', sourceUrl: manifest.entries[0].sourceUrl,
    requirements: ['Use the published north/south image endpoints and preserve Observatory attribution.', 'Verify source-specific reuse permission before production.']},
  {provider: 'WorldCam', sourceUrl: 'https://it.worldcam.eu/', role: 'discovery-directory',
    requirements: ['Retain the WorldCam discovery link and the original operator credit.', 'Load the reviewed original operator endpoint only after activation.', 'Directory inclusion does not establish image ownership or reuse permission.']}
]) {
  const record = {...policy, openness: 'yellow', activation: 'demo-technical-check', termsUrl: null,
    reviewedAt: manifest.checkedAt, commercialUse: 'Unverified', repostAllowed: false};
  const index = policies.policies.findIndex(p => p.provider === policy.provider);
  if (index < 0) policies.policies.push(record); else policies.policies[index] = record;
}
write('data/cameras.json', cameras);
write('data/source-registry.json', registry);
write('data/embed-inputs.json', inputs);
write('data/providers.json', policies);
console.log(`Imported ${manifest.entries.length} sources; run apply-demo-views.mjs and build-locations.mjs next.`);

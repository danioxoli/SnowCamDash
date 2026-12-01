export const STORAGE_KEY = 'snowcamdash:v1';

export function normalizeState(value, cameras) {
  const valid = new Set(cameras.map(cam => cam.id));
  return {
    layout: value?.layout === 6 ? 6 : 3,
    cameras: Array.from({ length: 6 }, (_, index) => valid.has(value?.cameras?.[index]) ? value.cameras[index] : null),
  };
}

export function stateFromHash(hash, cameras) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  if (!params.has('cams')) return null;
  return normalizeState({ layout: Number(params.get('layout')), cameras: params.get('cams').split(',') }, cameras);
}

export function shareHash(state) {
  return new URLSearchParams({ layout: String(state.layout), cams: state.cameras.join(',') }).toString();
}

export function filterCameras(cameras, query, country = 'All') {
  const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  return cameras.filter(cam => (country === 'All' || cam.country === country) && normalize(`${cam.name} ${cam.location} ${cam.country} ${cam.region} ${cam.provider || ''} ${(cam.aliases || []).join(' ')}`).includes(normalize(query.trim())));
}

// An iframe load event is never proof that the camera is live.
export function cameraStatus(evidence, now = Date.now()) {
  const age = now - Date.parse(evidence?.checkedAt);
  if (evidence?.type !== 'provider-api' || !Number.isFinite(age) || age < 0 || age > 120000) return 'unknown';
  return evidence.state === 'online' ? 'online' : evidence.state === 'offline' ? 'offline' : 'unknown';
}

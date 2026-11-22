export function canEmbed(camera) {
  if (camera.type !== 'embed' || camera.rights?.embedAllowed !== true || camera.rights?.activation !== 'available') return false;
  try {
    const url = new URL(camera.embedUrl);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && (
      (url.hostname === 'www.youtube-nocookie.com' && /^\/embed\/[A-Za-z0-9_-]{11}$/.test(url.pathname)) ||
      (url.hostname === 'www.foto-webcam.eu' && /^\/webcam\/[a-z0-9-]+\/$/.test(url.pathname) && url.search === '?frame=1')
    );
  } catch { return false; }
}
export function accessLabel(camera) {
  if (canEmbed(camera)) return 'In-page view';
  if (camera.rights.activation === 'provider-setup-required') return 'Source link · provider setup required';
  if (camera.sourceKind === 'discovery-directory') return 'Discovery directory · source link';
  return 'Source link · embed not verified';
}

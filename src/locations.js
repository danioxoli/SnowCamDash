import { availableViews, canEmbed, cameraProviders } from './providers.js';

export function withLocations(cameras, locations) {
  const byId = new Map(cameras.map(c=>[c.id,c]));
  const additions = [];
  for (const place of locations) {
    for (const id of place.cameraIds) {
      const cam = byId.get(id);
      if (cam) { cam.placeId=place.id; cam.placeName=place.name; cam.aliases=[place.name,...place.aliases]; }
    }
    if (!place.cameraIds.some(id=>byId.has(id))) additions.push({
      id:place.id, placeId:place.id, country:place.country, region:place.region, location:place.name,
      aliases:place.aliases, name:'No webcam available yet', provider:null, type:'location',
      sourceUrl:place.sources[0]?.url, creditUrl:place.sources[0]?.url,
      credit:place.sources[0]?.name || 'Location reference', art:'alpine-1.svg', health:null,
    });
  }
  return [...cameras,...additions];
}

export function matchesAccess(cam, mode) {
  if (mode === 'all') return true;
  if (mode === 'pending') return cam.type === 'location';
  if (mode === 'embed') return canEmbed(cam);
  if (mode === 'direct') return availableViews(cam).some(v=>v.kind!=='source-page');
  return cam.type !== 'location' && !canEmbed(cam);
}

export function groupLocations(cameras) {
  const groups = new Map();
  for (const cam of cameras) {
    const key=cam.placeId || cam.country+'|'+cam.location;
    if (!groups.has(key)) groups.set(key, {id:key,name:cam.placeName||cam.location,country:cam.country,region:cam.region,cameras:[]});
    groups.get(key).cameras.push(cam);
  }
  return [...groups.values()].sort((a,b)=>a.country.localeCompare(b.country,'en')||a.name.localeCompare(b.name,'en'));
}

export function providerMatches(cam, provider) {
  return provider==='All' || cameraProviders(cam).includes(provider);
}

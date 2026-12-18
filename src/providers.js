import { embedEndpoints } from './embed-endpoints.js';
const endpoints = new Set(embedEndpoints);
export function safeEmbedUrl(value) {
  try { const url=new URL(value); return url.protocol==='https:' && !url.username && !url.password && !url.port && endpoints.has(url.href); } catch {return false;}
}
// Technical demo capability is independent of reuse permission.
export function availableViews(camera) {
  if(camera.views)return camera.views.filter(v=>v.technical?.status==='available'&&safeEmbedUrl(v.url));
  return camera.type==='embed'&&safeEmbedUrl(camera.embedUrl)?[{url:camera.embedUrl,label:camera.name,kind:'webcam',provider:camera.provider}]:[];
}
export function canEmbed(camera){return availableViews(camera).length>0;}
export function accessLabel(camera){
 const views=availableViews(camera);
 if(views.some(v=>v.kind!=='source-page'))return `In-page view · ${views.filter(v=>v.kind!=='source-page').length} camera views`;
 if(views.length)return 'In-page source website';
 return camera.embedding?.reason || 'Source link · iframe unavailable';
}

export function cameraProviders(camera){return [...new Set([camera.provider,camera.discoveryProvider,...availableViews(camera).map(v=>v.provider)].filter(Boolean))];}

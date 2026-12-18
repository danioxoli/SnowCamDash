import { canEmbed, accessLabel, availableViews, cameraProviders } from './providers.js';
import { STORAGE_KEY, normalizeState, stateFromHash, shareHash, filterCameras, cameraStatus } from './state.js';
import { withLocations, matchesAccess, groupLocations, providerMatches } from './locations.js';
import { officialImageMarkup } from './official-embeds.js';

const $ = selector => document.querySelector(selector);
const grid = $('#camera-grid');
let cameras = [], state, selectedSlot = 0, country = 'All', region = 'All', provider = 'All', access = 'all', resultLimit = 80, toastTimer;
let canStore = true;
const active = new Map();
const viewSelections = new Map();
const selectedView = (cam,index) => availableViews(cam)[viewSelections.get(index)||0];
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const external = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const arrow = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg>';
const play = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 3 11 7-11 7Z"/></svg>';

function toast(message) { $('#toast').textContent=message; $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3500); }
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch { canStore=false; }
  const note=$('.dashboard-note p');
  note.innerHTML=`<span class="small-dot"></span> ${canStore?'Your choices, saved on this device.':'Browser storage is unavailable. Share the link to save your view.'}`;
  if(location.hash.includes('cams=')) history.replaceState(null,'',`#${shareHash(state)}`);
}
function statusMarkup(cam) {
  const status=cameraStatus(cam.health);
  const label={unknown:'Status unverified',online:'Online · confirmed',offline:'Offline · confirmed'}[status];
  const detail=status==='unknown'?'No status API is available. Loading the provider does not confirm up-to-date images.':`Provider API check: ${cam.health.checkedAt}`;
  return `<span class="status ${status}" title="${esc(detail)}"><span class="status-dot"></span>${label}</span>`;
}
function placeholder(cam) {
  if (!canEmbed(cam)) return `<div class="source-preview"><span class="source-symbol" aria-hidden="true">↗</span><strong>View on the source website</strong><p>${esc(accessLabel(cam))}</p>${external(cam.sourceUrl, 'Open webcam source ↗')}</div>`;
  return `<img class="landscape" src="./assets/${esc(cam.art)}" alt="" width="640" height="480"><span class="preview-label">ILLUSTRATED PREVIEW</span><div class="activation"><button class="play-button" data-action="activate" aria-describedby="provider-privacy">${play} Enable webcam</button></div>`;
}
function card(cam,index) {
  const article=document.createElement('article'); article.className='camera-card';article.dataset.slot=index;article.setAttribute('aria-labelledby',`camera-title-${index}`);
  if (!cam) {
    article.classList.add('empty-card');
    article.innerHTML=`<div class="empty-top"><span>YOUR NEXT VIEW</span><span class="slot-number">0${index+1}</span></div><button class="empty-select" data-action="choose" aria-label="Select a webcam for panel ${index+1}"><span class="empty-plus" aria-hidden="true">+</span><span class="empty-title" id="camera-title-${index}">Select a webcam</span><span>Pick a mountain. Make it your view.</span></button><p class="empty-footnote">Your mountain day starts here.</p>`;
    return article;
  }
  if (cam.type === 'location') {
    article.classList.add('location-card');
    article.innerHTML=`<div class="card-top"><div class="card-country"><span>${esc(cam.country)} / ${esc(cam.region)}</span><span class="slot-number">0${index+1}</span></div><div class="card-title-row"><h3 id="camera-title-${index}">${esc(cam.location)}</h3><button class="change-button" data-action="choose" aria-label="Change webcam ${index+1}: ${esc(cam.location)}" title="Select another location">${arrow}</button></div></div><div class="provider-area"><div class="source-preview"><span class="source-symbol" aria-hidden="true">⌁</span><strong>No webcam available yet</strong><p>This place is listed for planning. No webcam source has been integrated for it.</p><button class="button" data-action="choose">Choose another place</button></div></div>${cam.sourceUrl?`<div class="card-bottom"><div class="credits">${external(cam.sourceUrl,'Location reference ↗')}</div></div>`:''}`;
    return article;
  }
  article.innerHTML=`<div class="card-top"><div class="card-country"><span>${esc(cam.country)} / ${esc(cam.region)}</span><span class="slot-number">0${index+1}</span></div><div class="card-title-row"><h3 id="camera-title-${index}">${esc(cam.location)}</h3><button class="change-button" data-action="choose" aria-label="Change webcam ${index+1}: ${esc(cam.location)}" title="Select another webcam">${arrow}</button></div><p class="card-subtitle">${esc(cam.name)}</p><p class="provider-label">Provider: <span class="provider-name">${esc(selectedView(cam,index)?.provider||cam.provider)}</span></p>${availableViews(cam).length>1?`<label class="view-select-label">Camera view<select class="view-select" aria-label="Camera view for panel ${index+1}">${availableViews(cam).map((v,i)=>`<option value="${i}" ${i===(viewSelections.get(index)||0)?'selected':''}>${esc(v.label)}${v.kind==='source-page'?' (website)':''}</option>`).join('')}</select></label>`:''}</div><div class="provider-area">${placeholder(cam)}</div><div class="card-bottom"><div class="status-line">${statusMarkup(cam)}<span class="provider-message">${canEmbed(cam)?'Provider paused':'External source'}</span></div><div class="credits">${external(cam.creditUrl,esc(cam.credit))}${external(cam.sourceUrl,'Original source ↗')}${cam.discoveryProvider&&cam.discoveryUrl?external(cam.discoveryUrl,esc(cam.discoveryProvider)+' ↗'):''}</div><div class="provider-tools" hidden><button class="text-button" data-action="stop">Stop</button><button class="text-button" data-action="reload">Reload provider</button><button class="text-button" data-action="expand">Expand</button></div></div>`;
  return article;
}
function updateControls() { $('#pause-all').disabled=active.size===0; }
function renderGrid() {
  for(const [index,entry] of active) if(index>=state.layout || entry.id!==state.cameras[index]) { clearTimeout(entry.timer);active.delete(index); }
  const existing=new Map([...grid.children].map(el=>[Number(el.dataset.slot),el]));
  for(const [index,element] of existing)if(index>=state.layout)element.remove();
  for(let index=0;index<state.layout;index++) {
    const cam=cameras.find(c=>c.id===state.cameras[index]);
    // Keep iframe nodes intact when the layout changes.
    const element=existing.get(index);
    if(!element || element.dataset.camera!==(cam?.id || '')) {
      viewSelections.delete(index);
      const next=card(cam,index);next.dataset.camera=cam?.id || '';
      if(element)element.replaceWith(next);else grid.append(next);
    }
  }
  document.querySelectorAll('[data-layout]').forEach(button=>button.setAttribute('aria-pressed',Number(button.dataset.layout)===state.layout));
  $('#view-count').textContent=`0${state.layout} panels`;
  updateControls();
}
function activate(index) {
  const cam=cameras.find(c=>c.id===state.cameras[index]);
  const element=grid.querySelector(`[data-slot="${index}"]`);
  if(!cam || !canEmbed(cam)){ showInfo('unavailable');return; }
  if(active.has(index))clearTimeout(active.get(index).timer);
  const view=selectedView(cam,index);
  let officialLink=null;
  if(view.officialEmbed){
    const template=document.createElement('template');
    template.innerHTML=officialImageMarkup(view);
    officialLink=template.content.firstElementChild;
  }
  const frame=officialLink?.querySelector('img')||document.createElement(view.kind==='image'?'img':'iframe');
  if(!officialLink){
  if(view.kind==='image'){frame.alt=`${cam.location} — ${view.label}`;frame.className='webcam-image';}
  frame.title=`${cam.location} — ${view.label} (${view.provider||cam.provider})`;
  frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.allowFullscreen=true;
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups allow-presentation');
  frame.referrerPolicy='strict-origin-when-cross-origin';
  }
  const message=element.querySelector('.provider-message');
  message.textContent='Loading…';
  const entry={id:cam.id,timer:setTimeout(()=>{message.textContent='No picture? Open the source ↗';},15000)};
  active.set(index,entry);
  frame.addEventListener('load',()=>{
    if(active.get(index)!==entry)return;
    clearTimeout(entry.timer);
    message.textContent=officialLink?'Snapshot loaded · reload for latest':'Frame requested · no picture? Open source ↗';
    // Cross-origin frames cannot tell us whether the stream is really live.
  });
  frame.addEventListener('error',()=>{if(active.get(index)!==entry)return;clearTimeout(entry.timer);message.textContent='Provider error · open source';});
  if(!officialLink)frame.src=view.url;
  element.querySelector('.provider-name').textContent=selectedView(cam,index).provider||cam.provider;
  if(officialLink)element.querySelector('.provider-area').replaceChildren(officialLink);
  else if(view.kind==='image'){const link=document.createElement('a');link.href=cam.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';link.className='webcam-image-link';link.append(frame);element.querySelector('.provider-area').replaceChildren(link);}else element.querySelector('.provider-area').replaceChildren(frame);
  element.querySelector('.provider-tools').hidden=false;
  updateControls();
}
function stop(index, focus=false) {
  const entry=active.get(index); if(entry)clearTimeout(entry.timer);active.delete(index);
  const element=grid.querySelector(`[data-slot="${index}"]`);if(!element)return;
  const cam=cameras.find(c=>c.id===state.cameras[index]);
  if(!cam || cam.type==='location'){updateControls();return;}
  element.querySelector('.provider-area').innerHTML=placeholder(cam);
  element.querySelector('.provider-message').textContent='Provider paused';
  element.querySelector('.provider-tools').hidden=true;
  updateControls(); if(focus)element.querySelector('[data-action="activate"]').focus();
}
function stopAll() { for(const index of [...active.keys()])stop(index);toast('All providers have been stopped.'); }

function renderResults(reset = true) {
  if (reset) resultLimit=80;
  const results=filterCameras(cameras,$('#search').value,country).filter(cam => (region==='All'||cam.region===region) && providerMatches(cam,provider) && matchesAccess(cam,access));
  const groups=groupLocations(results);
  const sourceCount=results.filter(c=>c.type!=='location').length;
  $('#result-count').textContent=`${groups.length} ${groups.length===1?'location':'locations'} · ${sourceCount} webcam ${sourceCount===1?'source':'sources'}`;
  $('#camera-results').innerHTML=groups.length?groups.slice(0,resultLimit).map(group=>`<section class="location-group"><h3>${esc(group.name)}<small>${esc(group.country)}${group.region!==group.country?' · '+esc(group.region):''}</small></h3>${group.cameras.map(cam=>`<button class="camera-option" data-camera="${esc(cam.id)}">${cam.type==='location'?'<span class="location-symbol" aria-hidden="true">⌁</span>':`<img src="./assets/${esc(cam.art)}" alt="" width="68" height="51" loading="lazy">`}<span><strong>${esc(cam.name)}</strong>${cam.type==='location'?'<small>Location only · no webcam integrated</small>':`<small>${esc(cam.provider)}</small><small>${esc(accessLabel(cam))}</small>`}</span><span aria-label="${state.cameras[selectedSlot]===cam.id?'Selected':'Select'}">${state.cameras[selectedSlot]===cam.id?'✓':'↗'}</span></button>`).join('')}</section>`).join('')+(groups.length>resultLimit?'<button class="button more-locations" id="more-locations">Show more locations</button>':''):'<p class="empty-results">No matching places. Try another search or change the filters.</p>';
  if(reset) $('#camera-results').scrollTop=0;
}
function updateRegions() {
  region='All';
  const regions=[...new Set(cameras.filter(c=>country==='All'||c.country===country).map(c=>c.region))].sort((a,b)=>a.localeCompare(b,'en'));
  $('#region-filter').innerHTML='<option value="All">All regions</option>'+regions.map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('');
}
function openPicker(index) {
  selectedSlot=index;country='All';provider='All';access='all';$('#search').value='';$('#access-filter').value='all';$('#provider-filter').innerHTML=['All',...new Set(cameras.flatMap(cameraProviders))].sort((a,b)=>a==='All'?-1:b==='All'?1:a.localeCompare(b)).map(name=>`<option value="${esc(name)}">${esc(name==='All'?'All providers':name)}</option>`).join('');
  $('#country-filters').innerHTML=['All',...[...new Set(cameras.map(c=>c.country))].sort((a,b)=>a.localeCompare(b,'en'))].map(name=>`<button data-country="${esc(name)}" aria-pressed="${name===country}">${esc(name)}</button>`).join('');
  updateRegions();
  renderResults();$('#picker').showModal();$('#search').focus();
}
const demoContact = '<h3>Rights & privacy contact</h3><p><code>rights@snowcamdash.example</code> — demo placeholder only. This address is not active and cannot receive requests. A working public contact must be configured before launch.</p><p>For a future request, include the webcam or page URL, your relationship to the content, and the correction, removal or privacy action requested. Do not include sensitive documents in an initial enquiry.</p>';
const info = {
  about: {
    title: 'Less scrolling. More mountain time.',
    body: '<p>Your mountain webcam dashboard. Compare mountain places that matter to you, side by side. Plan your next adventure. Start with three or six empty panels, select a webcam for each, and return to your saved view next time.</p><h3>A first look</h3><p>This demo includes individual webcams, resort webcam directories and locations without an integrated webcam. These locations are labelled explicitly. There is no account, and no advertising or analytics added by SnowCamDash. After you select a webcam, its preview is an original illustration, not a photograph of the location.</p><p>Mountain conditions change quickly. Always check official forecasts and safety bulletins before heading out.</p>',
  },
  status: {
    title: 'Know what each status means.',
    body: '<p>A loaded provider does not prove that a webcam is showing current images.</p><ul><li><strong>Green — online:</strong> a provider API confirmed the status within the last two minutes.</li><li><strong>Red — offline:</strong> a provider API confirmed an interruption within the last two minutes.</li><li><strong>Grey — unverified:</strong> no recent, reliable confirmation is available.</li></ul><p>This dashboard has no status API, so camera indicators stay grey even when images are visible. “Frame requested” refers only to loading the provider page.</p><p>If nothing appears, try “Reload provider” or open the original source.</p>',
  },
  privacy: {
    title: 'You choose what loads.',
    body: '<h3>Before enabling a webcam</h3><p>SnowCamDash loads only its own files, with no remote fonts, ads or analytics. Your browser stores the layout and webcam IDs locally under <code>snowcamdash:v1</code>. The hosting provider may process standard access logs.</p><h3>When you select a webcam</h3><p>An in-page source gets a local illustrated preview. Enable it to load its camera view or source website in the panel. Technically blocked sources show an external link. Selecting a source does not contact its provider.</p><h3>When you press “Enable webcam”</h3><p>You allow that external provider to load. The provider shown on the panel receives your IP address and technical browser data and may use cookies or other identifiers. YouTube uses youtube-nocookie.com, which does not eliminate all data processing.</p><p>Read the privacy notices from ' + external('https://policies.google.com/privacy', 'Google / YouTube') + ' and ' + external('https://www.foto-webcam.eu/impressum/', 'Foto-Webcam.eu') + '. Provider activation lasts only for this visit and is not saved. Changing the camera view pauses it and requires a new activation. Providers can load additional third parties; consult the original source for its current privacy and cookie notices. This control does not replace any legally required consent process.</p><h3>Stop and reset</h3><p>“Stop” removes one provider; “Stop all providers” removes them all. This cannot erase data already sent to the provider. Resetting below clears your local preferences and returns every panel to its empty state.</p><button class="button" id="clear-preferences">Clear preferences and reset</button>' + demoContact,
  },
  legal: { title: 'Sources, privacy and responsible use.', body: '<p>SnowCamDash is an independent technical demo, not an official resort service. Rights in third-party images remain with their owners. Attribution and technical availability do not establish permission for embedding or commercial use.</p><p>Some webcam sources still require permission or terms review. This demo is not presented as cleared for commercial publication. We do not bypass framing restrictions, record streams or re-host footage. If a source becomes unavailable, use its original website.</p><h3>Privacy and publication</h3><p>No advertising or analytics is added by SnowCamDash. External providers may process data after you enable them. The activation control is not a certified consent management platform and does not certify GDPR compliance.</p><p>Before a public commercial launch, the publisher must provide their identity and a public privacy/removal contact, document purposes, legal bases, retention and international transfers, and complete provider-specific privacy and rights reviews. These publication details are not yet configured in this demo.</p><h3>Mountain safety</h3><p>Webcams are a visual reference, not evidence of safe snow, open pistes or safe avalanche conditions. Images may be delayed. Consult official resort information, weather forecasts and avalanche bulletins before travel.</p>' + demoContact },
  sources: { title: 'Good views. Proper credit.', body: '' },
  unavailable: {
    title: 'This view is taking a break.',
    body: '<p>This webcam provider is temporarily unavailable. Open the original source or choose another webcam for your dashboard.</p>',
  },
};
function showInfo(key) {
  const content = info[key];
  if (!content) return;
  $('#info-title').textContent = content.title;
  $('#info-content').innerHTML = key === 'sources' ? `<p>This demo loads public camera embeds and source websites inside frames when no technical framing block was found. Technical availability does not establish reuse permission. Some sources retain unverified or restrictive rights; these are flagged in the source records for production review. We do not download, record or re-stream videos. Source references and terms are documented in the source records. Foto-Webcam.eu providers show periodically updated photographs rather than continuous video.</p><ul>${cameras.filter(cam=>cam.type!=='location').map(cam => `<li>${external(cam.sourceUrl, esc(`${cam.location} — ${cam.name}`))}<br>${esc(cam.credit)} · ${cam.rights.termsUrl?external(cam.rights.termsUrl, 'Provider terms'):'Embed permission not verified'} · ${esc(accessLabel(cam))}</li>`).join('')}</ul><p>Source checks are dated individually in the source records. Availability may change. Content rights remain with their respective owners.</p><p>Valtline-issued embeds still require a site-specific code. Some demo photographs use public image endpoints. This does not constitute registration or permission to use an official widget; the actual provider is shown on each panel. Workbook openness colours describe reuse evidence, independently of camera uptime. Resort and discovery links do not grant permission to copy images.</p>${demoContact}` : content.body;
  $('#info-dialog').showModal();
}

document.addEventListener('click', async event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-close')){button.closest('dialog').close();return;}
  if(button.dataset.info){showInfo(button.dataset.info);return;}
  if(button.dataset.layout){state.layout=Number(button.dataset.layout);persist();renderGrid();return;}
  if(button.dataset.country){country=button.dataset.country;document.querySelectorAll('[data-country]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.country===country));updateRegions();renderResults();return;}
  if(button.id==='more-locations'){resultLimit+=80;renderResults(false);$('#more-locations')?.focus();return;}
  if(button.dataset.camera){stop(selectedSlot);state.cameras[selectedSlot]=button.dataset.camera;persist();renderGrid();$('#picker').close();grid.querySelector(`[data-slot="${selectedSlot}"] [data-action="choose"]`).focus();toast('A new perspective. Your view has been updated.');return;}
  if(button.dataset.action){
    const index=Number(button.closest('[data-slot]').dataset.slot);
    if(button.dataset.action==='choose')openPicker(index);
    if(button.dataset.action==='activate'||button.dataset.action==='reload')activate(index);
    if(button.dataset.action==='stop')stop(index,true);
    if(button.dataset.action==='expand'){
      const frame=grid.querySelector(`[data-slot="${index}"] .provider-area`);
      try{if(!frame?.requestFullscreen)throw new Error();await frame.requestFullscreen();}catch{toast('Use the full-screen button inside the provider.');}
    }
  }
  if(button.id==='clear-preferences'||button.id==='reset-view'){
    stopAll();try{localStorage.removeItem(STORAGE_KEY);}catch{}
    viewSelections.clear();state=normalizeState(null,cameras);history.replaceState(null,'',location.pathname+location.search);if(cameras.length)renderGrid();$('#info-dialog').close();toast('Preferences cleared. Start with a fresh view.');
  }
});
document.addEventListener('change',event=>{
 if(!event.target.matches('.view-select'))return;
 const index=Number(event.target.closest('[data-slot]').dataset.slot);
 const cam=cameras.find(c=>c.id===state.cameras[index]);
 const wasActive=active.has(index);
 viewSelections.set(index,Number(event.target.value));
 event.target.closest('[data-slot]').querySelector('.provider-name').textContent=selectedView(cam,index).provider||cam.provider;
 if(wasActive){stop(index);toast('View changed. Enable this provider to continue.');}
});
$('#search').addEventListener('input',renderResults);
$('#provider-filter').addEventListener('change',event=>{provider=event.target.value;renderResults();});
$('#region-filter').addEventListener('change',event=>{region=event.target.value;renderResults();});
$('#access-filter').addEventListener('change',event=>{access=event.target.value;renderResults();});
$('#pause-all').addEventListener('click',stopAll);
$('#share').addEventListener('click',async()=>{
  const url=new URL(location.href);url.hash=shareHash(state);
  try{await navigator.clipboard.writeText(url.href);toast('Your view link has been copied.');}
  catch{$('#info-title').textContent='Share your view';$('#info-content').innerHTML='<p>Copy this link to share your layout and webcam choices.</p><input class="share-input" aria-label="Shareable link" readonly>';$('#info-content input').value=url.href;$('#info-dialog').showModal();$('#info-content input').select();}
});
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}));
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dialog.close();}}));
window.addEventListener('hashchange',()=>{const shared=stateFromHash(location.hash,cameras);if(shared){for(const index of [...active.keys()])stop(index);state=shared;persist();renderGrid();}});

async function init(){
  try{
    const [sources,places]=await Promise.all(['cameras','locations'].map(async name=>{
      const response=await fetch(new URL(`../data/${name}.json`,import.meta.url));
      if(!response.ok)throw new Error('Sources unavailable');
      return response.json();
    }));
    if(!Array.isArray(sources)||sources.length<6||!Array.isArray(places.entries))throw new Error('Invalid sources');
    cameras=withLocations(sources,places.entries);
    let saved=null;try{saved=JSON.parse(localStorage.getItem(STORAGE_KEY));}catch{canStore=false;}
    state=stateFromHash(location.hash,cameras)||normalizeState(saved,cameras);persist();renderGrid();
  }catch{
    grid.innerHTML='<div class="error-notice"><strong>Webcam sources are unavailable.</strong><p>Check your connection and reload the page.</p><button class="button" id="retry-catalog">Try again</button></div>';
    document.querySelectorAll('[data-layout],#share').forEach(b=>b.disabled=true);
    $('#retry-catalog').addEventListener('click',()=>location.reload());
  }
}
init();

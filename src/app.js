import { STORAGE_KEY, normalizeState, stateFromHash, shareHash, filterCameras, cameraStatus } from './state.js';

const $ = selector => document.querySelector(selector);
const grid = $('#camera-grid');
let cameras = [], state, selectedSlot = 0, country = 'All', toastTimer;
let canStore = true;
const active = new Map();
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
  const detail=status==='unknown'?'No status API is available. Loading the player does not confirm up-to-date images.':`Provider API check: ${cam.health.checkedAt}`;
  return `<span class="status ${status}" title="${esc(detail)}"><span class="status-dot"></span>${label}</span>`;
}
function placeholder(cam) {
  return `<img class="landscape" src="./assets/${esc(cam.art)}" alt="" width="640" height="480"><span class="preview-label">ILLUSTRATED PREVIEW</span><div class="activation"><button class="play-button" data-action="activate">${play} Enable webcam</button><p>Load the ${esc(cam.provider)} player and share your IP address and browser data with the provider.<br><button class="text-button" data-info="privacy">About external players</button></p></div>`;
}
function card(cam,index) {
  const article=document.createElement('article'); article.className='camera-card';article.dataset.slot=index;article.setAttribute('aria-labelledby',`camera-title-${index}`);
  if (!cam) {
    article.classList.add('empty-card');
    article.innerHTML=`<div class="empty-top"><span>YOUR NEXT VIEW</span><span class="slot-number">0${index+1}</span></div><button class="empty-select" data-action="choose" aria-label="Select a webcam for panel ${index+1}"><span class="empty-plus" aria-hidden="true">+</span><span class="empty-title" id="camera-title-${index}">Select a webcam</span><span>Pick a mountain. Make it your view.</span></button><p class="empty-footnote">Your mountain day starts here.</p>`;
    return article;
  }
  article.innerHTML=`<div class="card-top"><div class="card-country"><span>${esc(cam.country)} / ${esc(cam.region)}</span><span class="slot-number">0${index+1}</span></div><div class="card-title-row"><h3 id="camera-title-${index}">${esc(cam.location)}</h3><button class="change-button" data-action="choose" aria-label="Change webcam ${index+1}: ${esc(cam.location)}" title="Select another webcam">${arrow}</button></div><p class="card-subtitle">${esc(cam.name)}</p></div><div class="player-area">${placeholder(cam)}</div><div class="card-bottom"><div class="status-line">${statusMarkup(cam)}<span class="player-message">Player paused</span></div><div class="credits">${external(cam.creditUrl,esc(cam.credit))}${external(cam.sourceUrl,'Original source ↗')}</div><div class="player-tools" hidden><button class="text-button" data-action="stop">Stop</button><button class="text-button" data-action="reload">Reload player</button><button class="text-button" data-action="expand">Expand</button></div></div>`;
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
  if(!cam?.embedUrl){ showInfo('unavailable');return; }
  if(active.has(index))clearTimeout(active.get(index).timer);
  const frame=document.createElement('iframe');
  frame.title=`${cam.location} — ${cam.name} (${cam.provider})`;
  frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.allowFullscreen=true;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  const message=element.querySelector('.player-message');
  message.textContent='Loading…';
  const entry={id:cam.id,timer:setTimeout(()=>{message.textContent='No picture? Open the source ↗';},15000)};
  active.set(index,entry);
  frame.addEventListener('load',()=>{
    if(active.get(index)!==entry)return;
    clearTimeout(entry.timer);
    message.textContent='Player requested';
    // Cross-origin frames cannot tell us whether the stream is really live.
  });
  frame.addEventListener('error',()=>{clearTimeout(entry.timer);message.textContent='Player error · open source';});
  frame.src=cam.embedUrl;
  element.querySelector('.player-area').replaceChildren(frame);
  element.querySelector('.player-tools').hidden=false;
  updateControls();
}
function stop(index, focus=false) {
  const entry=active.get(index); if(entry)clearTimeout(entry.timer);active.delete(index);
  const element=grid.querySelector(`[data-slot="${index}"]`);if(!element)return;
  const cam=cameras.find(c=>c.id===state.cameras[index]);
  if(!cam){updateControls();return;}
  element.querySelector('.player-area').innerHTML=placeholder(cam);
  element.querySelector('.player-message').textContent='Player paused';
  element.querySelector('.player-tools').hidden=true;
  updateControls(); if(focus)element.querySelector('[data-action="activate"]').focus();
}
function stopAll() { for(const index of [...active.keys()])stop(index);toast('All players have been stopped.'); }

function renderResults() {
  const results=filterCameras(cameras,$('#search').value,country);
  $('#result-count').textContent=`${results.length} webcams in the catalog`;
  $('#camera-results').innerHTML=results.length?results.map(cam=>`<button class="camera-option" data-camera="${esc(cam.id)}"><img src="./assets/${esc(cam.art)}" alt="" width="68" height="51"><span><strong>${esc(cam.location)}</strong><small>${esc(cam.country)} · ${esc(cam.name)}</small></span><span aria-label="${state.cameras[selectedSlot]===cam.id?'Selected':'Select'}">${state.cameras[selectedSlot]===cam.id?'✓':'↗'}</span></button>`).join(''):'<p class="empty-results">No webcams found. Try another place or choose “All”.</p>';
}
function openPicker(index) {
  selectedSlot=index;country='All';$('#search').value='';
  $('#country-filters').innerHTML=['All',...new Set(cameras.map(c=>c.country))].map(name=>`<button data-country="${esc(name)}" aria-pressed="${name===country}">${esc(name)}</button>`).join('');
  renderResults();$('#picker').showModal();$('#search').focus();
}
const info = {
  about: {
    title: 'Less scrolling. More mountain time.',
    body: '<p>Compare your favourite mountain views on one page and choose where to ski. Start with three or six empty panels, select a webcam for each, and return to your saved view next time.</p><h3>A first look</h3><p>This demo has a small catalog, no account, and no advertising or analytics added by SnowCamDash. After you select a webcam, its preview is an original illustration, not a photograph of the location.</p><p>Mountain conditions change quickly. Always check official forecasts and safety bulletins before heading out.</p>',
  },
  status: {
    title: 'Know what each status means.',
    body: '<p>A loaded player does not prove that a webcam is showing current images.</p><ul><li><strong>Green — online:</strong> a provider API confirmed the status within the last two minutes.</li><li><strong>Red — offline:</strong> a provider API confirmed an interruption within the last two minutes.</li><li><strong>Grey — unverified:</strong> no recent, reliable confirmation is available.</li></ul><p>This catalog has no status API, so camera indicators stay grey even when images are visible. “Player requested” refers only to loading the player page.</p><p>If nothing appears, try “Reload player” or open the original source.</p>',
  },
  privacy: {
    title: 'You choose what loads.',
    body: '<h3>Before enabling a webcam</h3><p>SnowCamDash loads only its own files, with no remote fonts, ads or analytics. Your browser stores the layout and webcam IDs locally under <code>snowcamdash:v1</code>. The hosting provider may process standard access logs.</p><h3>When you select a webcam</h3><p>A local illustrated preview appears. Selecting a camera does not contact its provider.</p><h3>When you press “Enable webcam”</h3><p>You allow that external player to load. Its provider receives your IP address and technical browser data and may use cookies or other identifiers. YouTube uses youtube-nocookie.com, which does not eliminate all data processing.</p><p>Read the privacy notices from ' + external('https://policies.google.com/privacy', 'Google / YouTube') + ' and ' + external('https://www.foto-webcam.eu/impressum/', 'Foto-Webcam.eu') + '. Player activation lasts only for this visit and is not saved.</p><h3>Stop and reset</h3><p>“Stop” removes one player; “Stop all players” removes them all. This cannot erase data already sent to the provider. Resetting below clears your local preferences and returns every panel to its empty state.</p><button class="button" id="clear-preferences">Clear preferences and reset</button>',
  },
  sources: { title: 'Good views. Proper credit.', body: '' },
  unavailable: {
    title: 'This view is taking a break.',
    body: '<p>This webcam provider is temporarily unavailable. Open the original source or choose another webcam from the catalog.</p>',
  },
};
function showInfo(key) {
  const content = info[key];
  if (!content) return;
  $('#info-title').textContent = content.title;
  $('#info-content').innerHTML = key === 'sources' ? `<p>We display official players without downloading, recording or re-streaming their videos. Source references and terms are documented in the catalog. Foto-Webcam.eu players show periodically updated photographs rather than continuous video.</p><ul>${cameras.map(cam => `<li>${external(cam.sourceUrl, esc(`${cam.location} — ${cam.name}`))}<br>${esc(cam.credit)} · ${external(cam.rights.termsUrl, 'Player terms')}</li>`).join('')}</ul><p>Last catalog review: 22 November 2026. Availability may change. Content rights remain with their respective owners.</p><p>World Ski Cams was unavailable during technical checks; feratel requires a partnership to be activated. Neither is an active source in this demo.</p><p>To report a source or request removal: ${external('https://github.com/danioxoli/SnowCamDash/issues', 'project issues on GitHub')} (repository access required).</p>` : content.body;
  $('#info-dialog').showModal();
}

document.addEventListener('click', async event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-close')){button.closest('dialog').close();return;}
  if(button.dataset.info){showInfo(button.dataset.info);return;}
  if(button.dataset.layout){state.layout=Number(button.dataset.layout);persist();renderGrid();return;}
  if(button.dataset.country){country=button.dataset.country;document.querySelectorAll('[data-country]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.country===country));renderResults();return;}
  if(button.dataset.camera){stop(selectedSlot);state.cameras[selectedSlot]=button.dataset.camera;persist();renderGrid();$('#picker').close();grid.querySelector(`[data-slot="${selectedSlot}"] [data-action="choose"]`).focus();toast('A new perspective. Your view has been updated.');return;}
  if(button.dataset.action){
    const index=Number(button.closest('[data-slot]').dataset.slot);
    if(button.dataset.action==='choose')openPicker(index);
    if(button.dataset.action==='activate'||button.dataset.action==='reload')activate(index);
    if(button.dataset.action==='stop')stop(index,true);
    if(button.dataset.action==='expand'){
      const frame=grid.querySelector(`[data-slot="${index}"] iframe`);
      try{if(!frame?.requestFullscreen)throw new Error();await frame.requestFullscreen();}catch{toast('Use the full-screen button inside the player.');}
    }
  }
  if(button.id==='clear-preferences'){
    stopAll();try{localStorage.removeItem(STORAGE_KEY);}catch{}
    state=normalizeState(null,cameras);history.replaceState(null,'',location.pathname+location.search);if(cameras.length)renderGrid();$('#info-dialog').close();toast('Preferences cleared. Start with a fresh view.');
  }
});
$('#search').addEventListener('input',renderResults);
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
    const response=await fetch(new URL('../data/cameras.json',import.meta.url));if(!response.ok)throw new Error('Catalog unavailable');
    cameras=await response.json();
    if(!Array.isArray(cameras)||cameras.length<6)throw new Error('Invalid catalog');
    let saved=null;try{saved=JSON.parse(localStorage.getItem(STORAGE_KEY));}catch{canStore=false;}
    state=stateFromHash(location.hash,cameras)||normalizeState(saved,cameras);persist();renderGrid();
  }catch{
    grid.innerHTML='<div class="error-notice"><strong>The catalog is unavailable.</strong><p>Check your connection and reload the page.</p><button class="button" id="retry-catalog">Try again</button></div>';
    document.querySelectorAll('[data-layout],#share').forEach(b=>b.disabled=true);
    $('#retry-catalog').addEventListener('click',()=>location.reload());
  }
}
init();

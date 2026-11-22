import { STORAGE_KEY, normalizeState, stateFromHash, shareHash, filterCameras, cameraStatus } from './state.js';

const $ = selector => document.querySelector(selector);
const grid = $('#camera-grid');
let cameras = [], state, selectedSlot = 0, country = 'Tutti', toastTimer;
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
  note.innerHTML=`<span class="small-dot"></span> ${canStore?'La tua selezione, salvata su questo dispositivo.':'Memoria del browser non disponibile. Condividi il link per salvare la vista.'}`;
  if(location.hash.includes('cams=')) history.replaceState(null,'',`#${shareHash(state)}`);
}
function statusMarkup(cam) {
  const status=cameraStatus(cam.health);
  const label={unknown:'Stato non verificabile',online:'Attiva · confermata',offline:'Offline · confermata'}[status];
  const detail=status==='unknown'?'Nessuna API di stato disponibile. Il caricamento del player non conferma immagini aggiornate.':`Controllo API del fornitore: ${cam.health.checkedAt}`;
  return `<span class="status ${status}" title="${esc(detail)}"><span class="status-dot"></span>${label}</span>`;
}
function placeholder(cam) {
  return `<img class="landscape" src="./assets/${esc(cam.art)}" alt="" width="640" height="480"><span class="preview-label">PANORAMA ILLUSTRATO</span><div class="activation"><button class="play-button" data-action="activate">${play} Attiva webcam</button><p>Carica il player di ${esc(cam.provider)} e condividi con il servizio IP e dati del browser.<br><button class="text-button" data-info="privacy">Informazioni sui player</button></p></div>`;
}
function card(cam,index) {
  const article=document.createElement('article'); article.className='camera-card';article.dataset.slot=index;article.setAttribute('aria-labelledby',`camera-title-${index}`);
  article.innerHTML=`<div class="card-top"><div class="card-country"><span>${esc(cam.country)} / ${esc(cam.region)}</span><span class="slot-number">0${index+1}</span></div><div class="card-title-row"><h3 id="camera-title-${index}">${esc(cam.location)}</h3><button class="change-button" data-action="choose" aria-label="Cambia webcam ${index+1}: ${esc(cam.location)}" title="Scegli un'altra webcam">${arrow}</button></div><p class="card-subtitle">${esc(cam.name)}</p></div><div class="player-area">${placeholder(cam)}</div><div class="card-bottom"><div class="status-line">${statusMarkup(cam)}<span class="player-message">Player in pausa</span></div><div class="credits">${external(cam.creditUrl,esc(cam.credit))}${external(cam.sourceUrl,'Fonte originale ↗')}</div><div class="player-tools" hidden><button class="text-button" data-action="stop">Interrompi</button><button class="text-button" data-action="reload">Ricarica player</button><button class="text-button" data-action="expand">Espandi</button></div></div>`;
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
    if(!element || element.dataset.camera!==cam.id) {
      const next=card(cam,index);next.dataset.camera=cam.id;
      if(element)element.replaceWith(next);else grid.append(next);
    }
  }
  document.querySelectorAll('[data-layout]').forEach(button=>button.setAttribute('aria-pressed',Number(button.dataset.layout)===state.layout));
  $('#view-count').textContent=`0${state.layout} webcam`;
  updateControls();
}
function activate(index) {
  const cam=cameras.find(c=>c.id===state.cameras[index]);
  const element=grid.querySelector(`[data-slot="${index}"]`);
  if(!cam.embedUrl){ showInfo('unavailable');return; }
  if(active.has(index))clearTimeout(active.get(index).timer);
  const frame=document.createElement('iframe');
  frame.title=`${cam.location} — ${cam.name} (${cam.provider})`;
  frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.allowFullscreen=true;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  const message=element.querySelector('.player-message');
  message.textContent='Caricamento…';
  const entry={id:cam.id,timer:setTimeout(()=>{message.textContent='Non si vede? Apri la fonte ↗';},15000)};
  active.set(index,entry);
  frame.addEventListener('load',()=>{
    if(active.get(index)!==entry)return;
    clearTimeout(entry.timer);
    message.textContent='Player richiesto';
    // Cross-origin frames cannot tell us whether the stream is really live.
  });
  frame.addEventListener('error',()=>{clearTimeout(entry.timer);message.textContent='Errore player · apri la fonte';});
  frame.src=cam.embedUrl;
  element.querySelector('.player-area').replaceChildren(frame);
  element.querySelector('.player-tools').hidden=false;
  updateControls();
}
function stop(index, focus=false) {
  const entry=active.get(index); if(entry)clearTimeout(entry.timer);active.delete(index);
  const element=grid.querySelector(`[data-slot="${index}"]`);if(!element)return;
  const cam=cameras.find(c=>c.id===state.cameras[index]);
  element.querySelector('.player-area').innerHTML=placeholder(cam);
  element.querySelector('.player-message').textContent='Player in pausa';
  element.querySelector('.player-tools').hidden=true;
  updateControls(); if(focus)element.querySelector('[data-action="activate"]').focus();
}
function stopAll() { for(const index of [...active.keys()])stop(index);toast('Tutti i player sono stati interrotti.'); }

function renderResults() {
  const results=filterCameras(cameras,$('#search').value,country);
  $('#result-count').textContent=`${results.length} webcam disponibili nel catalogo`;
  $('#camera-results').innerHTML=results.length?results.map(cam=>`<button class="camera-option" data-camera="${esc(cam.id)}"><img src="./assets/${esc(cam.art)}" alt="" width="68" height="51"><span><strong>${esc(cam.location)}</strong><small>${esc(cam.country)} · ${esc(cam.name)}</small></span><span aria-label="${state.cameras[selectedSlot]===cam.id?'Selezionata':'Seleziona'}">${state.cameras[selectedSlot]===cam.id?'✓':'↗'}</span></button>`).join(''):'<p class="empty-results">Nessuna webcam trovata. Prova un’altra località o seleziona “Tutti”.</p>';
}
function openPicker(index) {
  selectedSlot=index;country='Tutti';$('#search').value='';
  $('#country-filters').innerHTML=['Tutti',...new Set(cameras.map(c=>c.country))].map(name=>`<button data-country="${esc(name)}" aria-pressed="${name===country}">${esc(name)}</button>`).join('');
  renderResults();$('#picker').showModal();$('#search').focus();
}
const info={
  about:{title:'Una finestra sulle montagne.',body:'<p>SnowCamDash riunisce i tuoi panorami preferiti in una dashboard essenziale. Scegli tre o sei webcam, cambia località e ritrova la selezione alla prossima visita.</p><h3>Una prima traccia</h3><p>Questa è la prima demo: un piccolo catalogo, nessun account, nessuna pubblicità e nessuna analisi del traffico aggiunta da SnowCamDash. Le immagini prima dell’attivazione sono illustrazioni originali, non fotografie dei luoghi.</p><p>Le condizioni in montagna cambiano rapidamente: consulta sempre i bollettini ufficiali prima di un’escursione.</p>'},
  status:{title:'Un colore, un’informazione.',body:'<p>Caricare un player non significa che la webcam stia trasmettendo immagini aggiornate.</p><ul><li><strong>Verde — attiva:</strong> un’API del fornitore ha confermato lo stato negli ultimi due minuti.</li><li><strong>Rosso — offline:</strong> un’API del fornitore ha confermato l’interruzione negli ultimi due minuti.</li><li><strong>Grigio — non verificabile:</strong> manca una conferma recente e affidabile.</li></ul><p>Il catalogo attuale non dispone di un’API di stato: le webcam rimangono grigie anche quando il video è visibile. “Player richiesto” indica solo il caricamento della pagina del player.</p><p>Se il video non parte, prova “Ricarica player” oppure apri la fonte originale.</p>'},
  privacy:{title:'La scelta resta tua.',body:'<h3>Prima di attivare una webcam</h3><p>SnowCamDash carica solo file del sito, senza font remoti, pubblicità o analytics. Il browser conserva localmente il layout e gli ID delle webcam con la chiave <code>snowcamdash:v1</code>. Il gestore dell’hosting può trattare i normali log di accesso.</p><h3>Quando premi “Attiva webcam”</h3><p>Autorizzi il caricamento del singolo player esterno. Il fornitore riceve il tuo indirizzo IP e dati tecnici del browser e può usare cookie o altri identificatori. Per YouTube usiamo il dominio youtube-nocookie.com; questo non elimina ogni trattamento di dati.</p><p>Consulta le informative di '+external('https://policies.google.com/privacy','Google / YouTube')+' e '+external('https://www.foto-webcam.eu/impressum/','Foto-Webcam.eu')+'. La scelta di caricare un player vale per questa visita e non viene salvata.</p><h3>Interrompere e cancellare</h3><p>“Interrompi” rimuove il player dalla pagina; “Interrompi i player” li rimuove tutti. Non può cancellare dati già inviati al fornitore. Puoi ripristinare la selezione e rimuovere le preferenze locali qui sotto.</p><button class="button" id="clear-preferences">Cancella preferenze e ripristina</button>'},
  sources:{title:'Panorami, con il giusto credito.',body:''},
  unavailable:{title:'Una vista in attesa.',body:'<p>Il fornitore di questa webcam è temporaneamente indisponibile. Puoi aprire la fonte originale oppure scegliere un’altra webcam dal catalogo.</p>'},
};
function showInfo(key) {
  const content=info[key];if(!content)return;
  $('#info-title').textContent=content.title;
  $('#info-content').innerHTML=key==='sources'?`<p>Mostriamo i player dei fornitori senza scaricare, registrare o ritrasmettere i video. Le condizioni e i riferimenti di ciascuna fonte sono registrati nel catalogo. I player Foto-Webcam.eu mostrano fotografie aggiornate periodicamente, non un video continuo.</p><ul>${cameras.map(cam=>`<li>${external(cam.sourceUrl,esc(`${cam.location} — ${cam.name}`))}<br>${esc(cam.credit)} · ${external(cam.rights.termsUrl,'Condizioni del player')}</li>`).join('')}</ul><p>Ultima revisione del catalogo: 22 novembre 2026. La disponibilità del video può cambiare. I diritti sui contenuti restano ai rispettivi titolari.</p><p>World Ski Cams è risultato irraggiungibile durante la verifica tecnica; feratel richiede l’attivazione della partnership. Nessuno dei due viene usato come fonte attiva nella demo.</p><p>Per segnalare una fonte o richiederne la rimozione: ${external('https://github.com/danioxoli/SnowCamDash/issues','segnalazioni del progetto su GitHub')} (accesso alla repository necessario).</p>`:content.body;
  $('#info-dialog').showModal();
}

document.addEventListener('click', async event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-close')){button.closest('dialog').close();return;}
  if(button.dataset.info){showInfo(button.dataset.info);return;}
  if(button.dataset.layout){state.layout=Number(button.dataset.layout);persist();renderGrid();return;}
  if(button.dataset.country){country=button.dataset.country;document.querySelectorAll('[data-country]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.country===country));renderResults();return;}
  if(button.dataset.camera){stop(selectedSlot);state.cameras[selectedSlot]=button.dataset.camera;persist();renderGrid();$('#picker').close();grid.querySelector(`[data-slot="${selectedSlot}"] [data-action="choose"]`).focus();toast('Un nuovo punto di vista. Selezione salvata.');return;}
  if(button.dataset.action){
    const index=Number(button.closest('[data-slot]').dataset.slot);
    if(button.dataset.action==='choose')openPicker(index);
    if(button.dataset.action==='activate'||button.dataset.action==='reload')activate(index);
    if(button.dataset.action==='stop')stop(index,true);
    if(button.dataset.action==='expand'){
      const frame=grid.querySelector(`[data-slot="${index}"] iframe`);
      try{if(!frame?.requestFullscreen)throw new Error();await frame.requestFullscreen();}catch{toast('Usa il pulsante schermo intero nel player.');}
    }
  }
  if(button.id==='clear-preferences'){
    stopAll();try{localStorage.removeItem(STORAGE_KEY);}catch{}
    state=normalizeState(null,cameras);history.replaceState(null,'',location.pathname+location.search);renderGrid();$('#info-dialog').close();toast('Preferenze cancellate. Vista iniziale ripristinata.');
  }
});
$('#search').addEventListener('input',renderResults);
$('#pause-all').addEventListener('click',stopAll);
$('#share').addEventListener('click',async()=>{
  const url=new URL(location.href);url.hash=shareHash(state);
  try{await navigator.clipboard.writeText(url.href);toast('Link della tua vista copiato.');}
  catch{$('#info-title').textContent='Condividi la tua vista';$('#info-content').innerHTML='<p>Copia questo link: include il layout e la tua selezione di webcam.</p><input class="share-input" aria-label="Link da condividere" readonly>';$('#info-content input').value=url.href;$('#info-dialog').showModal();$('#info-content input').select();}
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
    grid.innerHTML='<div class="error-notice"><strong>Il catalogo non è disponibile.</strong><p>Controlla la connessione e ricarica la pagina.</p><button class="button" id="retry-catalog">Riprova</button></div>';
    document.querySelectorAll('[data-layout],#share').forEach(b=>b.disabled=true);
    $('#retry-catalog').addEventListener('click',()=>location.reload());
  }
}
init();

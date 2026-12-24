import './style.css';
import './constellation.css';
import './album.css';
import './carta-frame.css';
import { mountSnowglobe } from './snowglobe';
import { mountCasa } from './casa';
import { mountAgreement } from './agreement';
import { mountPelicula } from './pelicula';
import { mountExperiencia } from './dias';
import { mountVela } from './vela';
import { mountBoleto } from './boleto';
import { mountCajita } from './cajita';
import { mountMission } from './mission';
let disposeMission: (() => void) | undefined;
let disposeVela: (() => void) | undefined;
let disposeBoleto: (() => void) | undefined;
let disposeCajita: (() => void) | undefined;
let disposeSnowglobe: (() => void) | undefined;
let disposeCarta: (() => void) | undefined;
let disposeCasa: (() => void) | undefined;
let disposeAgreement: (() => void) | undefined;
let disposePelicula: (() => void) | undefined;
let disposeExperiencia: (() => void)[] = [];
import type { Block, Gift } from './shared';

type Day = { day:number; status:'locked'|'available'|'opened'|'preview'; cover:string; coverMediaId?:string|null; palette:string; wrap:string; today:boolean };
type Calendar = { date:string; greeting:string; settings:Record<string,string>; days:Day[]; openedCount:number; preview:boolean; extra?:{day:number} };
const app = document.querySelector<HTMLElement>('#app')!;
const preview = new URLSearchParams(location.search).has('preview') || location.pathname === '/preview';
const previewChannel = preview && 'BroadcastChannel' in window ? new BroadcastChannel('ana-calendar-preview') : null;
let calendar:Calendar|null = null;
let responses:Record<string,unknown> = {};
let photoRefreshTimers:number[]=[];
let effects = localStorage.getItem('ana-effects') !== 'off';
let constellationAudio:AudioContext|undefined;
function mountAmbientSparkles(){
  const path=location.pathname.replace(/\/+$/,'')||'/';
  if(!document.body.classList.contains('guest-body')||!['/','/preview'].includes(path)||document.querySelector('.ambient-sparkles'))return;
  const layer=document.createElement('div');
  layer.className='ambient-sparkles';
  layer.setAttribute('aria-hidden','true');
  const symbols=['✧','✦','❄','♡','·'];
  const tints=['#fffaf0','#f5d58c','#e4f0dc','#f2c4c2'];
  const count=matchMedia('(max-width:680px)').matches?13:24;
  for(let i=0;i<count;i++){
    const particle=document.createElement('span');
    const duration=5.5+Math.random()*8;
    particle.textContent=symbols[Math.floor(Math.random()*symbols.length)];
    particle.style.setProperty('--x',`${Math.random()*96+2}%`);
    particle.style.setProperty('--y',`${Math.random()*92+4}%`);
    particle.style.setProperty('--drift-x',`${Math.round((Math.random()-.5)*150)}px`);
    particle.style.setProperty('--drift-y',`${Math.round((Math.random()-.5)*120)}px`);
    particle.style.setProperty('--duration',`${duration.toFixed(2)}s`);
    particle.style.setProperty('--delay',`${(-Math.random()*duration).toFixed(2)}s`);
    particle.style.setProperty('--turn-start',`${Math.round((Math.random()-.5)*50)}deg`);
    particle.style.setProperty('--turn-end',`${Math.round((Math.random()-.5)*180)}deg`);
    particle.style.setProperty('--size',`${10+Math.random()*14}px`);
    particle.style.setProperty('--peak',`${(.3+Math.random()*.42).toFixed(2)}`);
    particle.style.setProperty('--tint',tints[Math.floor(Math.random()*tints.length)]);
    layer.appendChild(particle);
  }
  document.body.insertBefore(layer,document.body.firstChild);
}
mountAmbientSparkles();
const icons:Record<string,string> = {star:'✦',heart:'♡',note:'♫',moon:'☾',ribbon:'❀',camera:'▣',spark:'✧',flower:'✿',letter:'✉',book:'▤',sealed:'✦',plane:'✈',snowglobe:'❄'};
const esc = (v:unknown) => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const s = (d:Record<string,unknown>,k:string) => String(d[k]??'');
const arr = (v:unknown):string[] => Array.isArray(v)?v.map(String):[];
const fmt = (v:string) => esc(v).replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\*(.*?)\*/g,'<em>$1</em>').replace(/\n/g,'<br>');
const toast = (message:string) => { const el=document.querySelector<HTMLElement>('#toast')!;el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),3500);};
const api = async (path:string, init?:RequestInit):Promise<any> => { const res=await fetch(path,{credentials:'same-origin',...init}); const value:any=await res.json(); if(!res.ok) throw new Error(value.error||'No se pudo completar.'); return value; };
const post = (path:string,data?:unknown) => api(preview?`${path}${path.includes('?')?'&':'?'}preview=1`:path,{method:'POST',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
const media=(id:string)=>`/api/media/${encodeURIComponent(id)}${preview?'?preview=1':''}`;
const target=(day:number)=>`/api/gifts/${day}`;
const MAX_SHARED_PHOTOS=8;
async function optimizeSharedPhoto(file:File):Promise<Blob>{
  if(!file.type.startsWith('image/'))throw new Error('Elige un archivo de imagen.');
  if(file.size>30*1024*1024)throw new Error('La foto es muy grande. Prueba con una imagen de hasta 30 MB.');
  let image:ImageBitmap;
  try{image=await createImageBitmap(file)}catch{throw new Error('No pude abrir esa foto. Prueba con una imagen JPG o PNG.');}
  const scale=Math.min(1,1800/Math.max(image.width,image.height)),canvas=document.createElement('canvas');
  canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);image.close();
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(new Error('No pude preparar esta imagen. Prueba con otra foto.')),'image/webp',.84));
  if(blob.size>12*1024*1024)throw new Error('Esta foto todavía supera 12 MB. Elige otra imagen.');
  return blob;
}
function playConstellationChime(index:number){
  if(!effects)return;
  try{
    const AudioContextCtor=window.AudioContext||(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
    if(!AudioContextCtor)return;
    const context=constellationAudio??=new AudioContextCtor();
    if(context.state==='suspended')void context.resume().catch(()=>{});
    const notes=[523.25,587.33,659.25,783.99,880,783.99,659.25,1046.5];
    const pitch=notes[Math.min(index,notes.length-1)],now=context.currentTime;
    [[pitch,.038],[pitch*2,.008]].forEach(([frequency,volume])=>{
      const oscillator=context.createOscillator(),gain=context.createGain();
      oscillator.type='sine';oscillator.frequency.setValueAtTime(frequency,now);
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.02);gain.gain.exponentialRampToValueAtTime(.0001,now+.3);
      oscillator.connect(gain);gain.connect(context.destination);oscillator.start(now);oscillator.stop(now+.32);
    });
  }catch{}
}
const videoPlayer=(source:string,title:string)=>{
 try{
   const url=new URL(source,location.origin);let videoId='';
   if(url.hostname==='youtu.be')videoId=url.pathname.slice(1);
   else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(url.hostname))videoId=url.pathname==='/watch'?url.searchParams.get('v')||'':url.pathname.startsWith('/embed/')?url.pathname.split('/')[2]:'';
   if(/^[\w-]{11}$/.test(videoId))return `<iframe class="constellation-youtube" src="https://www.youtube-nocookie.com/embed/${videoId}?rel=0" title="${esc(title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
   if(url.origin===location.origin)return `<video controls playsinline preload="metadata" src="${esc(url.href)}" aria-label="${esc(title)}"></video>`;
 }catch{}
 return '<div class="empty-media">El video no está disponible. Revisa el enlace en el estudio.</div>';
};
function constellationBlock(d:Record<string,unknown>):string{
  const items=arr(d.items).slice(0,8),points=[[50,25],[31,10],[13,23],[20,46],[50,78],[80,46],[87,23],[69,10]];
  const links=points.map((point,index)=>{
    const next=points[(index+1)%points.length],path=`M${point[0]} ${point[1]} L${next[0]} ${next[1]}`;
    return `<path class="constellation-link" data-a="${index}" data-b="${(index+1)%points.length}" pathLength="1" d="${path}"/><circle class="constellation-trace-head" r="1.5" opacity="0"><animateMotion dur="520ms" begin="indefinite" fill="freeze" calcMode="paced" path="${path}"/><animate attributeName="opacity" values="0;1;1;0" dur="520ms" begin="indefinite" fill="freeze"/></circle>`;
  }).join('');
  return `<div class="constellation-experience" data-constellation><p class="constellation-instruction">Sigue las estrellas del 01 al 08 para ir trazando nuestro corazón. Cada una guarda un pedacito de nosotros. ♡</p><div class="constellation-status"><span data-star-count>0 de ${items.length} estrellas</span><div class="constellation-meter" role="progressbar" aria-label="Estrellas encendidas" aria-valuemin="0" aria-valuemax="${items.length}" aria-valuenow="0"><span data-star-progress></span></div></div><div class="constellation-stage" aria-label="Cielo interactivo con ${items.length} estrellas"><div class="constellation-nebula nebula-one"></div><div class="constellation-nebula nebula-two"></div><i class="sky-dust dust-one">✧</i><i class="sky-dust dust-two">✦</i><i class="sky-dust dust-three">·</i><i class="sky-comet" aria-hidden="true"></i><svg class="constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${links}</svg>${items.map((_,i)=>`<button class="constellation-star star-color-${i%4}" type="button" data-star="${i}" aria-label="Encender estrella ${i+1}" aria-pressed="false" ${i>0?'disabled':''} style="left:${points[i][0]}%;top:${points[i][1]}%;--star-delay:${i*90}ms"><span>✦</span><small>${String(i+1).padStart(2,'0')}</small></button>`).join('')}</div><p class="constellation-fragment" data-star-fragment role="status" aria-live="polite">Una constelación empieza con una sola luz…</p><section class="constellation-finale" data-constellation-finale hidden><div class="constellation-confetti" aria-hidden="true"><i>✦</i><i>♡</i><i>✧</i><i>♥</i><i>✦</i><i>♡</i><i>✧</i><i>✦</i><i>♡</i><i>✧</i></div><div class="constellation-heart-glow" aria-hidden="true">♡</div><p class="constellation-finale-kicker">NUESTRA CONSTELACIÓN YA ESTÁ COMPLETA</p><h3>${esc(s(d,'finalTitle')||'Una canción que me llevó a ti')}</h3>${s(d,'videoSource')?`<figure class="constellation-video">${videoPlayer(s(d,'videoSource'),s(d,'videoTitle')||'Una canción para ti')}<figcaption><strong>${esc(s(d,'videoTitle')||'Una canción para ti')}</strong><span>${esc(s(d,'videoCaption')||'Dale play cuando estés tranquila ♡')}</span></figcaption></figure>`:''}<p class="constellation-love-note">${fmt(s(d,'finalNote'))}</p></section></div>`;
}

function homeView(){
  disposePelicula?.(); disposePelicula=undefined; disposeExperiencia.forEach(fn=>fn()); disposeExperiencia=[];
  disposeCasa?.(); disposeCasa=undefined;
  disposeAgreement?.(); disposeAgreement=undefined;
  disposeCarta?.(); disposeCarta=undefined;
  disposeMission?.(); disposeMission=undefined;
  disposeVela?.(); disposeVela=undefined;
  disposeBoleto?.(); disposeBoleto=undefined;
  disposeCajita?.(); disposeCajita=undefined;
  disposeSnowglobe?.(); disposeSnowglobe=undefined;
  document.body.classList.remove('vela-page','boleto-page');
  if(!calendar)return; const c=calendar;
  document.body.dataset.theme=c.settings.theme||'paper';
  const recipient=esc(c.settings.recipient||'Ana');
  app.innerHTML=`${c.preview?'<div class="preview-badge">Modo revisión · cualquiera con este enlace puede ver regalos futuros; las pruebas no se guardan</div>':''}<section class="hero"><div class="hero-copy"><div class="eyebrow">un detalle para cada día</div><h1>Un diciembre<br>para estar <em>cerquita.</em></h1><p>${esc(c.settings.dedication||'Cada día guarda un pedacito de cariño para ti.')}</p><a class="hero-cta" href="#calendario">Descubre tu calendario <span>↗</span></a></div><div class="hero-art" aria-hidden="true"><div class="art-orbit"></div><div class="flourish f1">✧</div><div class="flourish f2">✦</div><div class="gift-illustration"><div class="envelope-back"></div><div class="letter">Para ${recipient}<span class="tiny">♡</span></div><div class="flap"></div><div class="seal">♥</div></div><div class="hero-caption">con todo mi cariño, para ti</div></div></section><section class="calendar-section" id="calendario"><div class="section-head"><div class="eyebrow">diciembre de 2026</div><h2>${c.preview?'Prueba los regalos':'Tu calendario de sorpresas'}</h2><p>${c.preview?'Abre cualquier día para revisar cómo se ve. No cambiará el progreso del calendario real.':'Una ventanita se abre cada día. Las que ya abriste te esperan para volver cuando quieras.'}</p><div class="progress-line"><span style="width:${c.openedCount/24*100}%"></span></div><div class="progress-label">${c.openedCount} de 24 recuerdos abiertos</div></div><div class="calendar-grid">${c.days.map(d=>{const wrapped=d.status!=='locked';const color=['pine','wine','rose','gold'].includes(d.palette)?d.palette:'pine';const opened=d.status==='opened';return `<button class="door ${wrapped?'is-wrapped':''} gift-${color} ${d.wrap==='envelope'?'wrap-envelope':'wrap-box'} ${d.today&&wrapped?'is-today':''} ${opened?'is-opened':''}" data-day="${d.day}" ${d.status==='locked'?'disabled':''} aria-label="Día ${d.day}: ${d.status==='locked'?'cerrado':opened?'volver a abrir':'abrir regalo'}"><span class="gift-package ${opened?'gift-opened-package':''}">${opened?'<span class="gift-open-flap flap-left"></span><span class="gift-open-flap flap-right"></span><span class="gift-tissue tissue-left"></span><span class="gift-tissue tissue-right"></span>':''}<span class="gift-lid"></span><span class="gift-ribbon ribbon-v"></span><span class="gift-ribbon ribbon-h"></span><span class="gift-bow"><i></i><i></i><b></b></span><span class="gift-tag"><b>${String(d.day).padStart(2,'0')}</b><small>${icons[d.cover]||'✦'}</small></span><span class="gift-glint">✦</span></span><span class="door-label">${d.status==='locked'?'Aún cerrado':opened?'Volver a leer':d.today?'Para hoy':c.preview?'Probar regalo':'Abrir regalo'}</span>${d.status==='locked'?'<span class="door-lock" aria-hidden="true">♧</span>':''}</button>`}).join('')}</div>${c.extra?`<button class="extra-door" id="puerta-25" type="button" aria-label="Abrir la puerta del 25"><span class="extra-house" aria-hidden="true"><i class="extra-roof"></i><i class="extra-wall"><b></b></i></span><span class="extra-copy"><small>Un momento…</small><strong>Esta puerta no estaba</strong><em>Eran 24. Esta es la 25.</em></span></button>`:''}<div class="calendar-note"><i></i><span>Un regalo a la vez, siempre a tu ritmo.</span><i></i></div></section><section class="closing"><div class="heart">♡</div><p>Hay días en que solo quiero decirte: aquí estoy.</p><button id="miss-you">${c.preview?'Probar un abrazo &nbsp; ♡':'Te extraño un poquito &nbsp; ♡'}</button></section>`;
  app.querySelector<HTMLElement>('.hero .eyebrow')!.textContent=c.greeting;
  if(c.extra){const extraDay=c.extra.day,cta=app.querySelector<HTMLAnchorElement>('.hero-cta')!;if(!c.preview){cta.href='#puerta-25';cta.innerHTML='Hoy apareció una puerta nueva <span>↓</span>';}app.querySelector<HTMLButtonElement>('#puerta-25')!.onclick=()=>openGift(extraDay);}
  if(c.openedCount===24){app.querySelector<HTMLElement>('.closing p')!.textContent='Feliz Navidad, mi amor. Gracias por recorrer conmigo este diciembre. Que vengan muchos más ♡';app.querySelector<HTMLElement>('.closing')!.classList.add('all-opened')}
  app.querySelectorAll<HTMLElement>('.door').forEach((door,i)=>door.style.setProperty('--i',String(i)));
  c.days.forEach(d=>{if(d.coverMediaId){const door=app.querySelector<HTMLElement>(`.door[data-day="${d.day}"]`);const photo=document.createElement('span');photo.className='door-photo';photo.style.backgroundImage=`url("${media(d.coverMediaId)}")`;if(door)door.insertBefore(photo,door.firstChild)}});
  if(c.preview)app.querySelectorAll<HTMLElement>('.door').forEach(d=>{d.removeAttribute('disabled');d.setAttribute('aria-label',`Vista previa del día ${d.dataset.day}`);d.querySelector<HTMLElement>('.door-label')!.textContent='Probar regalo'});
  app.querySelectorAll<HTMLButtonElement>('.door:not(:disabled)').forEach(b=>b.onclick=()=>openGift(Number(b.dataset.day)));
  document.querySelector<HTMLButtonElement>('#miss-you')!.onclick=async()=>{if(c.preview){toast('Prueba lista · el calendario real no cambió ♡');return;}try{await post('/api/miss-you');toast('Te mando un abrazo desde aquí ♡');}catch{toast('Tu abrazo se queda pendiente hasta que vuelva la conexión.');}};
}
async function loadCalendar(){try{calendar=await api(`/api/calendar${preview?'?preview=1':''}`);homeView();}catch(err){app.innerHTML=`<div class="login-card"><h1>Volveremos enseguida</h1><p>${esc((err as Error).message)}</p><button class="secondary" onclick="location.reload()">Reintentar</button></div>`;}}
async function openGift(day:number){
  const opening=effects&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(opening)document.body.insertAdjacentHTML('beforeend','<div class="door-opening" aria-hidden="true"><div class="wrap"></div></div>');
  try{const result=await post(`${target(day)}/open`);let saved:{responses:{blockId:string;value:unknown}[]}={responses:[]};if(!preview)try{saved=await api(`${target(day)}/responses`);}catch{}responses=Object.fromEntries(saved.responses.map(r=>[r.blockId,r.value]));if(opening)await new Promise(resolve=>setTimeout(resolve,620));giftView(result.gift,Boolean(result.preview));if(Number(new URLSearchParams(location.search).get('day'))!==day)history.pushState({},'',preview?`/?day=${day}&preview=1`:`/?day=${day}`);}catch(err){toast((err as Error).message);}finally{document.querySelector('.door-opening')?.remove();}
}
previewChannel?.addEventListener('message',async event=>{if(event.data?.type!=='saved')return;const day=Number(new URLSearchParams(location.search).get('day'));await loadCalendar();if(day){try{const result=await api(`${target(day)}?preview=1`);giftView(result.gift,true);}catch{}}});
function giftView(g:Gift,isPreview:boolean){
  disposePelicula?.(); disposePelicula=undefined; disposeExperiencia.forEach(fn=>fn()); disposeExperiencia=[];
  disposeCasa?.(); disposeCasa=undefined;
  disposeAgreement?.(); disposeAgreement=undefined;
  disposeCarta?.(); disposeCarta=undefined;
  disposeMission?.(); disposeMission=undefined;
  disposeVela?.(); disposeVela=undefined;
  disposeBoleto?.(); disposeBoleto=undefined;
  disposeCajita?.(); disposeCajita=undefined;
  disposeSnowglobe?.(); disposeSnowglobe=undefined;
  photoRefreshTimers.forEach(timer=>window.clearInterval(timer));photoRefreshTimers=[];
  const endingWaitsForConstellation=g.blocks.some(b=>b.type==='constellation'&&Boolean(s(b.data,'videoSource')));
  const endingWaitsForVela=g.blocks.some(b=>b.type==='vela');
  const endingWaitsForBoleto=g.blocks.some(b=>b.type==='boleto');
  const endingWaitsForSnowglobe=g.blocks.some(b=>b.type==='snowglobe');
  const endingWaitsForCarta=g.blocks.some(b=>b.type==='carta');
  const endingWaitsForCasa=g.blocks.some(b=>b.type==='casa');
  const endingWaitsForAgreement=g.blocks.some(b=>b.type==='acuerdo');
  const endingWaitsForPelicula=g.blocks.some(b=>b.type==='pelicula');
  const endingWaitsForExperiencia=g.blocks.some(b=>b.type==='experiencia');
  document.body.classList.toggle('vela-page',endingWaitsForVela);
  document.body.classList.toggle('boleto-page',endingWaitsForBoleto);
  app.innerHTML=`${isPreview?'<div class="preview-badge">Modo revisión · cualquiera con este enlace puede ver regalos futuros; las pruebas no se guardan</div>':''}<article class="gift-view"><button class="back-link" id="back">← Volver al calendario</button><div class="gift-paper ${esc(g.palette)} bg-${esc(g.background||'paper')} ${g.day===24?'finale':''}"><header class="gift-top"><div class="gift-emblem">${icons[g.cover]||'✦'}</div><span class="gift-date">Día ${g.day} · Diciembre 2026</span><h1>${esc(g.title)}</h1><span class="gift-rule"></span></header><div class="gift-blocks">${g.blocks.map(b=>renderBlock(b,g.day,isPreview)).join('')}</div><div class="gift-ending ${endingWaitsForConstellation?'constellation-ending':''} ${endingWaitsForVela?'vela-ending':''} ${endingWaitsForBoleto?'boleto-ending':''} ${endingWaitsForSnowglobe?'snowglobe-ending':''} ${endingWaitsForCarta?'carta-ending':''} ${endingWaitsForCasa?'casa-ending':''} ${endingWaitsForAgreement?'agreement-ending':''} ${endingWaitsForPelicula?'pelicula-ending':''} ${endingWaitsForExperiencia?'experiencia-ending':''}" ${(endingWaitsForConstellation||endingWaitsForVela||endingWaitsForBoleto||endingWaitsForSnowglobe||endingWaitsForCarta||endingWaitsForCasa||endingWaitsForAgreement||endingWaitsForPelicula||endingWaitsForExperiencia)?'hidden':''}>✦<br>${esc(g.finalMessage)}</div></div></article>`;
  app.querySelector<HTMLButtonElement>('#back')!.onclick=()=>{history.pushState({},'',preview?'/?preview=1':'/');homeView();};
  wireBlocks(g,isPreview);scrollTo({top:0,behavior:'smooth'});
}
function renderBlock(b:Block,day:number,isPreview:boolean):string{
 const d=b.data,id=esc(b.id),type=b.type;let html='';
 const prompt=esc(s(d,'question')||s(d,'prompt')||s(d,'label'));
 const mediaBox=(mid:string,kind:'image'|'audio'|'video',alt='')=>{if(!mid)return `<div class="empty-media">${kind==='image'?'Aquí irá una foto especial':kind==='audio'?'Aquí podrás escuchar una nota de voz':'Aquí irá un video corto'}</div>`;const src=kind==='image'&&mid.startsWith('/')&&!mid.startsWith('//')?esc(mid):media(mid);return kind==='image'?`<div class="media-frame"><img src="${src}" alt="${esc(alt)}" loading="lazy"></div>`:`<${kind} controls preload="none" src="${src}"></${kind}>`;};
 if(type==='mission')html='<div class="love-mission"></div>';
 else if(type==='pelicula')html='<div data-pelicula></div>';
 else if(type==='experiencia')html='<div data-experiencia></div>';
 else if(type==='snowglobe')html='<div data-snowglobe></div>';
 else if(type==='casa')html='<div data-casa></div>';
 else if(type==='acuerdo')html='<div data-agreement></div>';
 else if(type==='carta')html=`<div data-carta-frame><iframe class="carta-frame" src="/dia-13.html" title="Carta interactiva para Ana" data-options="${esc(JSON.stringify(d))}"></iframe></div>`;
 else if(type==='vela')html='<div class="day8-vela" data-vela></div>';
 else if(type==='boleto')html='<div class="day10-boleto" data-boleto></div>';
 else if(type==='audio'&&day===11)html='<div class="day11-musicbox" data-musicbox></div>';
 else if(type==='title')html=`<h2>${esc(s(d,'text'))}</h2>`;
 else if(type==='subtitle')html=`<h3>${esc(s(d,'text'))}</h3>`;
 else if(type==='text')html=`<p>${fmt(s(d,'text'))}</p>`;
 else if(type==='letter'||type==='envelope')html=`<p>${esc(s(d,'salutation'))}</p><p>${fmt(s(d,'text'))}</p><p class="signature">${esc(s(d,'signature'))}</p>`;
 else if(type==='quote')html=`<p>“${esc(s(d,'text'))}”</p><p class="hint">${esc(s(d,'by'))}</p>`;
 else if(type==='divider')html=`<div style="text-align:center;color:#b89265">${esc(s(d,'symbol')||'✦')}</div>`;
 else if(type==='image')html=`${mediaBox(s(d,'source')||s(d,'mediaId'),'image',s(d,'caption'))}<p class="hint">${esc(s(d,'caption'))}</p>`;
 else if(type==='album'&&day===6){const ids=arr(d.mediaIds),captions=arr(d.captions);html=`<div class="shared-album" data-shared-album><div class="shared-album-top"><span class="shared-album-stamp" aria-hidden="true">♡</span><div><h3>${esc(s(d,'title')||'Nuestro pedacito de ayer')}</h3><p>Las fotos que nos tomamos juntos, para volver a ese día cuando queramos.</p></div></div><div class="shared-album-upload"><button class="shared-album-add" type="button" data-choose-photos>＋ Subir fotos de ayer</button><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden data-photo-files><span class="shared-album-limit" data-photo-count>0 de ${MAX_SHARED_PHOTOS} fotos</span></div><p class="shared-album-status" data-photo-status role="status" aria-live="polite">Cargando nuestro álbum…</p><div class="shared-photo-grid" data-photo-grid>${ids.map((mid,i)=>`<figure class="shared-photo"><a href="${media(esc(mid))}" target="_blank" rel="noopener noreferrer" aria-label="Abrir recuerdo ${i+1}"><img src="${media(esc(mid))}" alt="Foto de nosotros, recuerdo ${i+1}" loading="lazy"></a><figcaption>${esc(captions[i]||'Un recuerdo de ayer ♡')}</figcaption></figure>`).join('')}<div class="shared-album-empty" data-photo-empty hidden><span aria-hidden="true">♡</span><p>Todavía no hay fotos. Sube una de ayer y aparecerá aquí para que los dos podamos verla.</p></div></div><p class="shared-album-footnote">Puedes elegir varias fotos. Se guardarán aquí para que ambos puedan volver a verlas. ♡</p></div>`;}
 else if(['gallery','album','polaroids'].includes(type)){const ids=arr(d.mediaIds),captions=arr(d.captions);html=`${s(d,'title')?`<h3>${esc(s(d,'title'))}</h3>`:''}${ids.length?`<div class="gallery">${ids.map((mid,i)=>`<figure class="${type==='polaroids'?'polaroid':''}">${mediaBox(mid,'image',captions[i]||'Recuerdo')}<figcaption>${esc(captions[i]||'')}</figcaption></figure>`).join('')}</div>`:mediaBox('','image')}`;}
 else if(['audio','player'].includes(type)){const audioUrl=s(d,'source')|| (s(d,'mediaId')?media(s(d,'mediaId')):'');html=`<div class="audio-gift-card"><span class="audio-spark">♫</span><div class="audio-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="audio-copy"><h3>${esc(s(d,'title'))}</h3><p>${esc(s(d,'caption')||'Escúchalo cuando tengas un ratito tranquilo ♡')}</p></div>${audioUrl?`<audio controls preload="metadata" src="${esc(audioUrl)}"></audio>`:`<div class="empty-media">Aquí podrás escuchar una nota de voz</div>`}</div>`;}
 else if(type==='video'){const videoUrl=s(d,'source')||(s(d,'mediaId')?media(s(d,'mediaId')):'');html=`<figure class="video-gift-card">${videoUrl?videoPlayer(videoUrl,s(d,'title')||'Video especial'):'<div class="empty-media">Añade un video desde el estudio.</div>'}<figcaption><strong>${esc(s(d,'title'))}</strong><span>${esc(s(d,'caption'))}</span></figcaption></figure>`;}
 else if(['link','music'].includes(type))html=`<h3>${esc(s(d,'title'))}</h3><p>${esc(s(d,'note'))}</p>${/^https:\/\//.test(s(d,'url'))?`<a class="secondary" href="${esc(s(d,'url'))}" target="_blank" rel="noopener noreferrer">${esc(s(d,'label')||'Escuchar / abrir')} ↗</a>`:'<p class="hint">La dedicatoria se añadirá aquí.</p>'}`;
 else if(type==='button'||type==='hidden'){const imageSource=s(d,'imageSource');html=imageSource?`<div class="secret-memory" aria-live="polite"><button class="reveal-card secret-memory-trigger" data-reveal="${id}" type="button"><span class="secret-memory-seal" aria-hidden="true">♡</span><span class="secret-memory-label">${esc(s(d,'cover')||s(d,'label')||'Toca para descubrir')}</span><span class="secret-memory-hint">un recuerdo guardado para ti <b>✧</b></span></button><figure class="secret-memory-photo" data-secret-photo hidden>${mediaBox(imageSource,'image',s(d,'imageAlt'))}<figcaption>${esc(s(d,'imageCaption'))}</figcaption></figure><p class="special-note" id="reveal-${id}" hidden>${esc(s(d,'reveal')||s(d,'text'))}</p></div>`:`<button class="reveal-card" data-reveal="${id}" type="button">${esc(s(d,'cover')||s(d,'label'))} &nbsp; ✧</button><p class="special-note" id="reveal-${id}" hidden>${esc(s(d,'reveal')||s(d,'text'))}</p>`;}
 else if(type==='scratch')html=`<div class="scratch"><strong>${esc(s(d,'reveal'))}</strong><canvas width="620" height="130" aria-label="Raspa para descubrir el mensaje"></canvas></div><p class="hint" style="text-align:center">${esc(s(d,'cover'))}</p>`;
 else if(type==='voucher')html=`<div class="voucher"><span>✦ &nbsp; VALE ESPECIAL &nbsp; ✦</span><strong>${esc(s(d,'title'))}</strong><small>${esc(s(d,'detail'))}</small><button class="secondary redeem-voucher" type="button" ${responses[b.id]?'disabled':''}>${responses[b.id]?'Canjeado ♡':'Marcar como canjeado'}</button><p class="hint">Al marcarlo, Ricardo verá que lo canjeaste.</p></div>`;
 else if(['poll','multi','quiz','truth','imageVote','rating','question','message','wish','capsule','drawing','reaction'].includes(type)){
   const saved=responses[b.id]; const options=type==='rating'?Array.from({length:Math.min(10,Number(d.max)||5)},(_,i)=>String(i+1)):type==='truth'?['Verdadero','Falso']:arr(d.options);
   if(type==='imageVote')options.splice(0,options.length,...arr(d.mediaIds));
   const choices=['poll','multi','quiz','truth','imageVote','rating'].includes(type);
   html=`<div class="response-box"><h3>${prompt||'Una respuesta para guardar'}</h3>${choices?`<div class="choice-grid">${options.map((o,i)=>`<button type="button" class="choice" data-choice="${i}" aria-pressed="false">${type==='imageVote'?`<img src="${media(esc(o))}" alt="Opción ${i+1}" style="width:110px;height:110px;object-fit:cover">`:esc(o)}</button>`).join('')}</div>`:type==='reaction'?`<button type="button" class="choice" data-choice="0">♡ Enviar un corazón</button>`:type==='drawing'?`<canvas class="draw-canvas" width="600" height="210" style="width:100%;height:210px;background:white;border:1px solid #d4ded0;touch-action:none"></canvas><button class="secondary clear-drawing" type="button">Borrar dibujo</button>`:`<textarea placeholder="${esc(s(d,'placeholder')||'Escribe aquí, sin prisa…')}">${typeof saved==='string'?esc(saved):''}</textarea>`}<button class="primary save-response" type="button" ${isPreview?'disabled title="Solo disponible en la página real"':''}>${saved!==undefined?'Actualizar respuesta':'Guardar respuesta'}</button><div class="response-note">${saved!==undefined?'Tu respuesta está guardada. Puedes cambiarla si quieres.':'Solo tú y Ricardo podrán leer lo que envíes.'}</div></div>`;
 }
 else if(type==='constellation')html=constellationBlock(d);
 else if(type==='reasons'||type==='universe'||type==='garden'||type==='hiddenHearts')html=`<div class="garden-grid">${arr(d.items).map((item,i)=>`<button type="button" class="garden-item" data-plant="${i}"><b>${type==='garden'?'✿':'♡'}</b><span>${esc(item)}</span></button>`).join('')}</div>`;
 else if(type==='memory'){const pairs=arr(d.pairs),tiles=[...pairs,...pairs].map((x,i)=>({x,k:i})).sort((a,b)=>(a.k*17%13)-(b.k*17%13));html=`<p class="hint">Encuentra las parejas</p><div class="play-surface memory-game">${tiles.map(t=>`<button type="button" data-symbol="${esc(t.x)}">?</button>`).join('')}</div><p class="special-note game-message"></p>`;}
 else if(type==='hug'||type==='kisses')html=`<div class="play-surface"><button type="button" class="big-interaction">${type==='hug'?'♡ Abrir un abrazo':'♡ Un besito'}</button></div><p class="special-note interaction-message">${esc(s(d,'text'))}</p>`;
 else if(type==='roulette')html=`<div class="play-surface"><button type="button" class="big-interaction">✧ Gira la ruleta</button></div><p class="special-note interaction-message"></p>`;
 else if(type==='book')html=`<div class="response-box"><span class="hint">Un libro pequeño, página por página</span><p class="special-note book-page">${esc(arr(d.pages)[0]||'')}</p><button class="secondary book-next" type="button">Pasar página →</button></div>`;
 else if(type==='countdown')html=`<p class="special-note countdown" data-target="${esc(s(d,'target'))}">${esc(s(d,'label'))}</p>`;
 else if(type==='puzzle')html=s(d,'mediaId')?`<p class="hint">Mueve las piezas hasta reconstruir la foto.</p><div class="slide-puzzle" data-image="${esc(s(d,'mediaId'))}"></div><p class="special-note game-message"></p>`:`<div class="empty-media">Añade una fotografía desde el estudio para activar el rompecabezas.</div>`;
 else html=`<p>${esc(JSON.stringify(d))}</p>`;
 return `<section class="block ${type}-block" data-block="${id}" data-kind="${type}" data-day="${day}">${html}</section>`;
}
function wireBlocks(g:Gift,isPreview:boolean){
  app.querySelectorAll<HTMLElement>('.block').forEach(el=>{
    const block=g.blocks.find(b=>b.id===el.dataset.block)!; const d=block.data;
    if(block.type==='pelicula') disposePelicula=mountPelicula(el.querySelector<HTMLElement>('[data-pelicula]')!, {
      nombre:s(d,'nombre')||'Ana', firma:s(d,'firma')||'Ricardo', dia:Number(d.dia)||19, fotos:arr(d.fotos),
      onComplete:()=>{const ending=el.closest('.gift-paper')?.querySelector<HTMLElement>('.pelicula-ending');if(ending){ending.hidden=false;requestAnimationFrame(()=>ending.classList.add('is-revealed'));}},
    });
    if(block.type==='experiencia') disposeExperiencia.push(mountExperiencia(el.querySelector<HTMLElement>('[data-experiencia]')!, {
      data:d, preview:isPreview, saved:responses[block.id],
      save:async value=>{await post('/api/respond',{id:crypto.randomUUID(),day:g.day,blockId:block.id,value});responses[block.id]=value;},
      onComplete:()=>{const ending=el.closest('.gift-paper')?.querySelector<HTMLElement>('.experiencia-ending');if(ending){ending.hidden=false;requestAnimationFrame(()=>ending.classList.add('is-revealed'));}},
    }));
    if(block.type==='acuerdo') disposeAgreement=mountAgreement(el.querySelector<HTMLElement>('[data-agreement]')!, {
      nombre:s(d,'nombre')||'Ana', firma:s(d,'firma')||'Ricardo', firmaImagen:s(d,'firmaImagen')||'/images/day-16/monograma-ricardo.png',
      foto:s(d,'foto')||'/images/day-16/foto.jpg', anio:Number(d.anio)||2026, encuentros:arr(d.encuentros).map(Number), clausulas:arr(d.clausulas),
      preview:isPreview, saved:responses[block.id],
      save:async value=>{await post('/api/respond',{id:crypto.randomUUID(),day:g.day,blockId:block.id,value});responses[block.id]=value;},
      onComplete:()=>{const ending=el.closest('.gift-paper')?.querySelector<HTMLElement>('.agreement-ending');if(ending){ending.hidden=false;requestAnimationFrame(()=>ending.classList.add('is-revealed'));}},
    });
    if(block.type==='carta'){
      const frame=el.querySelector<HTMLIFrameElement>('.carta-frame')!;
      const options=JSON.parse(frame.dataset.options||'{}') as Record<string,unknown>;
      let initialized=false;
      const sendOptions=()=>{initialized=true;frame.contentWindow?.postMessage({type:'day13:init',options},window.location.origin);};
      const onMessage=(event:MessageEvent)=>{
        if(event.source!==frame.contentWindow||event.origin!==window.location.origin)return;
        if(event.data?.type==='day13:ready'){if(!initialized)sendOptions();return;}
        if(event.data?.type==='day13:resize'){
          const height=Number(event.data.height);
          if(Number.isFinite(height)&&height>=300&&height<=1800)frame.style.height=`${height}px`;
          return;
        }
        if(event.data?.type!=='day13:complete')return;
        const ending=el.closest('.gift-paper')?.querySelector<HTMLElement>('.carta-ending');
        if(ending){ending.hidden=false;requestAnimationFrame(()=>ending.classList.add('is-revealed'));}
      };
      frame.addEventListener('load',sendOptions);
      window.addEventListener('message',onMessage);
      disposeCarta=()=>{frame.removeEventListener('load',sendOptions);window.removeEventListener('message',onMessage);};
    }
    if(block.type==='casa') disposeCasa=mountCasa(el.querySelector<HTMLElement>('[data-casa]')!, {
      nombre:s(d,'nombre')||'Ana', firma:s(d,'firma')||'Ricardo', fotos:arr(d.fotos),
      preview:isPreview, saved:responses[block.id],
      save:async value=>{await post('/api/respond',{id:crypto.randomUUID(),day:g.day,blockId:block.id,value});responses[block.id]=value;},
      onComplete:()=>{const ending=el.closest('.gift-paper')?.querySelector<HTMLElement>('.casa-ending');if(ending){ending.hidden=false;requestAnimationFrame(()=>ending.classList.add('is-revealed'));}},
    });
    if(block.type==='snowglobe') disposeSnowglobe=mountSnowglobe(el.querySelector<HTMLElement>('[data-snowglobe]')!, {
      nombre:s(d,'nombre')||'Ana', firma:s(d,'firma')||'Ricardo', reunion:s(d,'reunion')||'2026-12-19',
      intro:s(d,'intro')||'Agita el globito y descubre nuestros planes. ♡', planes:arr(d.planes), finalNote:s(d,'finalNote'),
      onComplete:()=>{const ending=el.closest('.gift-paper')?.querySelector<HTMLElement>('.snowglobe-ending');if(ending){ending.hidden=false;requestAnimationFrame(()=>ending.classList.add('is-revealed'));}},
    });
    if(block.type==='audio'&&g.day===11)disposeCajita=mountCajita(el.querySelector<HTMLElement>('[data-musicbox]')!, {
      nombre:'Ana', audioUrl:s(d,'source')||'/audio/dia-11-cajita.mp3', title:s(d,'title'), caption:s(d,'caption'), reunion:s(d,'reunion')||'2026-12-19',
    });
    if(block.type==='vela') disposeVela=mountVela(el.querySelector<HTMLElement>('[data-vela]')!, {
      nombre:s(d,'nombre')||'Ana', firma:s(d,'firma')||'Ricardo', lineas:arr(d.lineas), deseos:arr(d.deseos),
      photos:arr(d.photos), captions:arr(d.captions), positions:arr(d.positions),
      onComplete:()=>{const ending=el.closest('.gift-paper')?.querySelector<HTMLElement>('.vela-ending');if(ending){ending.hidden=false;requestAnimationFrame(()=>ending.classList.add('is-revealed'));}},
    });
    if(block.type==='boleto') disposeBoleto=mountBoleto(el.querySelector<HTMLElement>('[data-boleto]')!, {
      nombre:s(d,'nombre')||'Ana', firma:s(d,'firma')||'Ricardo', encuentro:s(d,'encuentro')||'2026-12-19',
      incluye:arr(d.incluye), coupon:s(d,'coupon'),
      onComplete:()=>{const ending=el.closest('.gift-paper')?.querySelector<HTMLElement>('.boleto-ending');if(ending){ending.hidden=false;requestAnimationFrame(()=>ending.classList.add('is-revealed'));}},
    });
    if(block.type==='mission') disposeMission=mountMission(el.querySelector<HTMLElement>('.love-mission')!, { preview:isPreview, saved:responses[block.id], image:s(d,'imageSource')||'/images/dia-03-love.jpg', save:async value=>{await post('/api/respond',{id:crypto.randomUUID(),day:g.day,blockId:block.id,value});responses[block.id]=value;} });
    if(block.type==='album'&&g.day===6){
      const album=el.querySelector<HTMLElement>('[data-shared-album]')!,input=album.querySelector<HTMLInputElement>('[data-photo-files]')!,choose=album.querySelector<HTMLButtonElement>('[data-choose-photos]')!,grid=album.querySelector<HTMLElement>('[data-photo-grid]')!,empty=album.querySelector<HTMLElement>('[data-photo-empty]')!,status=album.querySelector<HTMLElement>('[data-photo-status]')!,counter=album.querySelector<HTMLElement>('[data-photo-count]')!;
      if(isPreview){choose.hidden=true;album.querySelector<HTMLElement>('.shared-album-footnote')!.textContent='La vista de revisión permite mirar las fotos, pero no subir ni guardar cambios. ♡';}
      let photos:{id:string;createdAt:string}[]=[],busy=false;const staticCount=arr(d.mediaIds).length,photoPath=`${target(g.day)}/photos${isPreview?'?preview=1':''}`;
      const paint=()=>{
        const available=Math.max(0,MAX_SHARED_PHOTOS-staticCount-photos.length);counter.textContent=`${staticCount+photos.length} de ${MAX_SHARED_PHOTOS} fotos`;choose.disabled=busy||available===0;choose.textContent=available===0?'El álbum está completo':'＋ Subir fotos de ayer';empty.hidden=staticCount+photos.length>0;
        const remote=photos.map((photo,index)=>`<figure class="shared-photo" style="--photo-index:${Math.min(index,7)}"><a href="${media(esc(photo.id))}" target="_blank" rel="noopener noreferrer" aria-label="Abrir foto de ayer ${index+1}"><img src="${media(esc(photo.id))}" alt="Foto de nosotros de ayer, recuerdo ${index+1}" loading="lazy"></a><figcaption>Un recuerdo de ayer ♡</figcaption></figure>`).join('');
        const staticPhotos=arr(d.mediaIds).map((mid,index)=>{const captions=arr(d.captions);return `<figure class="shared-photo"><a href="${media(esc(mid))}" target="_blank" rel="noopener noreferrer" aria-label="Abrir recuerdo ${index+1}"><img src="${media(esc(mid))}" alt="Foto de nosotros, recuerdo ${index+1}" loading="lazy"></a><figcaption>${esc(captions[index]||'Un recuerdo de ayer ♡')}</figcaption></figure>`}).join('');
        grid.querySelectorAll('.shared-photo').forEach(node=>node.remove());grid.insertAdjacentHTML('afterbegin',staticPhotos+remote);
      };
      const refresh=async(announce=true)=>{try{const result=await api(photoPath),next:Array<{id:string;createdAt:string}>=Array.isArray(result.photos)?result.photos:[],changed=next.map(photo=>photo.id).join('|')!==photos.map(photo=>photo.id).join('|');photos=next;if(announce||changed){paint();status.textContent=photos.length?`Ya guardamos ${photos.length} ${photos.length===1?'foto':'fotos'} en este álbum. ♡`:'Este álbum está listo para nuestras fotos de ayer.';}}catch(err){if(announce)status.textContent=`${(err as Error).message} Puedes volver a intentarlo en un momento.`;}};
      choose.addEventListener('click',()=>input.click());
      input.addEventListener('change',async()=>{
        const files=Array.from(input.files||[]);input.value='';if(!files.length||busy)return;
        const remaining=Math.max(0,MAX_SHARED_PHOTOS-staticCount-photos.length);if(files.length>remaining){status.textContent=`Quedan ${remaining} ${remaining===1?'espacio':'espacios'} en el álbum. Elige menos fotos.`;return;}
        busy=true;paint();let uploaded=0;const failures:string[]=[];
        for(let i=0;i<files.length;i++){
          const file=files[i];status.textContent=`Preparando la foto ${i+1} de ${files.length}…`;
          try{const blob=await optimizeSharedPhoto(file);status.textContent=`Guardando la foto ${i+1} de ${files.length}…`;await api(photoPath,{method:'POST',headers:{'Content-Type':blob.type},body:blob});uploaded++;}
          catch(err){failures.push((err as Error).message);}
        }
        busy=false;await refresh();if(uploaded)toast(`${uploaded===1?'Foto guardada':'Fotos guardadas'} en nuestro álbum ♡`);if(failures.length)status.textContent=failures.join(' ');paint();
      });
      if(isPreview)album.querySelector<HTMLElement>('.shared-album-footnote')!.textContent='La vista de revisión permite mirar las fotos, pero no subir ni guardar cambios. ♡';
      void refresh();
      photoRefreshTimers.push(window.setInterval(()=>{if(document.visibilityState==='visible'&&!busy)void refresh(false)},8000));
    }
    if(block.type==='constellation'){
      const experience=el.querySelector<HTMLElement>('[data-constellation]')!;
      const stars=Array.from(experience.querySelectorAll<HTMLButtonElement>('[data-star]'));
      const links=Array.from(experience.querySelectorAll<SVGPathElement>('.constellation-link'));
      const found=new Set<number>();let finished=false,traceQueue:Promise<void>=Promise.resolve();
      const pause=(duration:number)=>new Promise<void>(resolve=>window.setTimeout(resolve,duration));
      const traceLink=async(link:SVGPathElement)=>{
        if(!experience.isConnected)return;
        const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('no-effects');
        link.classList.add('is-tracing');
        const head=link.nextElementSibling;
        if(!reduceMotion&&head)head.querySelectorAll('animate').forEach(animation=>{try{(animation as SVGElement&{beginElement:()=>void}).beginElement();}catch{}});
        await pause(reduceMotion?0:520);
        if(!experience.isConnected)return;
        link.classList.remove('is-tracing');link.classList.add('is-lit');
      };
      const queueTrace=(link:SVGPathElement)=>{traceQueue=traceQueue.then(()=>traceLink(link));};
      stars.forEach(star=>star.addEventListener('click',()=>{
        if(finished)return;
        const index=Number(star.dataset.star);if(found.has(index)||index!==found.size)return;
        const moveFocus=document.activeElement===star;
        found.add(index);playConstellationChime(index);star.classList.add('is-lit');star.setAttribute('aria-pressed','true');
        stars.forEach((button,buttonIndex)=>button.disabled=buttonIndex!==index+1);
        if(moveFocus&&stars[index+1])stars[index+1].focus({preventScroll:true});
        const fragment=experience.querySelector<HTMLElement>('[data-star-fragment]')!;
        const message=arr(d.items)[index]||'Cada luz me recuerda algo bonito de ti. ♡';
        const letters:Node[]=[];
        Array.from(message).forEach((character,letterIndex)=>{
          if(character===' '){letters.push(document.createTextNode(' '));return;}
          const letter=document.createElement('span');letter.className='constellation-letter';letter.textContent=character;letter.style.setProperty('--letter-index',String(Math.min(letterIndex,32)));letters.push(letter);
        });
        fragment.classList.remove('is-revealing');fragment.setAttribute('aria-label',message);fragment.replaceChildren(...letters);
        void fragment.offsetWidth;requestAnimationFrame(()=>fragment.classList.add('is-revealing'));
        const count=experience.querySelector<HTMLElement>('[data-star-count]')!;
        count.textContent=`${found.size} de ${stars.length} estrellas`;
        experience.querySelector<HTMLElement>('.constellation-meter')!.setAttribute('aria-valuenow',String(found.size));
        experience.querySelector<HTMLElement>('[data-star-progress]')!.style.width=`${found.size/stars.length*100}%`;
        if(index>0)queueTrace(links[index-1]);
        if(found.size===stars.length){
          finished=true;stars.forEach(button=>button.disabled=true);
          queueTrace(links[links.length-1]);
          traceQueue=traceQueue.then(async()=>{
            if(!experience.isConnected)return;
            experience.classList.add('is-complete','is-woven');
            await pause(1100);
            if(!experience.isConnected)return;
            const finale=experience.querySelector<HTMLElement>('[data-constellation-finale]')!;finale.hidden=false;
            requestAnimationFrame(()=>finale.classList.add('is-visible'));
            const ending=el.closest('.gift-paper')?.querySelector<HTMLElement>('.constellation-ending');
            if(ending){ending.hidden=false;requestAnimationFrame(()=>ending.classList.add('is-revealed'))}
            const finaleBounds=finale.getBoundingClientRect();
            const scrollDelta=finaleBounds.top>window.innerHeight*.75?finaleBounds.top-window.innerHeight*.2:finaleBounds.bottom<window.innerHeight*.2?finaleBounds.bottom-window.innerHeight*.8:0;
            const reduceScrollMotion=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('no-effects');
            if(scrollDelta)window.scrollBy({top:scrollDelta,behavior:reduceScrollMotion?'auto':'smooth'});
          });
        }
      }));
    }
    const audioPlayer=el.querySelector<HTMLAudioElement>('.audio-gift-card audio');if(audioPlayer){audioPlayer.onplay=()=>el.querySelector('.audio-gift-card')?.classList.add('is-playing');audioPlayer.onpause=()=>el.querySelector('.audio-gift-card')?.classList.remove('is-playing');audioPlayer.onended=()=>el.querySelector('.audio-gift-card')?.classList.remove('is-playing');}
    el.querySelector<HTMLButtonElement>('[data-reveal]')?.addEventListener('click',e=>{const b=e.currentTarget as HTMLButtonElement;b.classList.add('revealed');b.hidden=true;const photo=el.querySelector<HTMLElement>('[data-secret-photo]');if(photo){photo.hidden=false;photo.classList.add('is-revealed');el.querySelector('.secret-memory')?.classList.add('is-opened');}const note=el.querySelector<HTMLElement>(`#reveal-${CSS.escape(block.id)}`);if(note){note.hidden=false;note.classList.add('is-revealed');}});
    el.querySelectorAll<HTMLButtonElement>('[data-plant]').forEach(b=>b.onclick=()=>{b.classList.add('discovered');b.style.transform='scale(1.08)';setTimeout(()=>b.style.transform='',350);});
    if(block.type==='hiddenHearts')el.querySelectorAll<HTMLButtonElement>('[data-plant]').forEach(b=>b.addEventListener('click',()=>{if(el.querySelectorAll('.garden-item.discovered').length===arr(d.items).length){const note=document.createElement('p');note.className='special-note';note.textContent='Encontraste todos los corazones. Aquí estoy contigo ♡';el.appendChild(note)}}));
    const scratch=el.querySelector<HTMLCanvasElement>('.scratch canvas');if(scratch){const ctx=scratch.getContext('2d')!;ctx.fillStyle='#c9ac82';ctx.fillRect(0,0,scratch.width,scratch.height);ctx.fillStyle='#fff8ed';ctx.font='22px Georgia';ctx.textAlign='center';ctx.fillText('✦   Raspa para descubrir   ✦',scratch.width/2,72);ctx.globalCompositeOperation='destination-out';let rubbing=false,marks=0;const rub=(e:PointerEvent)=>{const r=scratch.getBoundingClientRect(),x=(e.clientX-r.left)*scratch.width/r.width,y=(e.clientY-r.top)*scratch.height/r.height;ctx.beginPath();ctx.arc(x,y,25,0,Math.PI*2);ctx.fill();if(++marks>35)scratch.parentElement?.classList.add('revealed')};scratch.onpointerdown=e=>{rubbing=true;scratch.setPointerCapture(e.pointerId);rub(e)};scratch.onpointermove=e=>{if(rubbing)rub(e)};scratch.onpointerup=()=>rubbing=false;}
    const puzzle=el.querySelector<HTMLElement>('.slide-puzzle');if(puzzle){const image=media(puzzle.dataset.image!);let pieces=[1,2,3,4,5,6,7,8,0],last=-1;for(let n=0;n<28;n++){const empty=pieces.indexOf(0),choices=[0,1,2,3,4,5,6,7,8].filter(i=>i!==last&&Math.abs(Math.floor(i/3)-Math.floor(empty/3))+Math.abs(i%3-empty%3)===1),pick=choices[Math.floor(Math.random()*choices.length)];[pieces[pick],pieces[empty]]=[pieces[empty],pieces[pick]];last=empty}const paint=()=>{puzzle.innerHTML=pieces.map((piece,i)=>`<button type="button" data-pos="${i}" aria-label="Pieza ${piece||'vacía'}" ${piece===0?'disabled':''} style="${piece?`background-image:url('${image}');background-position:${((piece-1)%3)*50}% ${Math.floor((piece-1)/3)*50}%`:''}"></button>`).join('');puzzle.querySelectorAll<HTMLButtonElement>('button:not(:disabled)').forEach(tile=>tile.onclick=()=>{const from=Number(tile.dataset.pos),empty=pieces.indexOf(0);if(Math.abs(Math.floor(from/3)-Math.floor(empty/3))+Math.abs(from%3-empty%3)!==1)return;[pieces[from],pieces[empty]]=[pieces[empty],pieces[from]];paint();if(pieces.join(',')==='1,2,3,4,5,6,7,8,0')el.querySelector('.game-message')!.textContent='¡La foto está completa! ♡'})};paint();}
    el.querySelectorAll<HTMLElement>('.polaroid').forEach(card=>{let startX=0,startY=0,x=0,y=0;card.onpointerdown=e=>{card.setPointerCapture(e.pointerId);startX=e.clientX-x;startY=e.clientY-y};card.onpointermove=e=>{if(!card.hasPointerCapture(e.pointerId))return;x=e.clientX-startX;y=e.clientY-startY;card.style.transform=`translate(${x}px,${y}px) rotate(${x/35}deg)`};});
    const choices=el.querySelectorAll<HTMLButtonElement>('[data-choice]');choices.forEach(c=>c.onclick=()=>{if(block.type!=='multi')choices.forEach(x=>{x.classList.remove('selected');x.setAttribute('aria-pressed','false')});c.classList.toggle('selected');c.setAttribute('aria-pressed',String(c.classList.contains('selected')));});
    const saved=responses[block.id];if(saved!==undefined)choices.forEach(c=>{const v=block.type==='imageVote'?arr(d.mediaIds)[Number(c.dataset.choice)]:block.type==='rating'?String(Number(c.dataset.choice)+1):block.type==='reaction'?'♡':arr(d.options)[Number(c.dataset.choice)]||(['Verdadero','Falso'][Number(c.dataset.choice)]);if(v===saved||(Array.isArray(saved)&&saved.includes(v))){c.classList.add('selected');c.setAttribute('aria-pressed','true');}});
    if(saved!==undefined&&d.editable===false){const save=el.querySelector<HTMLButtonElement>('.save-response');if(save){save.disabled=true;save.textContent='Respuesta enviada';el.querySelector('.response-note')!.textContent='Esta respuesta ya fue compartida con Ricardo.'}}
    el.querySelector<HTMLButtonElement>('.redeem-voucher')?.addEventListener('click',async e=>{if(isPreview)return;try{await post('/api/respond',{id:crypto.randomUUID(),day:g.day,blockId:block.id,value:'canjeado'});(e.currentTarget as HTMLButtonElement).textContent='Canjeado ♡';(e.currentTarget as HTMLButtonElement).disabled=true;toast('Vale canjeado. Ricardo lo verá ♡')}catch(err){toast((err as Error).message)}});
    el.querySelector<HTMLButtonElement>('.save-response')?.addEventListener('click',async()=>{if(isPreview)return;let value:unknown;const selected=Array.from(el.querySelectorAll<HTMLButtonElement>('.choice.selected')).map(c=>block.type==='rating'?Number(c.dataset.choice)+1:block.type==='imageVote'?arr(d.mediaIds)[Number(c.dataset.choice)]:block.type==='reaction'?'♡':arr(d.options)[Number(c.dataset.choice)]||(['Verdadero','Falso'][Number(c.dataset.choice)]));if(choices.length)value=block.type==='multi'?selected:selected[0];else if(block.type==='drawing')value=el.querySelector('canvas')!.toDataURL('image/png');else value=el.querySelector<HTMLTextAreaElement>('textarea')!.value.trim();if(!value||(Array.isArray(value)&&!value.length)){toast('Deja una respuesta antes de guardarla.');return;}const payload={id:crypto.randomUUID(),day:g.day,blockId:block.id,value};try{await post('/api/respond',payload);responses[block.id]=value;toast('Tu respuesta quedó guardada ♡');el.querySelector('.response-note')!.textContent='Tu respuesta quedó guardada. Puedes cambiarla si quieres.';}catch(err){if(!navigator.onLine){const queue=JSON.parse(localStorage.getItem('ana-response-queue')||'[]');queue.push(payload);localStorage.setItem('ana-response-queue',JSON.stringify(queue));toast('La guardaré cuando vuelva la conexión.');}else toast((err as Error).message);}});
    const canvas=el.querySelector<HTMLCanvasElement>('.draw-canvas');if(canvas){const ctx=canvas.getContext('2d')!;ctx.strokeStyle='#315747';ctx.lineWidth=3;ctx.lineCap='round';let drawing=false;const pos=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}};canvas.onpointerdown=e=>{drawing=true;canvas.setPointerCapture(e.pointerId);const p=pos(e);ctx.beginPath();ctx.moveTo(p.x,p.y)};canvas.onpointermove=e=>{if(!drawing)return;const p=pos(e);ctx.lineTo(p.x,p.y);ctx.stroke()};canvas.onpointerup=()=>drawing=false;el.querySelector<HTMLButtonElement>('.clear-drawing')!.onclick=()=>ctx.clearRect(0,0,canvas.width,canvas.height);}
    if(block.type==='memory'){let first:HTMLButtonElement|null=null,locked=false,matches=0;el.querySelectorAll<HTMLButtonElement>('.memory-game button').forEach(tile=>tile.onclick=()=>{if(locked||tile.classList.contains('flipped')||tile===first)return;tile.textContent=tile.dataset.symbol!;tile.classList.add('flipped');if(!first){first=tile;return;}if(first.dataset.symbol===tile.dataset.symbol){matches++;first=null;if(matches===arr(d.pairs).length)el.querySelector('.game-message')!.textContent='¡Encontraste todas las parejas! ♡';}else{locked=true;const previous=first;setTimeout(()=>{previous!.textContent='?';tile.textContent='?';previous!.classList.remove('flipped');tile.classList.remove('flipped');first=null;locked=false},750)}});}
    el.querySelector<HTMLButtonElement>('.big-interaction')?.addEventListener('click',()=>{const message=el.querySelector<HTMLElement>('.interaction-message');if(block.type==='roulette'&&message){const choices=arr(d.items);message.textContent=choices[Math.floor(Math.random()*choices.length)]||'Un abrazo';}else if(message){message.textContent=`${s(d,'text')} ♡`;message.style.transform='scale(1.04)';setTimeout(()=>message.style.transform='',450)}else el.querySelector('.media-frame')?.classList.toggle('revealed');});
    let page=0;el.querySelector<HTMLButtonElement>('.book-next')?.addEventListener('click',()=>{const pages=arr(d.pages);page=(page+1)%pages.length;el.querySelector('.book-page')!.textContent=pages[page];});
    const countdown=el.querySelector<HTMLElement>('.countdown');if(countdown){const ms=new Date(countdown.dataset.target||'').getTime()-Date.now();countdown.textContent=ms>0?`${s(d,'label')} · ${Math.ceil(ms/86_400_000)} días`:'Este momento ya llegó ♡';}
  });
}
async function syncQueue(){if(preview)return;const queue=JSON.parse(localStorage.getItem('ana-response-queue')||'[]');if(!queue.length)return;const remaining=[];for(const item of queue)try{await post('/api/respond',item)}catch{remaining.push(item)}localStorage.setItem('ana-response-queue',JSON.stringify(remaining));if(!remaining.length)toast('Tus respuestas pendientes ya están guardadas.');}
window.addEventListener('online',()=>{syncQueue();document.querySelector('.offline-label')?.remove()});window.addEventListener('offline',()=>document.body.insertAdjacentHTML('beforeend','<div class="offline-label">Sin conexión · regalos descargados disponibles</div>'));
window.addEventListener('popstate',()=>{const day=Number(new URLSearchParams(location.search).get('day'));if(day)openGift(day);else homeView()});
document.querySelector<HTMLButtonElement>('#effects-toggle')!.onclick=()=>{effects=!effects;localStorage.setItem('ana-effects',effects?'on':'off');document.body.classList.toggle('no-effects',!effects);toast(effects?'Efectos suaves activados':'Efectos desactivados')};
document.body.classList.toggle('no-effects',!effects);
(async()=>{try{await loadCalendar();const day=Number(new URLSearchParams(location.search).get('day'));if(day)openGift(day);syncQueue();}catch{await loadCalendar();}if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});})();


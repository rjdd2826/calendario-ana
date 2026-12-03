import './mission.css';
import './mission-overrides.css';

type Progress = { seals: number; pieces: number[]; wish: string; redeemed: boolean; updated: number };
type Options = { preview:boolean; saved:unknown; image:string; save:(value:Progress)=>Promise<void> };
const escape = (s:string) => s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const initial = ():Progress => ({seals:0,pieces:[8,3,10,1,6,11,0,9,4,7,2,5],wish:'',redeemed:false,updated:0});
function parse(value:unknown):Progress|null {
  if (!value || typeof value!=='object') return null;
  const p=value as Progress;
  return Number.isInteger(p.seals)&&p.seals>=0&&p.seals<=3&&Array.isArray(p.pieces)&&p.pieces.length===12&&new Set(p.pieces).size===12&&p.pieces.every(n=>Number.isInteger(n)&&n>=0&&n<12)&&typeof p.wish==='string'&&typeof p.redeemed==='boolean' ? p : null;
}

export function mountMission(root:HTMLElement, options:Options) {
  const key=options.preview?'ana-mission-preview-v1':'ana-mission-v1';
  let cached:Progress|null=null;
  try{cached=parse(JSON.parse(localStorage.getItem(key)||'null'));}catch{}
  const remote=parse(options.saved);
  let state=remote&&(!cached||remote.updated>=cached.updated)?remote:cached||initial();
  let active=true, cleanup=()=>{}, queued=Promise.resolve(), screen='intro';
  const safeImage=options.image.startsWith('/')&&!options.image.startsWith('//')?options.image:'/images/dia-03-love.jpg';
  const persist=()=>{
    state.updated=Date.now();
    try{localStorage.setItem(key,JSON.stringify(state));}catch{}
    if(options.preview)return Promise.resolve();
    const snapshot=structuredClone(state);
    queued=queued.catch(()=>{}).then(()=>options.save(snapshot));
    queued.catch(()=>note('Guardado en este celular. Toca «Sincronizar» cuando vuelva la conexión.'));
    return queued;
  };
  const note=(text:string)=>{const n=root.querySelector('.mission-note');if(n)n.textContent=text;};
  const bind=(id:string,fn:()=>void)=>root.querySelector<HTMLButtonElement>(`[data-action="${id}"]`)?.addEventListener('click',fn);
  const frame=(title:string,body:string)=>{
    cleanup();cleanup=()=>{};
    root.innerHTML=`<div class="mission-shell"><div class="mission-kicker">UNA PEQUEÑA AVENTURA PARA MI PRINCESA</div><div class="mission-seals" aria-label="${state.seals} de 3 sellos conseguidos">${['✦','♥','▧'].map((s,i)=>`<span class="${i<state.seals?'won':''}">${s}<small>${i+1}</small></span>`).join('<i></i>')}</div><h2>${title}</h2>${body}<p class="mission-note" role="status" aria-live="polite"></p><div class="mission-footer"><button type="button" data-action="home">Mi misión</button>${!options.preview?'<button type="button" data-action="sync">Sincronizar</button>':'<span>Prueba: no envía deseos a Ricardo</span>'}</div></div>`;
    bind('home',intro);bind('sync',()=>{void persist().then(()=>note('Tu progreso está guardado ♡')).catch(()=>{});});
  };
  const complete=(seal:number)=>{
    state.seals=Math.max(state.seals,seal);void persist().catch(()=>{});
    frame('Un poquito más cerca ♡',`<div class="mission-win">${['✦','♥','♡'][seal-1]}</div><p>¡Sello ${seal} conseguido! ${seal===3?'Ya puedes abrir tu premio.':'Este pedacito de la misión ya es tuyo.'}</p><button type="button" class="mission-primary" data-action="next">${seal===3?'Abrir mi premio':'Vamos por el siguiente'} →</button>`);
    bind('next',next);
  };
  function intro(){
    screen='intro';
    frame('Un deseo en tus manos',`<div class="mission-chest" aria-hidden="true"><span>🎁</span><b>${state.seals===3?'♡':'✧'}</b></div><p>Mi amor, escondí un cupón especial para ti. Reúne los tres sellos y descubre lo que puedes pedirme.</p><div class="mission-map"><span>✦ Sigue las luces</span><span>♥ Atrapa mi cariño</span><span>▧ Une lo nuestro</span></div><p class="mission-small">Un ratito para jugar, sonreír y ganarte una sorpresa. Cada prueba superada se guarda; puedes volver cuando quieras.</p><button type="button" class="mission-primary" data-action="start">${state.seals===3?'Ver mi cupón':state.seals?'Continuar mi misión':'Empezar mi misión'} →</button>`);
    bind('start',next);
  }
  function next(){if(state.seals===0)maze();else if(state.seals===1)hearts();else if(state.seals===2)puzzle();else reward();}
  function maze(){
    screen='maze';
    const size=15,map=Array.from({length:size},()=>Array(size).fill('#')) as string[][];
    let seed=3003;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
    const carve=(x:number,y:number)=>{map[y][x]='.';const dirs=[[0,-2],[2,0],[0,2],[-2,0]].sort(()=>random()-.5);for(const[dx,dy]of dirs){const nx=x+dx,ny=y+dy;if(nx>0&&ny>0&&nx<size-1&&ny<size-1&&map[ny][nx]==='#'){map[y+dy/2][x+dx/2]='.';carve(nx,ny);}}};
    carve(1,1);map[size-2][size-2]='E';
    const traps:number[]=[];
    for(let ty=1;ty<size-1;ty+=2)for(let tx=1;tx<size-1;tx+=2){if((tx===1&&ty===1)||(tx===size-2&&ty===size-2))continue;const exits=[[0,-1],[1,0],[0,1],[-1,0]].filter(([dx,dy])=>map[ty+dy][tx+dx]==='.').length;if(exits===1&&random()>.53)traps.push(ty*size+tx);}
    let x=1,y=1,lives=4;
    frame('1 · El camino de las luces',`<p>Encuentra la salida entre pasillos y callejones. Cada pared o copo travieso te quita una oportunidad y te devuelve al inicio. Te quedan <strong data-lives>♥ ♥ ♥ ♥</strong>.</p><div class="mission-maze" role="group" aria-label="Laberinto de luces de 15 por 15">${map.flatMap((row,ry)=>row.map((v,rx)=>{const trap=traps.includes(ry*size+rx);return `<button type="button" data-x="${rx}" data-y="${ry}" aria-label="${v==='E'?'Salida':trap?'Copo travieso':v==='#'?'Pared':'Camino'}" class="maze-cell ${v==='#'?'wall':'path'} ${trap?'trap':''}">${v==='E'?'🎁':trap?'❄':''}</button>`})).join('')}</div><div class="maze-controls"><button type="button" data-dx="0" data-dy="-1" aria-label="Arriba">↑</button><div><button type="button" data-dx="-1" data-dy="0" aria-label="Izquierda">←</button><button type="button" data-dx="0" data-dy="1" aria-label="Abajo">↓</button><button type="button" data-dx="1" data-dy="0" aria-label="Derecha">→</button></div></div><button type="button" class="mission-secondary" data-action="restart-maze">Reiniciar el laberinto</button>`);
    const grid=root.querySelector<HTMLElement>('.mission-maze')!;
    const paint=()=>{const old=grid.querySelector<HTMLButtonElement>('.star');if(old){old.classList.remove('star');old.textContent=old.classList.contains('trap')?'❄':'';}const cell=grid.querySelector<HTMLButtonElement>(`[data-x="${x}"][data-y="${y}"]`);cell?.classList.add('star');if(cell)cell.textContent='✦';};
    const fail=(message:string)=>{lives--;const heartLabel=root.querySelector('[data-lives]');if(heartLabel)heartLabel.textContent=lives?'♥ '.repeat(lives).trim():'♡';x=1;y=1;grid.classList.remove('bump');void grid.offsetWidth;grid.classList.add('bump');paint();if(lives<=0){screen='lost';frame('La nieve te atrapó, mi amor',`<div class="mission-win">❄</div><p>Se acabaron tus cuatro oportunidades. Este camino se cierra por ahora, pero el sello sigue esperándote.</p><button type="button" class="mission-primary" data-action="retry-maze">Empezar otra vez ♡</button>`);bind('retry-maze',maze);}else note(message);};
    const move=(dx:number,dy:number)=>{
      if(screen!=='maze')return;
      const next=map[y+dy]?.[x+dx];if(!next||next==='#'){fail('¡Pum! Choque con la pared. Una oportunidad menos; te devuelvo al inicio ♡');return;}
      x+=dx;y+=dy;if(traps.includes(y*size+x)){fail('¡Un copito travieso! Perdiste una oportunidad y vuelves al inicio ❄');return;}
      paint();note('Sigue las lucecitas… algunos caminos terminan en callejones ✦');if(next==='E'){screen='won';complete(1);}
    };
    root.querySelectorAll<HTMLButtonElement>('[data-dx]').forEach(b=>b.onclick=()=>move(Number(b.dataset.dx),Number(b.dataset.dy)));
    grid.querySelectorAll<HTMLButtonElement>('.path').forEach(cell=>cell.onclick=()=>{const nx=Number(cell.dataset.x),ny=Number(cell.dataset.y),distance=Math.abs(nx-x)+Math.abs(ny-y);if(distance===1)move(nx-x,ny-y);});
    bind('restart-maze',()=>maze());
    const keyboard=(e:KeyboardEvent)=>{const moves:Record<string,number[]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(moves[e.key]){e.preventDefault();move(moves[e.key][0],moves[e.key][1]);}};
    document.addEventListener('keydown',keyboard);cleanup=()=>document.removeEventListener('keydown',keyboard);paint();
  }
  function hearts(){
    screen='hearts';
    frame('2 · Atrapa mi cariño',`<p>Atrapa <strong>14 corazones rosas en 25 segundos</strong>. Cuidado con las estrellas doradas: restan uno. Caen rápido y hay que atraparlos antes de que desaparezcan. ♡</p><div class="heart-score"><b data-score>0 / 14</b><span data-time>25 s</span></div><div class="heart-arena"><div class="arena-ready">♥<small>¿Lista, mi amor?</small></div></div><button type="button" class="mission-primary" data-action="play">Comenzar la lluvia ♥</button><button type="button" class="mission-secondary" data-action="pause" hidden>Pausar</button>`);
    const arena=root.querySelector<HTMLElement>('.heart-arena')!;
    let interval=0,spawn=0,remaining=25000,last=0,count=0,paused=false,running=false,serial=0;
    const stop=()=>{clearInterval(interval);clearInterval(spawn);running=false;};
    const toggle=()=>{if(!running)return;paused=!paused;arena.classList.toggle('paused',paused);root.querySelector('[data-action="pause"]')!.textContent=paused?'Continuar':'Pausar';last=performance.now();};
    const visibility=()=>{if(document.hidden&&!paused)toggle();};
    document.addEventListener('visibilitychange',visibility);
    cleanup=()=>{stop();document.removeEventListener('visibilitychange',visibility);};
    bind('pause',toggle);
    bind('play',()=>{
      if(running)return;running=true;arena.innerHTML='';
      root.querySelector<HTMLButtonElement>('[data-action="play"]')!.hidden=true;
      root.querySelector<HTMLButtonElement>('[data-action="pause"]')!.hidden=false;
      last=performance.now();
      const add=()=>{
        if(paused||!active)return;const good=serial++%2===0;
        const b=document.createElement('button');b.type='button';b.className=`falling-token ${good?'heart-token':'star-token'}`;b.textContent=good?'♥':'✦';b.setAttribute('aria-label',good?'Atrapar corazón':'Estrella de decoración');b.style.left=`${Math.random()*72}%`;b.style.setProperty('--fall',`${arena.clientHeight+65}px`);
        b.onclick=()=>{if(paused||!running)return;b.remove();count=Math.max(0,count+(good?1:-1));root.querySelector('[data-score]')!.textContent=`${count} / 14`;note(good?['Te adoro ♡','Me haces muy feliz','Me encantas, mi niña','Te mando un besito'][count%4]:'Esa era decoración, mi amor. Un corazón menos ✦');if(count>=14){stop();complete(2);}};
        b.onanimationend=()=>b.remove();arena.appendChild(b);
      };
      add();spawn=window.setInterval(add,440);
      interval=window.setInterval(()=>{const now=performance.now();if(!paused)remaining-=now-last;last=now;root.querySelector('[data-time]')!.textContent=`${Math.max(0,Math.ceil(remaining/1000))} s`;if(remaining<=0){stop();frame('Se escaparon unos besitos…','<div class="mission-win">♡</div><p>El primer sello sigue guardado. Respira y vamos otra vez, mi amor.</p><button type="button" class="mission-primary" data-action="retry">Intentarlo de nuevo</button>');bind('retry',hearts);}},100);
    });
  }
  function puzzle(){
    screen='puzzle';let selected=-1;
    frame('3 · Une lo nuestro',`<p>Toca dos piezas para intercambiarlas. Reconstruye las <strong>12 piezas</strong> de nuestra foto; puedes mirar una pista cuando quieras.</p><div class="mission-puzzle" aria-label="Rompecabezas de nuestra foto"></div><details class="puzzle-hint"><summary>Mirar la foto de referencia ♡</summary><img src="${escape(safeImage)}" alt="La foto LOVE que Ana unió de los dos"></details><p class="mission-small">Tú me pediste que me tomara esta foto para unirla con la tuya… y me encantó cómo quedó. Hasta en dos fotos separadas encontramos la forma de estar junticos. ♡</p>`);
    const grid=root.querySelector<HTMLElement>('.mission-puzzle')!;
    const paint=()=>{
      grid.innerHTML=state.pieces.map((p,i)=>`<button type="button" data-piece="${i}" data-value="${p}" aria-label="Pieza en posición ${i+1}" aria-pressed="${selected===i}" class="${selected===i?'selected':''}" style="background-image:url('${escape(safeImage)}');background-position:${p%3*50}% ${Math.floor(p/3)*100/3}%"></button>`).join('');
      grid.querySelectorAll<HTMLButtonElement>('button').forEach((b,i)=>b.onclick=()=>{
        if(selected<0){selected=i;paint();return;}
        [state.pieces[selected],state.pieces[i]]=[state.pieces[i],state.pieces[selected]];selected=-1;paint();void persist().catch(()=>{});
        if(state.pieces.every((p,j)=>p===j)){screen='won';complete(3);}
      });
    };paint();
  }
  function reward(){
    screen='reward';
    frame('¡Tu deseo está desbloqueado!',`<div class="mission-coupon"><span>✦ PARA ANA · DE RICARDO ✦</span><h3>Hoy mandas tú,<br>mi princesa ♡</h3><p>Este cupón vale por pedirme que <strong>haga algo por ti</strong>: tú eliges qué y cuándo. Un reto, una sorpresa o esa locura bonita que se te ocurra y podamos hacer a distancia.</p><b>UN DESEO · SIN FECHA DE VENCIMIENTO</b><small>Guárdalo hasta que llegue tu momento.</small></div><img class="mission-keepsake" src="${escape(safeImage)}" alt="Nuestra foto LOVE completa"><p>Me gustó muchísimo esta foto que armaste de nosotros. Ahora también guarda un premio para ti. Te amo demasiado ♡</p>${state.redeemed?`<div class="wish-sent"><h3>Tu deseo ya está pedido ♡</h3><p>${escape(state.wish)}</p><small>${options.preview?'Canje simulado en la vista previa.':'Quedó guardado para que Ricardo lo vea en su panel.'}</small></div>`:`<button type="button" class="mission-primary" data-action="keep">Guardar mi cupón ♡</button><details class="wish-form"><summary>Quiero usarlo ahora</summary><label for="mission-wish">Mi amor, quiero que hagas esto…</label><textarea id="mission-wish" maxlength="800" placeholder="Cuéntame qué quieres que haga y cuándo…">${escape(state.wish)}</textarea><button type="button" class="mission-primary" data-action="redeem">${options.preview?'Probar el canje':'Pedir mi deseo'} ✨</button><small>Cuando lo envíes, tu deseo quedará en el panel de Ricardo.</small></details>`}`);
    bind('keep',()=>{void persist().then(()=>note('Guardado, mi amor. Vuelve al día 3 cuando quieras usarlo ♡')).catch(()=>{});});
    bind('redeem',()=>{const text=root.querySelector<HTMLTextAreaElement>('#mission-wish')!.value.trim();if(!text){note('Escribe qué quieres que haga, mi amor ♡');return;}state.wish=text;state.redeemed=true;const button=root.querySelector<HTMLButtonElement>('[data-action="redeem"]')!;button.disabled=true;void persist().then(reward).catch(()=>{state.redeemed=false;try{localStorage.setItem(key,JSON.stringify(state));}catch{}button.disabled=false;note('No se pudo enviar. Tu deseo sigue escrito; intenta de nuevo.');});});
  }
  intro();
  return ()=>{active=false;cleanup();};
}

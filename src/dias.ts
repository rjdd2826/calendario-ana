import './dias.css';

type Item = { icono?: string; nombre?: string; titulo?: string; nota?: string; texto?: string };
type Station = { frecuencia: number; nombre: string; mensaje: string };
type Pregunta = { pregunta: string; suya: string };

export type ExperienciaOptions = {
  data: Record<string, unknown>;
  preview: boolean;
  saved?: unknown;
  save?: (value: unknown) => Promise<void>;
  onComplete?: () => void;
};

const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const str = (d: Record<string, unknown>, key: string, fallback = '') => typeof d[key] === 'string' && (d[key] as string).trim() ? d[key] as string : fallback;
const list = <T>(d: Record<string, unknown>, key: string): T[] => Array.isArray(d[key]) ? d[key] as T[] : [];
const lines = (d: Record<string, unknown>, key: string) => list<unknown>(d, key).filter((x): x is string => typeof x === 'string');
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fecha y hora de Bogotá (UTC-5, sin horario de verano). */
function bogotaMidnight(date: string): number {
  return Date.parse(`${date}T00:00:00-05:00`);
}

function letterHtml(d: Record<string, unknown>, key = 'carta'): string {
  const paragraphs = lines(d, key);
  if (!paragraphs.length) return '';
  const [saludo, ...rest] = paragraphs;
  return `<div class="xp-letter" hidden><p class="xp-letter-hello">${esc(saludo)}</p>${rest.map(p => `<p>${esc(p)}</p>`).join('')}<p class="xp-letter-sign">${esc(str(d, 'firma', 'Ricardo'))}</p></div>`;
}

function revealLetter(root: HTMLElement) {
  const letter = root.querySelector<HTMLElement>('.xp-letter');
  if (!letter || !letter.hidden) return;
  letter.hidden = false;
  requestAnimationFrame(() => letter.classList.add('is-in'));
}

export function mountExperiencia(host: HTMLElement, options: ExperienciaOptions): () => void {
  const d = options.data;
  const kind = str(d, 'kind');
  const cleanups: (() => void)[] = [];
  let completed = false;
  const complete = () => {
    if (completed) return;
    completed = true;
    options.onComplete?.();
  };
  const persist = async (value: unknown, status?: HTMLElement) => {
    if (options.preview || !options.save) {
      if (status) status.textContent = 'Vista de revisión: aquí no se guarda nada.';
      return;
    }
    try {
      await options.save(value);
      if (status) status.textContent = 'Guardado. Ricardo lo podrá ver ♡';
    } catch {
      if (status) status.textContent = 'No se pudo guardar ahora. Revisa la conexión e inténtalo otra vez.';
    }
  };
  const ctx = { host, d, options, cleanups, complete, persist };
  const builders: Record<string, (c: typeof ctx) => void> = { maleta, sellos, diario, besitos, mapa, radio, arbolito };
  (builders[kind] ?? ((c: typeof ctx) => { c.host.innerHTML = '<p>Este regalo se está preparando.</p>'; }))(ctx);
  return () => {
    cleanups.forEach(fn => fn());
    host.replaceChildren();
  };
}

type Ctx = {
  host: HTMLElement;
  d: Record<string, unknown>;
  options: ExperienciaOptions;
  cleanups: (() => void)[];
  complete: () => void;
  persist: (value: unknown, status?: HTMLElement) => Promise<void>;
};

/* ───────────── Día 18 · La maleta para mañana ───────────── */
function maleta({ host, d, cleanups, complete }: Ctx) {
  const items = list<Item>(d, 'items');
  const encuentro = str(d, 'encuentro', '2026-12-19');
  host.innerHTML = `<section class="xp-wrap xp-maleta">
    <p class="xp-intro">${esc(str(d, 'intro'))}</p>
    <div class="maleta-stage">
      <div class="maleta" aria-hidden="true">
        <div class="maleta-handle"></div>
        <div class="maleta-lid"><span class="maleta-tag">${esc(str(d, 'etiqueta', 'Ana ♡ Ricardo'))}</span></div>
        <div class="maleta-body"><div class="maleta-inside"></div><span class="maleta-strap"></span></div>
        <div class="maleta-wheels"><i></i><i></i></div>
      </div>
      <p class="maleta-count" aria-live="polite">0 de ${items.length} cositas empacadas</p>
    </div>
    <div class="maleta-items">${items.map((item, i) => `<button type="button" class="maleta-item" data-i="${i}"><span class="maleta-ico">${esc(item.icono)}</span><span>${esc(item.nombre)}</span></button>`).join('')}</div>
    <p class="xp-note" aria-live="polite">Toca cada cosita para meterla en la maleta.</p>
    <div class="maleta-done" hidden>
      <p class="xp-kicker">El vuelo sale en</p>
      <div class="maleta-clock" role="timer"><span><b data-h>00</b><small>horas</small></span><span><b data-m>00</b><small>min</small></span><span><b data-s>00</b><small>seg</small></span></div>
    </div>
    ${letterHtml(d)}
  </section>`;
  const root = host.querySelector<HTMLElement>('.xp-maleta')!;
  const inside = root.querySelector<HTMLElement>('.maleta-inside')!;
  const note = root.querySelector<HTMLElement>('.xp-note')!;
  const count = root.querySelector<HTMLElement>('.maleta-count')!;
  let packed = 0;
  root.querySelectorAll<HTMLButtonElement>('.maleta-item').forEach(button => {
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      button.disabled = true;
      const item = items[Number(button.dataset.i)];
      const chip = document.createElement('span');
      chip.className = 'maleta-chip';
      chip.textContent = item.icono || '♡';
      chip.style.left = `${8 + (packed % 3) * 30 + (packed > 2 ? 12 : 0)}%`;
      chip.style.bottom = `${packed > 2 ? 52 : 10}%`;
      inside.appendChild(chip);
      button.classList.add('is-packed');
      packed++;
      count.textContent = `${packed} de ${items.length} cositas empacadas`;
      note.textContent = item.nota || '';
      note.classList.remove('is-pop'); void note.offsetWidth; note.classList.add('is-pop');
      if (packed === items.length) {
        await wait(reduced() ? 0 : 1400);
        root.classList.add('is-closed');
        count.textContent = 'Maleta lista ♡';
        note.textContent = str(d, 'cierre', 'Todo listo. Ya solo falta que sea mañana.');
        await wait(reduced() ? 0 : 900);
        startClock();
        revealLetter(root);
        complete();
      }
    });
  });
  const startClock = () => {
    const done = root.querySelector<HTMLElement>('.maleta-done')!;
    done.hidden = false;
    const target = bogotaMidnight(encuentro);
    const h = done.querySelector<HTMLElement>('[data-h]')!, m = done.querySelector<HTMLElement>('[data-m]')!, s = done.querySelector<HTMLElement>('[data-s]')!;
    const tick = () => {
      const left = Math.max(0, target - Date.now());
      if (!left) {
        done.querySelector('.xp-kicker')!.textContent = '¡Ya es el día!';
        done.querySelector('.maleta-clock')!.innerHTML = '<span class="maleta-today">Hoy nos vemos ♡</span>';
        clearInterval(timer);
        return;
      }
      h.textContent = String(Math.floor(left / 3.6e6)).padStart(2, '0');
      m.textContent = String(Math.floor(left / 6e4) % 60).padStart(2, '0');
      s.textContent = String(Math.floor(left / 1000) % 60).padStart(2, '0');
    };
    const timer = window.setInterval(tick, 1000);
    tick();
    cleanups.push(() => clearInterval(timer));
  };
}

/* ───────────── Día 19 · Pasaporte del reencuentro ───────────── */
function sellos({ host, d, options, complete, persist }: Ctx) {
  const stamps = list<Item>(d, 'sellos');
  const saved = Array.isArray((options.saved as { sellados?: unknown })?.sellados) ? (options.saved as { sellados: number[] }).sellados : [];
  const done = new Set<number>(saved.filter(n => Number.isInteger(n) && n >= 0 && n < stamps.length));
  host.innerHTML = `<section class="xp-wrap xp-pasaporte">
    <p class="xp-intro">${esc(str(d, 'intro'))}</p>
    <div class="pasaporte">
      <header class="pasaporte-head"><small>República de Nosotros</small><strong>Pasaporte del reencuentro</strong><span>Titular: ${esc(str(d, 'nombre', 'Ana'))} · Válido: ${esc(str(d, 'fecha', '19 de diciembre de 2026'))}</span></header>
      <div class="pasaporte-grid">${stamps.map((st, i) => `<button type="button" class="sello-slot" data-i="${i}" aria-pressed="false"><span class="sello-label">${esc(st.nombre)}</span><span class="sello" aria-hidden="true"><i>${esc(st.icono)}</i><b>19·XII·26</b></span></button>`).join('')}</div>
    </div>
    <p class="xp-note" aria-live="polite">Cuando vivas cada momento, toca su casilla para sellarlo.</p>
    <p class="xp-status" role="status"></p>
    ${letterHtml(d)}
  </section>`;
  const root = host.querySelector<HTMLElement>('.xp-pasaporte')!;
  const note = root.querySelector<HTMLElement>('.xp-note')!;
  const status = root.querySelector<HTMLElement>('.xp-status')!;
  const slots = Array.from(root.querySelectorAll<HTMLButtonElement>('.sello-slot'));
  const finishIfDone = () => {
    if (done.size < stamps.length) return;
    note.textContent = str(d, 'cierre', 'Pasaporte completo.');
    root.classList.add('is-complete');
    revealLetter(root);
    complete();
  };
  slots.forEach((slot, i) => {
    slot.style.setProperty('--tilt', `${(i * 37 % 15) - 7}deg`);
    if (done.has(i)) { slot.classList.add('is-stamped', 'is-instant'); slot.setAttribute('aria-pressed', 'true'); }
    slot.addEventListener('click', () => {
      if (done.has(i)) { note.textContent = stamps[i].nota || ''; return; }
      done.add(i);
      slot.classList.add('is-stamped');
      slot.setAttribute('aria-pressed', 'true');
      note.textContent = stamps[i].nota || '';
      void persist({ sellados: [...done].sort((a, b) => a - b) }, status);
      finishIfDone();
    });
  });
  if (done.size) note.textContent = `Llevas ${done.size} de ${stamps.length} sellos.`;
  finishIfDone();
}

/* ───────────── Día 20 · Diario del 19 ───────────── */
function diario({ host, d, options, complete, persist }: Ctx) {
  const preguntas = list<Pregunta>(d, 'preguntas');
  const saved = (options.saved && typeof options.saved === 'object' ? (options.saved as { respuestas?: unknown }).respuestas : null);
  const answers = Array.isArray(saved) ? saved.map(x => typeof x === 'string' ? x : '') : [];
  host.innerHTML = `<section class="xp-wrap xp-diario">
    <p class="xp-intro">${esc(str(d, 'intro'))}</p>
    <div class="diario-pages">${preguntas.map((p, i) => `<article class="diario-page" style="--r:${i % 2 ? 1.4 : -1.2}deg">
      <p class="diario-q">${esc(p.pregunta)}</p>
      <button type="button" class="diario-reveal" data-i="${i}"><span>Ver lo que escribió ${esc(str(d, 'firma', 'Ricardo'))}</span></button>
      <p class="diario-his" hidden>${esc(p.suya)}</p>
      <label class="diario-yours"><span>Lo tuyo:</span><textarea maxlength="600" rows="3" data-a="${i}" placeholder="Escríbelo como te salga…">${esc(answers[i] || '')}</textarea></label>
    </article>`).join('')}</div>
    <button type="button" class="xp-button diario-save" ${options.preview ? 'disabled title="Solo disponible en la página real"' : ''}>Guardar en nuestro diario ♡</button>
    <p class="xp-status" role="status"></p>
    ${letterHtml(d)}
  </section>`;
  const root = host.querySelector<HTMLElement>('.xp-diario')!;
  const status = root.querySelector<HTMLElement>('.xp-status')!;
  let revealed = 0;
  root.querySelectorAll<HTMLButtonElement>('.diario-reveal').forEach(button => button.addEventListener('click', () => {
    const page = button.closest('.diario-page')!;
    button.hidden = true;
    const his = page.querySelector<HTMLElement>('.diario-his')!;
    his.hidden = false;
    requestAnimationFrame(() => his.classList.add('is-in'));
    revealed++;
    if (revealed === preguntas.length) { revealLetter(root); complete(); }
  }));
  root.querySelector<HTMLButtonElement>('.diario-save')!.addEventListener('click', async () => {
    const respuestas = Array.from(root.querySelectorAll<HTMLTextAreaElement>('textarea')).map(t => t.value.trim().slice(0, 600));
    if (!respuestas.some(Boolean)) { status.textContent = 'Escribe al menos una respuesta antes de guardar.'; return; }
    status.textContent = 'Guardando…';
    await persist({ respuestas }, status);
  });
  if (options.preview) status.textContent = 'En la vista de revisión no se guardan respuestas.';
}

/* ───────────── Día 21 · Frasco de besitos ───────────── */
function besitos({ host, d, complete }: Ctx) {
  const mensajes = lines(d, 'mensajes');
  const meta = Math.max(1, Math.min(mensajes.length, Number(d.meta) || mensajes.length));
  host.innerHTML = `<section class="xp-wrap xp-besitos">
    <p class="xp-intro">${esc(str(d, 'intro'))}</p>
    <button type="button" class="frasco" aria-label="Sacar un besito del frasco">
      <span class="frasco-lid"></span>
      <span class="frasco-glass"><span class="frasco-fill"></span>${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 41) % 78 + 8}%;--y:${(i * 23) % 60 + 12}%;--r:${(i * 53) % 60 - 30}deg">💋</i>`).join('')}</span>
      <span class="frasco-label">Besitos para<br><b>${esc(str(d, 'nombre', 'Ana'))}</b></span>
    </button>
    <p class="besitos-count" aria-live="polite">0 de ${meta} besitos</p>
    <p class="xp-note besitos-msg" aria-live="polite">Toca el frasco.</p>
    <div class="besitos-sky" aria-hidden="true"></div>
    ${letterHtml(d)}
  </section>`;
  const root = host.querySelector<HTMLElement>('.xp-besitos')!;
  const jar = root.querySelector<HTMLButtonElement>('.frasco')!;
  const fill = root.querySelector<HTMLElement>('.frasco-fill')!;
  const kisses = Array.from(root.querySelectorAll<HTMLElement>('.frasco-glass i'));
  const counter = root.querySelector<HTMLElement>('.besitos-count')!;
  const msg = root.querySelector<HTMLElement>('.besitos-msg')!;
  const sky = root.querySelector<HTMLElement>('.besitos-sky')!;
  let n = 0;
  jar.addEventListener('click', () => {
    const text = mensajes[n % mensajes.length] || 'Un besito para ti ♡';
    n++;
    jar.classList.remove('is-shake'); void jar.offsetWidth; jar.classList.add('is-shake');
    const flying = document.createElement('span');
    flying.className = 'besito-fly';
    flying.textContent = '💋';
    flying.style.setProperty('--dx', `${(Math.random() * 160 - 80).toFixed(0)}px`);
    sky.appendChild(flying);
    setTimeout(() => flying.remove(), 1800);
    const left = Math.max(0, 1 - Math.min(n, meta) / meta);
    fill.style.transform = `scaleY(${left})`;
    kisses.forEach((kiss, i) => kiss.classList.toggle('is-gone', i >= Math.ceil(left * kisses.length)));
    counter.textContent = n <= meta ? `${n} de ${meta} besitos` : `${n} besitos (y contando)`;
    msg.textContent = text;
    msg.classList.remove('is-pop'); void msg.offsetWidth; msg.classList.add('is-pop');
    if (n === meta) {
      setTimeout(() => {
        msg.textContent = str(d, 'cierre', 'Se acabaron… mentira. Este frasco se vuelve a llenar cada vez que pienso en ti.');
        fill.style.transform = 'scaleY(1)';
        kisses.forEach(k => k.classList.remove('is-gone'));
        root.classList.add('is-refilled');
        revealLetter(root);
        complete();
      }, reduced() ? 0 : 1600);
    }
  });
}

/* ───────────── Día 22 · El mapa de lo que viene ───────────── */
function mapa({ host, d, options, complete, persist }: Ctx) {
  const paradas = list<Item>(d, 'paradas');
  const savedChoice = options.saved && typeof options.saved === 'object' ? options.saved as { favorita?: number; idea?: string } : {};
  const count = paradas.length;
  const height = count * 130 + 10;
  const points = paradas.map((_, i) => ({ x: i % 2 ? 250 : 70, y: 70 + i * 130 }));
  const path = points.map((p, i) => i ? `C ${points[i - 1].x} ${points[i - 1].y + 75}, ${p.x} ${p.y - 75}, ${p.x} ${p.y}` : `M ${p.x} ${p.y}`).join(' ');
  host.innerHTML = `<section class="xp-wrap xp-mapa">
    <p class="xp-intro">${esc(str(d, 'intro'))}</p>
    <div class="mapa-board" style="aspect-ratio:320/${height}">
      <svg viewBox="0 0 320 ${height}" preserveAspectRatio="xMidYMin meet" aria-hidden="true"><path class="mapa-path-bg" d="${path}"/><path class="mapa-path" d="${path}"/></svg>
      ${paradas.map((p, i) => `<button type="button" class="mapa-stop ${i ? '' : 'is-next'}" data-i="${i}" style="left:${points[i].x / 320 * 100}%;top:${points[i].y / height * 100}%" ${i ? 'disabled' : ''} aria-label="Parada ${i + 1}: ${esc(p.titulo)}"><span>${esc(p.icono)}</span></button>
        <span class="mapa-label ${i % 2 ? 'is-left' : 'is-right'}" style="top:${points[i].y / height * 100}%">${esc(p.titulo)}</span>`).join('')}
      <span class="mapa-marker" aria-hidden="true">♥</span>
    </div>
    <div class="arbol-card mapa-current" aria-live="polite"><strong>Nuestro camino</strong><p>Toca la primera parada para empezar.</p></div>
    <p class="xp-note" aria-live="polite"></p>
    <div class="mapa-pick" hidden>
      <h3>${esc(str(d, 'pregunta', '¿Cuál quieres que hagamos primero?'))}</h3>
      <div class="mapa-options">${paradas.map((p, i) => `<button type="button" class="mapa-option" data-pick="${i}" aria-pressed="${savedChoice.favorita === i}">${esc(p.icono)} ${esc(p.titulo)}</button>`).join('')}</div>
      <label class="diario-yours"><span>¿Y cuál agregarías tú?</span><textarea rows="2" maxlength="400" placeholder="Tu plan va aquí…">${esc(savedChoice.idea || '')}</textarea></label>
      <button type="button" class="xp-button mapa-save" ${options.preview ? 'disabled title="Solo disponible en la página real"' : ''}>Guardar nuestro próximo plan ♡</button>
      <p class="xp-status" role="status"></p>
    </div>
    ${letterHtml(d)}
  </section>`;
  const root = host.querySelector<HTMLElement>('.xp-mapa')!;
  const board = root.querySelector<HTMLElement>('.mapa-board')!;
  const marker = root.querySelector<HTMLElement>('.mapa-marker')!;
  const trail = root.querySelector<SVGPathElement>('.mapa-path')!;
  const note = root.querySelector<HTMLElement>('.xp-note')!;
  const total = trail.getTotalLength?.() || 1;
  trail.style.strokeDasharray = `${total}`;
  trail.style.strokeDashoffset = `${total}`;
  const moveMarker = (i: number) => {
    marker.style.left = `${points[i].x / 320 * 100}%`;
    marker.style.top = `${points[i].y / height * 100}%`;
    marker.classList.add('is-on');
  };
  let reached = -1;
  root.querySelectorAll<HTMLButtonElement>('.mapa-stop').forEach(stop => stop.addEventListener('click', () => {
    const i = Number(stop.dataset.i);
    if (i !== reached + 1) return;
    reached = i;
    stop.classList.remove('is-next');
    stop.classList.add('is-reached');
    moveMarker(i);
    const progress = count > 1 ? i / (count - 1) : 1;
    trail.style.strokeDashoffset = `${total * (1 - progress)}`;
    const card = root.querySelector<HTMLElement>('.mapa-current')!;
    card.innerHTML = `<strong>${esc(paradas[i].icono)} ${esc(paradas[i].titulo)}</strong><p>${esc(paradas[i].texto)}</p>`;
    card.classList.remove('is-pop'); void card.offsetWidth; card.classList.add('is-pop');
    board.querySelectorAll('.mapa-label')[i]?.classList.add('is-in');
    const next = board.querySelector<HTMLButtonElement>(`.mapa-stop[data-i="${i + 1}"]`);
    if (next) { next.disabled = false; next.classList.add('is-next'); note.textContent = 'Sigue a la próxima parada.'; }
    else {
      note.textContent = str(d, 'cierre', 'Este camino lo hacemos juntos.');
      const pick = root.querySelector<HTMLElement>('.mapa-pick')!;
      pick.hidden = false;
      revealLetter(root);
      complete();
    }
  }));
  let favorita = typeof savedChoice.favorita === 'number' ? savedChoice.favorita : -1;
  root.querySelectorAll<HTMLButtonElement>('.mapa-option').forEach(button => button.addEventListener('click', () => {
    favorita = Number(button.dataset.pick);
    root.querySelectorAll('.mapa-option').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  }));
  const status = root.querySelector<HTMLElement>('.mapa-pick .xp-status')!;
  root.querySelector<HTMLButtonElement>('.mapa-save')!.addEventListener('click', async () => {
    if (favorita < 0) { status.textContent = 'Elige primero un plan.'; return; }
    status.textContent = 'Guardando…';
    await persist({ favorita, plan: paradas[favorita]?.titulo, idea: root.querySelector<HTMLTextAreaElement>('.mapa-pick textarea')!.value.trim().slice(0, 400) }, status);
  });
  if (options.preview) status.textContent = 'En la vista de revisión no se guardan respuestas.';
}

/* ───────────── Día 23 · Radio Nosotros ───────────── */
function radio({ host, d, cleanups, complete }: Ctx) {
  const stations = list<Station>(d, 'estaciones').filter(s => typeof s.frecuencia === 'number');
  host.innerHTML = `<section class="xp-wrap xp-radio">
    <p class="xp-intro">${esc(str(d, 'intro'))}</p>
    <div class="radio">
      <div class="radio-top"><span class="radio-brand">Radio ${esc(str(d, 'marca', 'Nosotros'))}</span><span class="radio-led" aria-hidden="true"></span></div>
      <div class="radio-window">
        <div class="radio-scale" aria-hidden="true">${[88, 92, 96, 100, 104, 108].map(f => `<span style="left:${(f - 88) / 20 * 100}%">${f}</span>`).join('')}${stations.map(s => `<i class="radio-mark" data-f="${s.frecuencia}" style="left:${(s.frecuencia - 88) / 20 * 100}%"></i>`).join('')}<span class="radio-needle"></span></div>
      </div>
      <div class="radio-display"><b class="radio-freq">88.0</b><span>FM</span></div>
      <div class="radio-screen" aria-live="polite"><strong class="radio-name">· estática ·</strong><p class="radio-msg">Mueve el dial despacito hasta encontrar una estación.</p></div>
      <div class="radio-controls">
        <button type="button" class="radio-step" data-step="-0.1" aria-label="Bajar frecuencia">◀</button>
        <input class="radio-dial" type="range" min="88" max="108" step="0.1" value="88" aria-label="Dial de la radio">
        <button type="button" class="radio-step" data-step="0.1" aria-label="Subir frecuencia">▶</button>
      </div>
      <div class="radio-grill" aria-hidden="true"></div>
    </div>
    <p class="radio-found" aria-live="polite">0 de ${stations.length} estaciones encontradas</p>
    <button type="button" class="xp-link radio-sound" aria-pressed="false">♪ Activar sonido</button>
    ${letterHtml(d)}
  </section>`;
  const root = host.querySelector<HTMLElement>('.xp-radio')!;
  const dial = root.querySelector<HTMLInputElement>('.radio-dial')!;
  const freq = root.querySelector<HTMLElement>('.radio-freq')!;
  const needle = root.querySelector<HTMLElement>('.radio-needle')!;
  const name = root.querySelector<HTMLElement>('.radio-name')!;
  const msg = root.querySelector<HTMLElement>('.radio-msg')!;
  const foundLabel = root.querySelector<HTMLElement>('.radio-found')!;
  const soundButton = root.querySelector<HTMLButtonElement>('.radio-sound')!;
  const found = new Set<number>();
  let audio: AudioContext | undefined, noiseGain: GainNode | undefined, toneGain: GainNode | undefined, tone: OscillatorNode | undefined;
  const startSound = () => {
    const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audio = new Ctor();
    const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = audio.createBufferSource();
    noise.buffer = buffer; noise.loop = true;
    const filter = audio.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1800; filter.Q.value = 0.6;
    noiseGain = audio.createGain(); noiseGain.gain.value = 0;
    noise.connect(filter).connect(noiseGain).connect(audio.destination);
    noise.start();
    tone = audio.createOscillator(); tone.type = 'sine'; tone.frequency.value = 523.25;
    toneGain = audio.createGain(); toneGain.gain.value = 0;
    tone.connect(toneGain).connect(audio.destination); tone.start();
    update();
  };
  soundButton.addEventListener('click', () => {
    if (!audio) { startSound(); soundButton.textContent = '♪ Silenciar'; soundButton.setAttribute('aria-pressed', 'true'); return; }
    if (audio.state === 'running') { void audio.suspend(); soundButton.textContent = '♪ Activar sonido'; soundButton.setAttribute('aria-pressed', 'false'); }
    else { void audio.resume(); soundButton.textContent = '♪ Silenciar'; soundButton.setAttribute('aria-pressed', 'true'); }
  });
  cleanups.push(() => { void audio?.close().catch(() => undefined); });
  let current = -1;
  const update = () => {
    const f = Number(dial.value);
    freq.textContent = f.toFixed(1);
    needle.style.left = `${(f - 88) / 20 * 100}%`;
    let best = -1, bestDist = Infinity;
    stations.forEach((s, i) => { const dist = Math.abs(s.frecuencia - f); if (dist < bestDist) { bestDist = dist; best = i; } });
    const clarity = best >= 0 ? Math.max(0, 1 - bestDist / 0.6) : 0;
    root.style.setProperty('--clarity', clarity.toFixed(2));
    if (audio && noiseGain && toneGain) {
      noiseGain.gain.setTargetAtTime(0.09 * (1 - clarity), audio.currentTime, 0.05);
      toneGain.gain.setTargetAtTime(clarity > 0.85 ? 0.035 : 0, audio.currentTime, 0.08);
      if (tone && best >= 0) tone.frequency.setTargetAtTime([523.25, 587.33, 659.25, 698.46, 783.99, 880][best % 6], audio.currentTime, 0.05);
    }
    if (best >= 0 && bestDist <= 0.15) {
      if (current !== best) {
        current = best;
        const s = stations[best];
        name.textContent = `${s.frecuencia.toFixed(1)} · ${s.nombre}`;
        msg.textContent = s.mensaje;
        root.classList.add('is-tuned');
        root.querySelector(`.radio-mark[data-f="${s.frecuencia}"]`)?.classList.add('is-found');
        if (!found.has(best)) {
          found.add(best);
          foundLabel.textContent = `${found.size} de ${stations.length} estaciones encontradas`;
          if (found.size === stations.length) {
            foundLabel.textContent = str(d, 'cierre', 'Encontraste todas. Todas las emisoras dicen lo mismo: te amo.');
            revealLetter(root);
            complete();
          }
        }
      }
    } else if (current !== -1 || !root.classList.contains('is-static')) {
      current = -1;
      root.classList.remove('is-tuned');
      root.classList.add('is-static');
      name.textContent = clarity > 0.3 ? '· se escucha algo… ·' : '· estática ·';
      msg.textContent = clarity > 0.3 ? 'Casi. Mueve el dial un poquito más.' : 'Mueve el dial despacito hasta encontrar una estación.';
    }
  };
  dial.addEventListener('input', update);
  root.querySelectorAll<HTMLButtonElement>('.radio-step').forEach(b => b.addEventListener('click', () => {
    dial.value = String(Math.min(108, Math.max(88, Math.round((Number(dial.value) + Number(b.dataset.step)) * 10) / 10)));
    update();
  }));
  update();
}

/* ───────────── Día 24 · El arbolito de Nochebuena ───────────── */
function arbolito({ host, d, cleanups, complete }: Ctx) {
  const adornos = list<Item>(d, 'adornos');
  const spots = [[160, 118], [128, 168], [194, 172], [104, 226], [160, 232], [218, 224], [84, 290], [136, 300], [190, 298], [238, 288], [112, 352], [208, 356]];
  const colors = ['#e0668f', '#f4d58d', '#ff9eb5', '#9fd3c7', '#f6a6c0', '#ffd27a'];
  host.innerHTML = `<section class="xp-wrap xp-arbol">
    <p class="xp-intro">${esc(str(d, 'intro'))}</p>
    <div class="arbol-stage">
      <canvas class="arbol-fireworks" width="640" height="760" aria-hidden="true"></canvas>
      <svg class="arbol-svg" viewBox="0 0 320 420" aria-hidden="true">
        <defs><radialGradient id="arbol-glow"><stop stop-color="#fff3c4"/><stop offset=".45" stop-color="#ffd27a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
        <circle class="arbol-halo" cx="160" cy="62" r="70" fill="url(#arbol-glow)"/>
        <path d="M160 70 70 190h40L58 270h46L36 380h248l-68-110h46l-52-80h40Z" fill="#1f5a43"/>
        <path d="M160 70 110 190h22l-38 80h26l-42 110h82Z" fill="#2c7356" opacity=".55"/>
        <path class="arbol-garland" d="M98 196q62 30 124-4M78 276q82 40 166-6M56 372q104 26 208-8" fill="none" stroke="#f4d58d" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>
        <rect x="146" y="380" width="28" height="30" rx="3" fill="#6b4226"/>
        <g class="arbol-gifts"><rect x="80" y="392" width="40" height="24" rx="3" fill="#e0668f"/><rect x="97" y="392" width="6" height="24" fill="#f4d58d"/><rect x="206" y="388" width="44" height="28" rx="3" fill="#f4d58d"/><rect x="225" y="388" width="6" height="28" fill="#e0668f"/></g>
        <path class="arbol-star" d="m160 36 9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3Z"/>
      </svg>
      ${adornos.slice(0, spots.length).map((a, i) => `<button type="button" class="adorno" data-i="${i}" style="left:${spots[i][0] / 320 * 100}%;top:${spots[i][1] / 420 * 100}%;--c:${colors[i % colors.length]};--delay:${(i % 4) * .35}s" aria-label="Adorno del día ${esc(a.titulo)}"><span>${esc(a.icono)}</span></button>`).join('')}
      <button type="button" class="arbol-star-button" disabled aria-label="Encender la estrella"></button>
    </div>
    <div class="arbol-card" aria-live="polite"><strong>Toca cada adorno</strong><p>Cada uno guarda un día de este diciembre.</p></div>
    <p class="arbol-count">0 de ${Math.min(adornos.length, spots.length)} adornos encendidos</p>
    ${letterHtml(d)}
  </section>`;
  const root = host.querySelector<HTMLElement>('.xp-arbol')!;
  const card = root.querySelector<HTMLElement>('.arbol-card')!;
  const countLabel = root.querySelector<HTMLElement>('.arbol-count')!;
  const starButton = root.querySelector<HTMLButtonElement>('.arbol-star-button')!;
  const total = Math.min(adornos.length, spots.length);
  const lit = new Set<number>();
  root.querySelectorAll<HTMLButtonElement>('.adorno').forEach(button => button.addEventListener('click', () => {
    const i = Number(button.dataset.i);
    const a = adornos[i];
    button.classList.add('is-lit');
    lit.add(i);
    card.innerHTML = `<strong>${esc(a.titulo)}</strong><p>${esc(a.texto)}</p>`;
    card.classList.remove('is-pop'); void card.offsetWidth; card.classList.add('is-pop');
    countLabel.textContent = `${lit.size} de ${total} adornos encendidos`;
    if (lit.size === total && starButton.disabled) {
      starButton.disabled = false;
      root.classList.add('is-ready');
      countLabel.textContent = 'Falta lo último: toca la estrella ✦';
    }
  }));
  starButton.addEventListener('click', () => {
    if (root.classList.contains('is-starlit')) return;
    root.classList.add('is-starlit');
    starButton.disabled = true;
    card.innerHTML = `<strong>${esc(str(d, 'estrellaTitulo', 'Feliz Navidad'))}</strong><p>${esc(str(d, 'estrellaTexto'))}</p>`;
    countLabel.textContent = '';
    fireworks();
    setTimeout(() => { revealLetter(root); complete(); }, reduced() ? 0 : 1800);
  });
  const fireworks = () => {
    if (reduced()) return;
    const canvas = root.querySelector<HTMLCanvasElement>('.arbol-fireworks')!;
    const g = canvas.getContext('2d');
    if (!g) return;
    type P = { x: number; y: number; vx: number; vy: number; life: number; color: string };
    let parts: P[] = [];
    let raf = 0, bursts = 0, last = performance.now(), nextBurst = 0;
    const burst = () => {
      const x = 120 + Math.random() * 400, y = 120 + Math.random() * 260;
      const color = colors[Math.floor(Math.random() * colors.length)];
      for (let k = 0; k < 70; k++) {
        const angle = (k / 70) * Math.PI * 2, speed = 90 + Math.random() * 130;
        parts.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color });
      }
      bursts++;
    };
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      nextBurst -= dt;
      if (bursts < 9 && nextBurst <= 0) { burst(); nextBurst = 0.45 + Math.random() * 0.4; }
      g.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach(p => {
        p.vy += 120 * dt; p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 0.75;
        g.globalAlpha = Math.max(0, p.life);
        g.fillStyle = p.color;
        g.beginPath(); g.arc(p.x, p.y, 2.6, 0, Math.PI * 2); g.fill();
      });
      g.globalAlpha = 1;
      parts = parts.filter(p => p.life > 0);
      if (parts.length || bursts < 9) raf = requestAnimationFrame(frame);
      else g.clearRect(0, 0, canvas.width, canvas.height);
    };
    raf = requestAnimationFrame(frame);
    cleanups.push(() => cancelAnimationFrame(raf));
  };
}

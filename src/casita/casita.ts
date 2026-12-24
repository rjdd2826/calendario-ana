import './casita.css';
import { ACESFilmicToneMapping, Group, Object3D, PerspectiveCamera, Plane, PMREMGenerator, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildExterior } from './afuera';
import { buildInterior, DOOR, RUG, SOFA, walkable } from './adentro';
import { buildKey } from './llave';
import { buildMuneco, type Muneco, type Quien } from './muneco';
import { clamp, disposeScene, easeBack, easeInOut, glow, mix, Tweens } from './util';

export type CasitaOptions = { data: Record<string, unknown>; preview: boolean; complete: () => void };
type Cancion = { titulo: string; src: string };
type Acto = 'abrazo' | 'beso' | 'baile' | 'sofa' | 'corazon' | 'foto';
type Mensaje = { t: string; de?: Quien; [key: string]: unknown };

const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const LISTA = 'ana-casita-25';
const recordar = { get: () => { try { return localStorage.getItem(LISTA) === '1'; } catch { return false; } }, set: () => { try { localStorage.setItem(LISTA, '1'); } catch { /* sin memoria, se vuelve a armar */ } } };

/** La página: una tarjeta que abre la casita a pantalla completa. */
export function mountCasita(host: HTMLElement, o: CasitaOptions): () => void {
  const yo: Quien = new URLSearchParams(location.search).get('soy') === 'ricardo' ? 'ricardo' : 'ana';
  let close: (() => void) | undefined;
  const paint = () => {
    const volver = yo === 'ana' && recordar.get() && !o.preview;
    host.innerHTML = `<section class="c25-card"><div class="c25-doorlight" aria-hidden="true"></div>
      ${yo === 'ricardo'
        ? '<h2>Tu entrada a la casita</h2><p>Ana está del otro lado. Desde aquí ves por dónde va, y cuando esté lista te toca timbrar.</p>'
        : volver ? '<h2>La casita sigue prendida</h2><p>Entra cuando quieras. Está igualita a como la dejaste.</p>'
          : '<h2>Eran 24 regalos.<br>Este es el 25.</h2><p>Todavía no existe. Te toca ayudarme a hacerlo.</p>'}
      <button type="button" class="c25-main" data-enter>${yo === 'ricardo' ? 'Ir a la puerta' : volver ? 'Volver a la casita' : 'Empezar'}</button>
      ${volver ? '<button type="button" class="c25-text" data-again>Armarla otra vez</button>' : yo === 'ana' ? '<p class="c25-tip">Sube el volumen y ponte cómoda.</p>' : ''}</section>`;
    const enter = (desdeCero: boolean) => { close = openCasita(o, yo, desdeCero, () => { close = undefined; paint(); host.querySelector<HTMLElement>('[data-enter]')?.focus(); }); };
    host.querySelector('[data-enter]')!.addEventListener('click', () => enter(!volver));
    host.querySelector('[data-again]')?.addEventListener('click', () => enter(true));
  };
  paint();
  return () => { close?.(); host.replaceChildren(); };
}

function openCasita(o: CasitaOptions, yo: Quien, desdeCero: boolean, onClose: () => void): () => void {
  const d = o.data, otro: Quien = yo === 'ana' ? 'ricardo' : 'ana';
  const nombres: Record<Quien, string> = { ana: String(d.nombre || 'Ana'), ricardo: String(d.firma || 'Ricardo') };
  const list = <T>(key: string) => Array.isArray(d[key]) ? d[key] as T[] : [];
  const pasos = list<{ frase: string }>('pasos'), carta = list<string>('carta'), canciones = list<Cancion>('canciones');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let alive = true;

  const root = document.createElement('div');
  root.className = 'c25'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'La casita rosada');
  root.innerHTML = `<canvas class="c25-canvas" tabindex="0" aria-label="La casita rosada en 3D"></canvas><div class="c25-fade" aria-hidden="true"></div>
    <div class="c25-top"><p class="c25-status" role="status" hidden></p><button type="button" class="c25-round" data-sound aria-label="Silenciar">♫</button><button type="button" class="c25-round" data-close aria-label="Salir de la casita">✕</button></div>
    <div class="c25-bubbles" aria-live="polite"></div>
    <div class="c25-foot"><div class="c25-dots" hidden></div><p class="c25-line" aria-live="polite"></p><div class="c25-actions"></div></div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add('c25-open');
  const $ = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const canvas = $<HTMLCanvasElement>('.c25-canvas'), fade = $('.c25-fade'), line = $('.c25-line'), actions = $('.c25-actions'), dots = $('.c25-dots'), status = $('.c25-status'), bubbles = $('.c25-bubbles');
  canvas.focus({ preventScroll: true });

  const say = (text: string) => { if (line.textContent === text) return; line.textContent = text; line.classList.remove('is-in'); void line.offsetWidth; if (text) line.classList.add('is-in'); clearTimeout(lineTimer); if (juntos()) lineTimer = window.setTimeout(() => say(''), 5500); };
  let lineTimer = 0;
  const buttons = (html: string) => { actions.innerHTML = html; };
  const button = (label: string, run: () => void, kind = 'c25-main') => { const b = document.createElement('button'); b.type = 'button'; b.className = kind; b.textContent = label; b.addEventListener('click', run); return b; };
  const setStatus = (text: string) => { status.hidden = !text; status.textContent = text; };

  /* ── Sonido ── */
  const audio = (src: string, volume = 1, loop = false) => { const a = new Audio(src); a.volume = volume; a.loop = loop; a.preload = 'auto'; return a; };
  const music = audio('/audio/dia-25-casita.mp3', 0.75, true), song = audio(canciones[0]?.src || '');
  const sfx = { golpe: audio('/audio/dia-25-golpe.mp3', 0.8), llave: audio('/audio/dia-25-llave.mp3'), timbre: audio('/audio/dia-25-timbre.mp3') };
  const sounds = [music, song, ...Object.values(sfx)];
  let soundOn = true, songIndex = -1;
  const play = (name: keyof typeof sfx) => { sfx[name].currentTime = 0; void sfx[name].play().catch(() => undefined); };
  // iPhone solo deja sonar después los audios que se tocaron en un gesto: este es el gesto.
  void music.play().catch(() => undefined);
  for (const a of [song, ...Object.values(sfx)]) { a.muted = true; void a.play().then(() => { if (songIndex < 0 || a !== song) { a.pause(); a.currentTime = 0; } a.muted = !soundOn; }).catch(() => { a.muted = !soundOn; }); }
  $('[data-sound]').addEventListener('click', event => {
    soundOn = !soundOn; sounds.forEach(a => { a.muted = !soundOn; });
    const b = event.currentTarget as HTMLElement; b.classList.toggle('is-off', !soundOn); b.setAttribute('aria-label', soundOn ? 'Silenciar' : 'Activar el sonido');
  });

  /* ── Escena ── */
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch {
    root.classList.add('no-3d');
    say('Este celular no pudo mostrar la casita en 3D, pero la carta sí es para ti.');
    const leave = () => { if (!alive) return; alive = false; sounds.forEach(a => a.pause()); root.remove(); document.documentElement.classList.remove('c25-open'); onClose(); };
    actions.appendChild(button('Leer la carta', () => showLetter(() => { o.complete(); leave(); })));
    $('[data-close]').addEventListener('click', leave);
    return leave;
  }
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  let ratio = Math.min(2, devicePixelRatio || 1);
  const camera = new PerspectiveCamera(42, 1, 0.1, 220), tweens = new Tweens(), raycaster = new Raycaster(), pointer = new Vector2();
  let outside: ReturnType<typeof buildExterior> | undefined, inside: ReturnType<typeof buildInterior> | undefined, gente: Record<Quien, Muneco> | undefined, llave: Group | undefined, llaveGlow: Object3D | undefined;
  let place: 'afuera' | 'adentro' = 'afuera', mode: 'cargando' | 'construir' | 'ocupado' | 'llave' | 'sala' | 'puerta' = 'cargando';
  let paso = 0, yaw = 0, yawSpeed = 0, dragging = false, moved = 0, lastX = 0;
  const view = { x: 0, y: 2.0, z: 0, width: 5.9, pitch: 0.13, yaw: 0, near: 9 };
  const fit = (width: number) => width / 2 / (Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
  const resize = () => { const w = root.clientWidth, h = root.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const observer = new ResizeObserver(resize); observer.observe(root);

  const flyTo = (to: Partial<typeof view>, seconds: number) => { const from = { ...view }; const keys = Object.keys(to) as (keyof typeof view)[]; return tweens.run(calm ? 0.2 : seconds, k => { const e = easeInOut(k); keys.forEach(key => { view[key] = mix(from[key], to[key]!, e); }); }); };
  const dim = (on: boolean) => { fade.classList.toggle('is-on', on); return tweens.wait(calm ? 0.1 : 0.75); };

  const cameraNow = { x: 0, y: 1.2, d: 7 };
  const placeCamera = (dt: number) => {
    if (!dragging) { yaw += yawSpeed * dt; yawSpeed *= Math.exp(-dt * 3); }
    if (place === 'afuera') {
      yaw = clamp(yaw, -1.15, 1.15);
      const dist = Math.max(view.near, Math.min(20, fit(view.width))), a = view.yaw + yaw;
      camera.position.set(view.x + Math.sin(a) * Math.cos(view.pitch) * dist, view.y + Math.sin(view.pitch) * dist, view.z + Math.cos(a) * Math.cos(view.pitch) * dist);
      camera.lookAt(view.x, view.y, view.z);
      return;
    }
    yaw = clamp(yaw, -0.42, 0.42);
    const a = gente![yo], b = juntos() ? gente![otro] : a, close = acto && acto !== 'sofa' ? 0.55 : 1;
    const want = Math.max(4.4 * close, Math.min(9.5, fit(Math.abs(a.pos.x - b.pos.x) + 2.5 * close)));
    const k = 1 - Math.exp(-dt * 2.6), mz = (a.pos.z + b.pos.z) / 2;
    cameraNow.x += (clamp((a.pos.x + b.pos.x) / 2, -2.1, 2.1) - cameraNow.x) * k; cameraNow.d += (want + mz * 0.8 - cameraNow.d) * k; cameraNow.y += ((close < 1 ? 1.05 : 1.2) - cameraNow.y) * k;
    camera.position.set(cameraNow.x + Math.sin(yaw) * cameraNow.d, cameraNow.y + 0.16 * cameraNow.d, Math.cos(yaw) * cameraNow.d);
    // El pie de pantalla tapa la parte baja: se mira un poco más abajo para subir la escena.
    camera.lookAt(cameraNow.x, cameraNow.y - 0.055 * cameraNow.d, 0);
  };

  /* ── Conexión ── */
  let socket: WebSocket | undefined, retry = 0, retryTimer = 0, replaced = false;
  let otroPresente = false, otroDentro = false, yoDentro = false, timbrando = false, etapaAna = '', ultimaEtapa = '';
  const send = (m: Record<string, unknown>) => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(m)); };
  const etapa = (e: string) => { ultimaEtapa = e; send({ t: 'etapa', etapa: e }); };
  const connect = () => {
    if (!alive || replaced) return;
    const ws = socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/casita?soy=${yo}${o.preview ? '&preview=1' : ''}`);
    ws.addEventListener('open', () => {
      retry = 0;
      if (yo === 'ana' && ultimaEtapa) send({ t: 'etapa', etapa: ultimaEtapa });
      if (yoDentro) { send({ t: 'dentro' }); if (gente) send({ t: 'ir', x: gente[yo].pos.x, z: gente[yo].pos.z }); }
    });
    ws.addEventListener('message', event => { if (event.data !== 'pong' && ws === socket) receive(JSON.parse(String(event.data)) as Mensaje); });
    ws.addEventListener('close', event => {
      if (!alive || ws !== socket) return;
      if (event.code === 4001) { replaced = true; setStatus('La casita se abrió en otro lado. Cierra una de las dos.'); return; }
      otroPresente = false; refresh();
      retryTimer = window.setTimeout(connect, Math.min(8000, 700 * 2 ** retry++));
    });
  };
  const ping = window.setInterval(() => { if (socket?.readyState === WebSocket.OPEN) socket.send('ping'); }, 20000);

  const receive = (m: Mensaje) => {
    if (m.t === 'estado') {
      const presentes = m.presentes as Quien[], dentro = m.dentro as Quien[];
      otroPresente = presentes.includes(otro); etapaAna = String(m.etapa || ''); timbrando = Boolean(m.timbre) && yo === 'ana';
      if (otroDentro && !dentro.includes(otro)) { otroDentro = false; soltar(); if (gente) gente[otro].root.visible = false; }
      if (otroPresente && dentro.includes(otro)) llegoAdentro((m.pos as Partial<Record<Quien, { x: number; z: number }>>)[otro]);
      const musica = m.musica as { i: number; segundos: number } | null;
      if (musica && yoDentro) ponerCancion(musica.i, false, musica.segundos);
    } else if (m.t === 'llego') { otroPresente = true; if (yo === 'ana' && ultimaEtapa) etapa(ultimaEtapa); }
    else if (m.t === 'salio') { otroPresente = false; timbrando = false; etapaAna = ''; if (otroDentro) { otroDentro = false; soltar(); if (gente) gente[otro].root.visible = false; if (yoDentro) say(`${nombres[otro]} salió un momentico. Si vuelve, aparece aquí.`); } }
    else if (m.t === 'etapa') etapaAna = String(m.etapa);
    else if (m.t === 'timbre') { timbrando = true; if (yoDentro && mode === 'sala') play('timbre'); }
    else if (m.t === 'abre') void entrar();
    else if (m.t === 'dentro') llegoAdentro();
    else if (m.t === 'ir' && gente) { soltar(); gente[otro].goTo(Number(m.x), Number(m.z)); }
    else if (m.t === 'acto') empezarActo(m.k as Acto, Number(m.x), Number(m.z));
    else if (m.t === 'decir') globo(otro, String(m.texto));
    else if (m.t === 'musica') ponerCancion(Number(m.i), false);
    refresh();
  };

  /* ── Adentro, los dos ── */
  function juntos() { return yoDentro && otroDentro; }
  let acto: Acto | null = null, actoCentro = { x: 0, z: 0 }, actoTiempo = 0, actoListo = false, entrando = false;
  const soltar = () => { acto = null; actoListo = false; if (gente) for (const q of ['ana', 'ricardo'] as const) { gente[q].setPose('libre'); gente[q].look(null); } };
  const llegoAdentro = (p?: { x: number; z: number }) => {
    if (otroDentro) return; otroDentro = true; timbrando = false;
    if (!gente || entrando) return;
    gente[otro].root.visible = true;
    const spot = p ?? { x: 0.7, z: 1.0 }; gente[otro].place(spot.x, spot.z, 0);
  };
  const ponerCancion = (i: number, avisar: boolean, desde = 0) => {
    songIndex = canciones[i] ? i : -1;
    if (avisar) send({ t: 'musica', i: songIndex });
    inside?.setPlaying(songIndex >= 0); music.volume = songIndex >= 0 ? 0 : 0.75;
    if (songIndex < 0) { song.pause(); if (soundOn) void music.play().catch(() => undefined); return; }
    music.pause(); song.src = canciones[i].src; song.muted = !soundOn;
    if (desde > 0) song.addEventListener('loadedmetadata', () => { if (desde < song.duration) song.currentTime = desde; }, { once: true });
    void song.play().catch(() => say('Toca el tocadiscos para oír la canción.'));
    say(`Suena «${canciones[i].titulo}», cantada por ${yo === 'ricardo' ? 'ti' : nombres.ricardo}.`);
  };
  song.addEventListener('ended', () => ponerCancion(-1, false));

  /** Dónde se sienta cada uno, siguiendo el ángulo del sofá. */
  const asiento = (q: Quien) => { const side = q === 'ana' ? 0.36 : -0.36, front = 0.12; return { x: SOFA.x + Math.cos(SOFA.angle) * side + Math.sin(SOFA.angle) * front, z: SOFA.z - Math.sin(SOFA.angle) * side + Math.cos(SOFA.angle) * front }; };
  const empezarActo = (k: Acto, x: number, z: number) => {
    if (!gente || !juntos()) return;
    if (k === 'corazon') { inside!.heartsAt(gente[otro].pos.x, 1.35, gente[otro].pos.z, 8); inside!.heartsAt(gente[yo].pos.x, 1.35, gente[yo].pos.z, 8); return; }
    soltar(); acto = k; actoTiempo = 0; actoCentro = { x, z };
    const gap = k === 'foto' ? 0.27 : k === 'baile' ? 0.33 : 0.21;
    if (k === 'sofa') { const a = asiento('ana'), r = asiento('ricardo'); gente.ana.goTo(a.x, a.z); gente.ricardo.goTo(r.x, r.z); }
    else { gente.ana.goTo(x - gap, z); gente.ricardo.goTo(x + gap, z); }
    if (k === 'baile' && songIndex < 0) ponerCancion(0, false);
  };
  const hacer = (k: Acto) => {
    if (!gente || !juntos()) return;
    const mid = k === 'foto' ? { x: 0, z: 0.55 } : walkable((gente.ana.pos.x + gente.ricardo.pos.x) / 2, (gente.ana.pos.z + gente.ricardo.pos.z) / 2), c = k === 'baile' ? { x: RUG.x, z: RUG.z } : mid;
    send({ t: 'acto', k, x: c.x, z: c.z }); empezarActo(k, c.x, c.z);
  };
  const updateActo = (dt: number) => {
    if (!acto || !gente) return;
    const { ana, ricardo } = gente;
    if (!actoListo) {
      if (!ana.arrived() || !ricardo.arrived()) return;
      actoListo = true; actoTiempo = 0;
      if (acto === 'sofa') { for (const q of ['ana', 'ricardo'] as const) { const p = asiento(q); gente[q].place(p.x, p.z, SOFA.angle); } ana.setPose('sofa'); ricardo.setPose('sofa'); }
      else if (acto === 'foto') { ana.look(0.12); ricardo.look(-0.12); ana.setPose('foto'); ricardo.setPose('foto'); void tomarFoto(); }
      else { ana.look(Math.PI / 2); ricardo.look(-Math.PI / 2); ana.setPose(acto as 'abrazo'); ricardo.setPose(acto as 'abrazo'); }
      if (acto !== 'foto') inside!.heartsAt((ana.pos.x + ricardo.pos.x) / 2, 1.4, (ana.pos.z + ricardo.pos.z) / 2, acto === 'beso' ? 20 : 12);
      if (acto === 'abrazo' || acto === 'beso') navigator.vibrate?.([60, 80, 140]);
    }
    const before = actoTiempo; actoTiempo += dt;
    if (acto === 'baile') {
      const a = actoTiempo * 0.55; ana.place(actoCentro.x - Math.cos(a) * 0.3, actoCentro.z + Math.sin(a) * 0.3, Math.PI / 2 + a); ricardo.place(actoCentro.x + Math.cos(a) * 0.3, actoCentro.z - Math.sin(a) * 0.3, -Math.PI / 2 + a);
      ana.look(Math.PI / 2 + a); ricardo.look(-Math.PI / 2 + a);
      if (Math.floor(before / 2.5) !== Math.floor(actoTiempo / 2.5)) inside!.heartsAt(actoCentro.x, 1.4, actoCentro.z, 3);
    }
    if ((acto === 'abrazo' && actoTiempo > 7) || (acto === 'beso' && actoTiempo > 3.4)) soltar();
  };

  const globo = (quien: Quien, texto: string) => {
    bubbles.querySelector(`[data-q=${quien}]`)?.remove();
    const b = document.createElement('p'); b.dataset.q = quien; b.className = `c25-bubble is-${quien}`; b.textContent = texto; bubbles.appendChild(b);
    window.setTimeout(() => b.remove(), 5000 + texto.length * 60);
  };
  const anchor = new Vector3();
  const updateBubbles = () => {
    if (!gente) return;
    let previa: DOMRect | undefined;
    bubbles.querySelectorAll<HTMLElement>('.c25-bubble').forEach(b => {
      gente![b.dataset.q as Quien].head.getWorldPosition(anchor); anchor.y += 0.42; anchor.project(camera);
      const w = root.clientWidth, half = b.offsetWidth / 2 + 8;
      const x = clamp((anchor.x + 1) / 2 * w + (juntos() && actoListo ? (b.dataset.q === 'ana' ? -half * 0.6 : half * 0.6) : 0), half, w - half); let y = Math.max(b.offsetHeight + 64, (1 - anchor.y) / 2 * root.clientHeight);
      // Si los dos hablan a la vez, un globo queda encima del otro.
      if (previa && x + half > previa.left && x - half < previa.right && y > previa.top - 8) y = previa.top - 8;
      previa = new DOMRect(x - half, y - b.offsetHeight, half * 2, b.offsetHeight);
      b.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    });
  };

  /* ── Foto de los dos ── */
  let fotoEnCurso = false;
  const tomarFoto = async () => {
    if (fotoEnCurso) return; fotoEnCurso = true;
    for (const n of ['3', '2', '1']) { say(`¡Sonrían! ${n}`); await tweens.wait(0.8); }
    if (!alive || !inside || !gente) return;
    root.classList.add('is-flash'); window.setTimeout(() => root.classList.remove('is-flash'), 500);
    const W = 1080, H = 1080, shot = new PerspectiveCamera(36, W / H, 0.1, 60);
    shot.position.set(0, 1.55, 4.6); shot.lookAt(0, 1.18, 0);
    renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.render(inside.scene, shot);
    const out = document.createElement('canvas'); out.width = 1200; out.height = 1440;
    const g = out.getContext('2d')!; g.fillStyle = '#fffaf3'; g.fillRect(0, 0, 1200, 1440); g.drawImage(canvas, 60, 60, W, H);
    resize();
    g.textAlign = 'center'; g.fillStyle = '#a72d4b'; g.font = '700 72px "Dancing 25", cursive'; g.fillText(String(d.foto || 'Nuestra primera Navidad en casa'), 600, 1260, 1080);
    g.fillStyle = '#7a5560'; g.font = '34px "Playfair 25", Georgia, serif'; g.fillText(`${nombres.ana} y ${nombres.ricardo} · 25 de diciembre de 2026`, 600, 1335);
    const blob = await new Promise<Blob | null>(resolve => out.toBlob(resolve, 'image/jpeg', 0.92));
    fotoEnCurso = false; say(''); soltar(); refresh();
    if (!blob || !alive) return;
    const url = URL.createObjectURL(blob), file = new File([blob], 'nuestra-navidad-en-casa.jpg', { type: 'image/jpeg' });
    const modal = document.createElement('div'); modal.className = 'c25-sheet is-photo'; modal.innerHTML = `<div class="c25-photo"><img src="${url}" alt="${esc(nombres.ana)} y ${esc(nombres.ricardo)} en la sala de la casita"><div class="c25-row"></div></div>`;
    const row = modal.querySelector('.c25-row')!, done = () => { modal.remove(); URL.revokeObjectURL(url); };
    row.appendChild(button('Guardar la foto', () => {
      if (navigator.canShare?.({ files: [file] })) void navigator.share({ files: [file] }).catch(() => undefined);
      else { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); }
    }));
    row.appendChild(button('Volver', done, 'c25-second'));
    root.appendChild(modal); modal.querySelector('button')!.focus();
  };

  /* ── Carta ── */
  function showLetter(after: () => void) {
    const sheet = document.createElement('div'); sheet.className = 'c25-sheet';
    const [saludo, ...resto] = carta;
    sheet.innerHTML = `<article class="c25-letter"><p class="c25-hello">${esc(saludo)}</p>${resto.map(p => `<p>${esc(p)}</p>`).join('')}<p class="c25-sign">${esc(nombres.ricardo)}</p><div class="c25-row"></div></article>`;
    sheet.querySelector('.c25-row')!.appendChild(button('Guardar la carta', () => { sheet.classList.add('is-out'); window.setTimeout(() => { sheet.remove(); after(); }, calm ? 0 : 450); }));
    root.appendChild(sheet); sheet.scrollTop = 0;
  }

  /* ── Botones según el momento ── */
  let firma = '';
  const refresh = () => {
    if (!alive || mode === 'cargando') return;
    if (yo === 'ricardo' && mode === 'puerta') {
      const paso = etapaAna.match(/^paso-(\d)$/);
      const texto = !otroPresente ? `${nombres.ana} todavía no ha entrado. Espérala aquí: esta pantalla cambia sola.`
        : etapaAna === 'lista' ? timbrando ? 'Timbraste. Ya viene a abrirte…' : `${nombres.ana} ya está adentro. Tócale el timbre.`
          : etapaAna === 'carta' ? `${nombres.ana} está leyendo tu carta…` : etapaAna === 'adentro' ? `${nombres.ana} acaba de entrar y está mirando la sala…`
            : etapaAna === 'llave' ? `${nombres.ana} está abriendo la puerta con la llave…` : `${nombres.ana} está levantando la casita${paso ? `: va en ${paso[1]} de ${pasos.length}` : ''}…`;
      say(texto);
      const key = `r-${otroPresente && etapaAna === 'lista'}-${timbrando}`; if (key === firma) return; firma = key; buttons('');
      if (otroPresente && etapaAna === 'lista') actions.appendChild(button(timbrando ? 'Timbrar otra vez' : 'Tocar el timbre', () => { timbrando = true; play('timbre'); send({ t: 'timbre' }); refresh(); }));
      return;
    }
    if (mode !== 'sala' || !inside) return;
    setStatus(juntos() ? `${nombres.ana} y ${nombres.ricardo}, en casa` : '');
    const key = !inside.giftOpened && yo === 'ana' ? 'caja' : juntos() ? 'juntos' : ultimaEtapa !== 'lista' && yo === 'ana' ? 'carta' : timbrando ? 'timbre' : otroPresente ? 'cerca' : 'sola';
    if (key === firma) return; firma = key; buttons('');
    if (key === 'caja') { say('Hay una cajita para ti en el tapete.'); actions.appendChild(button('Abrir la cajita', () => void abrirCajita(), 'c25-second')); }
    else if (key === 'timbre') { say('¡Están timbrando!'); play('timbre'); actions.appendChild(button('Abrir la puerta', () => void abrirle())); }
    else if (key === 'cerca') { say(yo === 'ana' ? 'Shh… ¿oyes pasos en la nieve?' : ''); }
    else if (key === 'sola') {
      say(yo === 'ana' ? `La casita está lista. Solo falta ${nombres.ricardo}.` : `${nombres.ana} salió un momentico.`);
      if (yo === 'ana') { const a = document.createElement('a'); a.className = 'c25-main'; a.target = '_blank'; a.rel = 'noopener'; a.href = `https://wa.me/?text=${encodeURIComponent(String(d.aviso || ''))}`; a.textContent = `Avisarle a ${nombres.ricardo}`; actions.appendChild(a); }
    } else if (key === 'juntos') {
      const bar = document.createElement('div'); bar.className = 'c25-bar';
      for (const [icon, label, run] of [['🫂', 'Abrazo', () => hacer('abrazo')], ['💋', 'Beso', () => hacer('beso')], ['💃', 'Bailar', () => hacer('baile')], ['🛋️', 'Sofá', () => hacer('sofa')], ['💬', 'Decir', abrirDecir], ['📸', 'Foto', () => { if (!fotoEnCurso) hacer('foto'); }]] as [string, string, () => void][]) {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span aria-hidden="true">${icon}</span>${label}`; b.addEventListener('click', run); bar.appendChild(b);
      }
      actions.appendChild(bar);
    }
  };
  const abrirDecir = () => {
    if (root.querySelector('.c25-say')) return;
    const form = document.createElement('form'); form.className = 'c25-say';
    form.innerHTML = `<div class="c25-chips">${['Te amo', 'Quédate otro ratico', 'Feliz Navidad, mi amor'].map(t => `<button type="button">${t}</button>`).join('')}</div><div class="c25-input"><input maxlength="120" aria-label="Tu mensaje" placeholder="Dile algo…" autocomplete="off"><button type="submit">Decir</button></div>`;
    const input = form.querySelector('input')!, decir = (t: string) => { form.remove(); if (!t.trim()) return; globo(yo, t.trim()); send({ t: 'decir', texto: t.trim() }); };
    form.addEventListener('submit', event => { event.preventDefault(); decir(input.value); });
    form.querySelectorAll<HTMLButtonElement>('.c25-chips button').forEach(b => b.addEventListener('click', () => decir(b.textContent!)));
    form.addEventListener('focusout', () => window.setTimeout(() => { if (!form.contains(document.activeElement)) form.remove(); }, 200));
    actions.insertBefore(form, actions.firstChild); input.focus();
  };

  /* ── La historia ── */
  const colocar = async () => {
    if (mode !== 'construir') return; mode = 'ocupado';
    const i = paso++; play('golpe'); navigator.vibrate?.(30);
    say(pasos[i]?.frase || ''); dots.children[i]?.classList.add('is-on'); etapa(`paso-${i + 1}`); buttons('');
    if (i === 5) void flyTo({ yaw: 0.32, pitch: 0.16, y: 2.1 }, 2.4);
    await outside!.build(i);
    await tweens.wait(i === 5 ? 1.6 : 0.5);
    if (paso < outside!.stepCount) { mode = 'construir'; outside!.showGuide(paso); actions.appendChild(button('Seguir', () => void colocar(), 'c25-second')); }
    else void sacarLlave();
  };
  const lockWorld = new Vector3();
  const sacarLlave = async () => {
    etapa('llave'); dots.hidden = true; say('Quedó preciosa. Falta entrar.'); yawSpeed = 0;
    const y0 = yaw; void tweens.run(2, k => { yaw = mix(y0, 0, easeInOut(k)); });
    const pmrem = new PMREMGenerator(renderer), env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
    llave = new Group(); const key = buildKey(env); key.name = 'llave'; llave.add(key); llave.scale.setScalar(0.0001); outside!.scene.add(llave);
    llaveGlow = glow(llave, '#ffcf7a', 1.9, 0, 0.5, -0.1, 0.55);
    lockWorld.copy(outside!.lock); llave.position.set(-0.42, BAJO, lockWorld.z + 0.75);
    await flyTo({ x: 0.05, y: 1.05, z: 1.8, width: 2.35, pitch: 0.06, yaw: 0, near: 4.2 }, 2.2);
    await tweens.run(0.8, k => llave!.scale.setScalar(0.72 * Math.max(0.0001, easeBack(k))));
    outside!.burst(-0.42, BAJO + 0.4, lockWorld.z + 0.8, 26, 1.4);
    say('Esta llave es tuya. Llévala hasta la cerradura.'); mode = 'llave';
  };
  const BAJO = 0.3, plane = new Plane(new Vector3(0, 0, 1), 0), hit = new Vector3();
  let agarrada = false;
  const moverLlave = (event: PointerEvent) => {
    aim(event); plane.constant = -(lockWorld.z + 0.75); if (!raycaster.ray.intersectPlane(plane, hit) || !llave) return;
    llave.position.x = clamp(hit.x, -1.4, 1.4); llave.position.y = clamp(hit.y - 0.36, 0, 2.6);
    if (Math.hypot(llave.position.x - lockWorld.x, llave.position.y - lockWorld.y) < 0.3) void abrirConLlave();
  };
  const abrirConLlave = async () => {
    if (mode !== 'llave' || !llave) return; mode = 'ocupado'; agarrada = false; say('');
    const from = llave.position.clone(), key = llave.getObjectByName('llave')!; if (llaveGlow) llaveGlow.visible = false;
    await tweens.run(0.55, k => { const e = easeInOut(k); llave!.position.lerpVectors(from, new Vector3(lockWorld.x, lockWorld.y, lockWorld.z + 0.16), e); key.rotation.x = e * Math.PI / 2; key.rotation.y = 0; llave!.scale.setScalar(mix(0.72, 0.42, e)); });
    play('llave'); await tweens.run(0.3, k => { llave!.position.z = lockWorld.z + 0.16 * (1 - k) - 0.03 * k; });
    await tweens.run(0.6, k => { llave!.rotation.z = -easeInOut(k) * Math.PI / 2; }, 0.15);
    outside!.burst(lockWorld.x, lockWorld.y, lockWorld.z + 0.3, 40, 1.8); llave.visible = false;
    void outside!.openDoor(); await tweens.wait(0.7);
    void flyTo({ width: 0.7, near: 1.1, y: 1.25, x: 0 }, 1.9); await tweens.wait(1.1);
    await dim(true); pasarAdentro(DOOR.x, DOOR.z, 0); etapa('adentro'); await tweens.wait(0.2); void dim(false);
    gente!.ana.goTo(-0.95, 0.75); say('Bienvenida a casa.'); await tweens.wait(3.2);
    mode = 'sala'; firma = ''; refresh();
  };
  const pasarAdentro = (x: number, z: number, angle: number) => {
    place = 'adentro'; yaw = 0; yawSpeed = 0; yoDentro = true; renderer.shadowMap.autoUpdate = true;
    gente![yo].place(x, z, angle); gente![yo].root.visible = true; cameraNow.x = clamp(x, -1.8, 1.8); cameraNow.d = Math.max(4.4, fit(2.6));
    send({ t: 'dentro' }); send({ t: 'ir', x, z });
  };
  const abrirCajita = async () => {
    if (!inside || inside.giftOpened || mode !== 'sala') return; mode = 'ocupado'; say(''); buttons(''); etapa('carta');
    const p = gente!.ana.pos; if (Math.hypot(p.x - RUG.x, p.z - RUG.z) > 1.2) gente!.ana.goTo(-0.8, 0.75);
    await inside.openGift(); await tweens.wait(0.5);
    showLetter(() => { void inside!.removeGift(); if (!o.preview) recordar.set(); o.complete(); etapa('lista'); mode = 'sala'; firma = ''; refresh(); });
  };
  /** Ana abre y Ricardo aparece en la puerta. */
  const abrirle = async () => {
    if (mode !== 'sala' || !inside || !gente || otroDentro) return; mode = 'ocupado'; entrando = true; timbrando = false; say(''); buttons('');
    gente.ana.goTo(-1.25, -1.0); await tweens.wait(1.3); gente.ana.look(-2.3);
    const { ricardo } = gente; ricardo.place(DOOR.x, DOOR.z - 0.55, 0); ricardo.root.visible = true; ricardo.setPose('saludo');
    play('llave'); void inside.openDoor(true); send({ t: 'abre' }); inside.heartsAt(DOOR.x, 1.5, DOOR.z, 14);
    await tweens.wait(1.6); ricardo.goTo(-1.75, -0.85); await tweens.wait(1.4); void inside.openDoor(false);
    otroDentro = true; entrando = false; mode = 'sala'; firma = ''; refresh(); say(`${nombres.ricardo} llegó a casa.`);
    empezarActo('abrazo', -1.4, -0.7);
  };
  /** Ricardo entra cuando Ana le abre. */
  const entrar = async () => {
    if (mode !== 'puerta' || !gente || !inside) return; mode = 'ocupado'; say(`${nombres.ana} te abrió.`); buttons(''); play('llave');
    void outside!.openDoor(); await tweens.wait(0.5); void flyTo({ width: 0.7, near: 1.1, x: 0, y: 1.25 }, 1.3); await tweens.wait(0.7); await dim(true);
    entrando = true; gente.ana.place(-1.25, -1.0, -2.3); gente.ana.root.visible = true; pasarAdentro(DOOR.x, DOOR.z - 0.4, 0); void inside.openDoor(true); otroDentro = true;
    void dim(false); gente.ricardo.goTo(-1.75, -0.85); await tweens.wait(1.2); void inside.openDoor(false);
    entrando = false; mode = 'sala'; firma = ''; refresh(); say('Llegaste a casa.'); empezarActo('abrazo', -1.4, -0.7); o.complete();
  };

  /* ── Dedos ── */
  const aim = (event: PointerEvent) => { const r = canvas.getBoundingClientRect(); pointer.set((event.clientX - r.left) / r.width * 2 - 1, -(event.clientY - r.top) / r.height * 2 + 1); raycaster.setFromCamera(pointer, camera); };
  canvas.addEventListener('pointerdown', event => { canvas.setPointerCapture(event.pointerId); dragging = true; moved = 0; lastX = event.clientX; yawSpeed = 0; if (mode === 'llave') { agarrada = true; moverLlave(event); } });
  canvas.addEventListener('pointermove', event => {
    if (!dragging) return; const dx = event.clientX - lastX; lastX = event.clientX; moved += Math.abs(dx) + Math.abs(event.movementY || 0) * 0.5;
    if (agarrada) { moverLlave(event); return; }
    if (mode === 'llave' || (place === 'afuera' && mode === 'ocupado' && paso >= 6)) return;
    if (moved > 6) { yaw -= dx * 0.006; yawSpeed = -dx * 0.12; }
  });
  const release = (event: PointerEvent) => {
    if (!dragging) return; dragging = false; agarrada = false; if (event.type === 'pointercancel' || moved > 9) return;
    if (mode === 'construir') { void colocar(); return; }
    if (mode !== 'sala' || !inside || !gente) return;
    aim(event);
    if (!inside.giftOpened && inside.gift.visible && raycaster.intersectObject(inside.gift, true).some(h => (h.object as { isSprite?: boolean }).isSprite !== true)) { void abrirCajita(); return; }
    if (juntos() && raycaster.intersectObject(gente[otro].root, true).length) { hacer('corazon'); return; }
    if (canciones.length && raycaster.intersectObject(inside.player, true).some(h => (h.object as { isSprite?: boolean }).isSprite !== true)) { ponerCancion(songIndex + 1 >= canciones.length ? -1 : songIndex + 1, true); return; }
    const p = raycaster.intersectObject(inside.floor)[0]?.point; if (!p || fotoEnCurso) return;
    const spot = walkable(p.x, p.z); soltar(); gente[yo].goTo(spot.x, spot.z); send({ t: 'ir', x: spot.x, z: spot.z });
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

  /* ── Reloj ── */
  let raf = 0, last = 0, clock = 0, slow = 0, frames = 0;
  const tick = (dt: number) => {
    clock += dt; tweens.update(dt);
    if (place === 'afuera') { outside!.update(dt); if (llave?.visible && mode === 'llave' && !agarrada) { llave.position.y += (BAJO + Math.sin(clock * 2.2) * 0.05 - llave.position.y) * Math.min(1, dt * 4); llave.position.x += (-0.42 - llave.position.x) * Math.min(1, dt * 4); llave.getObjectByName('llave')!.rotation.y = Math.sin(clock * 1.4) * 0.5; } }
    else { updateActo(dt); gente!.ana.update(dt); gente!.ricardo.update(dt); inside!.update(dt); }
    placeCamera(dt); updateBubbles();
  };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000; last = now; tick(Math.min(0.1, Math.max(0, raw)));
    renderer.render(place === 'afuera' ? outside!.scene : inside!.scene, camera);
    // Si el celular va lento, se baja la resolución antes que la fluidez.
    if (raw < 0.5) { frames++; if (raw > 0.03) slow++; if (frames >= 60) { if (slow > 30 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); resize(); } frames = slow = 0; } }
  };
  const onVisibility = () => {
    if (document.hidden) { cancelAnimationFrame(raf); if (songIndex < 0) music.pause(); }
    else if (mode !== 'cargando') { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); if (songIndex < 0 && soundOn) void music.play().catch(() => undefined); if (socket?.readyState === WebSocket.CLOSED && !replaced) { clearTimeout(retryTimer); connect(); } }
  };
  document.addEventListener('visibilitychange', onVisibility);

  const leave = () => {
    if (!alive) return; alive = false;
    cancelAnimationFrame(raf); clearInterval(ping); clearTimeout(retryTimer); observer.disconnect(); tweens.clear();
    document.removeEventListener('visibilitychange', onVisibility); document.removeEventListener('keydown', onKey);
    socket?.close(); sounds.forEach(a => { a.pause(); a.removeAttribute('src'); a.load(); });
    if (outside) disposeScene(outside.scene); if (inside) disposeScene(inside.scene);
    renderer.dispose(); renderer.forceContextLoss(); root.remove(); document.documentElement.classList.remove('c25-open'); onClose();
  };
  const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') leave(); };
  document.addEventListener('keydown', onKey);
  $('[data-close]').addEventListener('click', leave);

  void (async () => {
    say('Preparando la nieve…'); fade.classList.add('is-on');
    await Promise.race([Promise.all(['400 20px "Playfair 25"', '700 20px "Playfair 25"', '700 20px "Dancing 25"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => undefined);
    await new Promise(r => setTimeout(r, 60)); if (!alive) return;
    const pareja: [string, string] = [nombres.ana, nombres.ricardo];
    outside = buildExterior(renderer, tweens, pareja); inside = buildInterior(tweens, pareja, list<string>('fotos'));
    gente = { ana: buildMuneco('ana'), ricardo: buildMuneco('ricardo') };
    for (const q of ['ana', 'ricardo'] as const) { gente[q].root.visible = false; inside.scene.add(gente[q].root); }
    if (otroDentro) { otroDentro = false; llegoAdentro(); }
    resize(); outside.refreshShadows(); outside.update(0); last = performance.now();
    connect();
    if (yo === 'ricardo') {
      outside.finish(); void inside.removeGift(); mode = 'puerta'; Object.assign(view, { width: 4.6, y: 1.9, pitch: 0.08 }); raf = requestAnimationFrame(frame); void dim(false); refresh(); return;
    }
    if (!desdeCero) {
      inside.gift.visible = false; void inside.removeGift(); pasarAdentro(-0.5, 0.9, 0); ultimaEtapa = 'lista'; mode = 'sala'; raf = requestAnimationFrame(frame); void dim(false); refresh(); o.complete(); return;
    }
    dots.innerHTML = pasos.map(() => '<i></i>').join(''); dots.hidden = false; etapa('paso-0');
    mode = 'ocupado'; view.pitch = 0.3; view.width = 8; raf = requestAnimationFrame(frame); void dim(false);
    say(`Este lote es de ustedes dos, ${nombres.ana}.`); await flyTo({ pitch: 0.13, width: 5.9 }, 2.6); await tweens.wait(0.6);
    say('Toca la lucecita para empezar la casa.'); outside.showGuide(0); mode = 'construir'; actions.appendChild(button('Poner los cimientos', () => void colocar(), 'c25-second'));
  })();

  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__c25 = { tick, info: () => renderer.info.render, render: () => renderer.render(place === 'afuera' ? outside!.scene : inside!.scene, camera), estado: () => ({ mode, place, otroDentro, yoDentro, acto, etapaAna }) };
  return leave;
}

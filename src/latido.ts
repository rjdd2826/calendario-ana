import './latido.css';

export type LatidoOptions = {
  data: Record<string, unknown>;
  preview: boolean;
  saved?: unknown;
  persist: (value: unknown, status?: HTMLElement) => Promise<void>;
  complete: () => void;
  cleanups: (() => void)[];
};

type Momento = { titulo: string; cuando?: string; texto: string; lpm: number; fuerza?: number; estilo?: string; duracion?: number };
type Opcion = { icono?: string; texto: string; respuesta?: string };
type Beat = { t: number; amp: number; bpm: number; m: number };

const W = 360, H = 540;
const HEAD_X = W * 0.8, BASE_Y = 250, SPEED = 140, SCALE = 88;
const BEAT_SOUND = '/audio/dia-20-latido.mp3';
const SONG = '/audio/dia-19-reencuentro.mp3';
const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const txt = (d: Record<string, unknown>, key: string, fallback: string) => typeof d[key] === 'string' && (d[key] as string).trim() ? d[key] as string : fallback;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const gauss = (x: number, mu: number, s: number) => Math.exp(-((x - mu) ** 2) / (2 * s * s));
/** Forma de un latido (onda P, complejo QRS y onda T), x en segundos desde el pico. */
const pqrst = (x: number) => 0.12 * gauss(x, -0.17, 0.025) - 0.15 * gauss(x, -0.03, 0.009) + gauss(x, 0, 0.014) - 0.3 * gauss(x, 0.034, 0.011) + 0.24 * gauss(x, 0.2, 0.04);

const DEFAULT_MOMENTOS: Momento[] = [
  { titulo: 'Esperándote', cuando: '19 dic · antes de verte', texto: 'Catorce días contando, y ese último ratico fue el más largo de todos.', lpm: 84, fuerza: 1 },
  { titulo: 'Cuando te vi', cuando: '19 dic', texto: 'Aquí te vi. Mira cómo se puso. Se me olvidó hasta respirar.', lpm: 165, fuerza: 1.55 },
];

export function mountLatido(host: HTMLElement, o: LatidoOptions) {
  const d = o.data;
  const nombre = txt(d, 'nombre', 'Ana');
  const firma = txt(d, 'firma', 'Ricardo');
  const momentosRaw = (Array.isArray(d.momentos) ? d.momentos : []).filter((m): m is Momento => Boolean(m && typeof m === 'object' && typeof (m as Momento).titulo === 'string' && typeof (m as Momento).texto === 'string'));
  const momentos = (momentosRaw.length ? momentosRaw : DEFAULT_MOMENTOS).map(m => ({ ...m, lpm: Math.max(40, Math.min(200, Number(m.lpm) || 80)), fuerza: Number(m.fuerza) || 1, duracion: Number(m.duracion) || 6 }));
  const informe = (Array.isArray(d.informe) ? d.informe : []).filter((r): r is [string, string] => Array.isArray(r) && typeof r[0] === 'string' && typeof r[1] === 'string');
  const opciones = (Array.isArray(d.opciones) ? d.opciones : []).filter((x): x is Opcion => Boolean(x && typeof x === 'object' && typeof (x as Opcion).texto === 'string'));
  const carta = (Array.isArray(d.carta) ? d.carta : []).filter((x): x is string => typeof x === 'string');
  const saved = (o.saved && typeof o.saved === 'object' ? o.saved : {}) as { latido?: unknown };
  let chosen = Number.isInteger(saved.latido) && (saved.latido as number) >= 0 && (saved.latido as number) < opciones.length ? saved.latido as number : -1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Línea de tiempo de latidos.
  let seed = 19;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const beats: Beat[] = [];
  const starts: number[] = [];
  let clockT = 0, prevBpm = momentos[0].lpm;
  momentos.forEach((m, i) => {
    starts.push(clockT);
    const end = clockT + m.duracion;
    let t = clockT + (i === 0 ? 1.4 : 0.05);
    const ramp = m.estilo === 'calma' ? m.duracion * 0.75 : 1.1;
    while (t < end) {
      const k = Math.min(1, (t - clockT) / ramp);
      const bpm = lerp(prevBpm, m.lpm, easeOut(k));
      const jitter = m.estilo === 'risa' ? (rand() - 0.5) * 0.35 : 0;
      const amp = m.fuerza * (m.estilo === 'risa' ? 0.75 + rand() * 0.55 : 1);
      beats.push({ t, amp, bpm, m: i });
      t += (60 / bpm) * (1 + jitter);
    }
    prevBpm = m.lpm;
    clockT = end;
  });
  const total = clockT;
  const firstBeatAfter = (t: number) => { let lo = 0, hi = beats.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (beats[mid].t < t) lo = mid + 1; else hi = mid; } return lo; };
  const ecg = (t: number) => {
    if (t < 0) return 0;
    let v = 0;
    for (let i = firstBeatAfter(t - 0.35); i < beats.length && beats[i].t < t + 0.35; i++) v += pqrst(t - beats[i].t) * beats[i].amp;
    return v + Math.sin(t * 7.3) * 0.012 + Math.sin(t * 2.1) * 0.015;
  };

  host.innerHTML = `<section class="xp-wrap la" data-phase="intro">
    <div class="la-stage">
      <canvas class="la-canvas" aria-hidden="true"></canvas>
      <header class="la-hud">
        <div class="la-bpm"><span class="la-heart" aria-hidden="true">♥</span><b data-bpm>--</b><i>lpm</i></div>
        <div class="la-moment"><small data-when>${esc(momentos[0].cuando || '')}</small><strong data-title>${esc(momentos[0].titulo)}</strong></div>
      </header>
      <p class="la-caption" aria-live="polite"></p>
      <div class="la-dots" aria-hidden="true">${momentos.map(() => '<i></i>').join('')}</div>
      <button type="button" class="la-skip">Adelantar ›</button>
      <div class="la-diag" aria-hidden="true"><small>Diagnóstico</small><strong>${esc(txt(d, 'diagnosticoCorto', 'Enamorado'))}</strong></div>
      <div class="la-intro">
        <small>${esc(txt(d, 'kicker', '20 de diciembre · la mañana después'))}</small>
        <h2>Lo que hizo mi corazón<br><em>ayer</em></h2>
        <p>${esc(txt(d, 'intro', `Ayer me conecté a un monitor imaginario para que vieras, latido por latido, lo que me hiciste sentir, ${nombre}.`))}</p>
        <button type="button" class="la-sensor"><span class="la-sensor-ring" aria-hidden="true"></span><span class="la-sensor-heart" aria-hidden="true">♥</span><span class="la-sensor-label">Pon tu dedo aquí<br><small>y escúchalo</small></span></button>
        <p class="la-tip">Sube el volumen 🔊</p>
      </div>
    </div>
    <div class="la-after" hidden>
      <article class="la-report">
        <header><span class="la-cross" aria-hidden="true">✚</span><div><small>${esc(txt(d, 'clinica', 'Clínica del Corazón · Bogotá'))}</small><h3>Informe de electrocardiograma</h3></div></header>
        <dl>${informe.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <div class="la-diagnosis"><small>Diagnóstico</small><p>${esc(txt(d, 'diagnostico', 'Felicidad aguda. No tiene cura y no quiero que la tenga.'))}</p></div>
        <div class="la-sign-row"><span>${esc(txt(d, 'medica', `Médica de cabecera: ${nombre}`))}</span>
          <button type="button" class="la-stamp-btn">Toca para sellar ♡</button>
          <span class="la-stamp" aria-hidden="true"><b>Confirmado</b><i>♥</i><small>${esc(txt(d, 'sello', '20 · XII · 2026'))}</small></span>
        </div>
      </article>
      <div class="la-yours" hidden>
        <button type="button" class="la-song" aria-pressed="true" hidden>♫ <span>Nuestra canción de ayer</span></button>
        <h4>${esc(txt(d, 'pregunta', '¿Y el tuyo, cómo latía ayer?'))}</h4>
        <div class="la-options">${opciones.map((op, i) => `<button type="button" class="la-option ${i === chosen ? 'is-chosen' : ''}" data-i="${i}"><span>${esc(op.icono || '♡')}</span>${esc(op.texto)}</button>`).join('')}</div>
        <p class="la-reply" aria-live="polite">${chosen >= 0 ? esc(opciones[chosen].respuesta || '') : ''}</p>
        <p class="xp-status" role="status"></p>
      </div>
      <article class="la-letter" hidden>${carta.map((p, i) => `<p class="${i ? '' : 'la-hello'}">${esc(p)}</p>`).join('')}<p class="la-signature">${esc(firma)}</p></article>
      <button type="button" class="xp-link la-replay">↺ Volver a escuchar mi corazón</button>
    </div>
  </section>`;

  const root = host.querySelector<HTMLElement>('.la')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.la-canvas')!;
  const g = canvas.getContext('2d')!;
  const bpmEl = root.querySelector<HTMLElement>('[data-bpm]')!;
  const heartEl = root.querySelector<HTMLElement>('.la-heart')!;
  const whenEl = root.querySelector<HTMLElement>('[data-when]')!;
  const titleEl = root.querySelector<HTMLElement>('[data-title]')!;
  const caption = root.querySelector<HTMLElement>('.la-caption')!;
  const dots = Array.from(root.querySelectorAll<HTMLElement>('.la-dots i'));
  const after = root.querySelector<HTMLElement>('.la-after')!;
  const stampBtn = root.querySelector<HTMLButtonElement>('.la-stamp-btn')!;
  const report = root.querySelector<HTMLElement>('.la-report')!;
  const yours = root.querySelector<HTMLElement>('.la-yours')!;
  const reply = root.querySelector<HTMLElement>('.la-reply')!;
  const status = root.querySelector<HTMLElement>('.xp-status')!;
  const letter = root.querySelector<HTMLElement>('.la-letter')!;
  const songBtn = root.querySelector<HTMLButtonElement>('.la-song')!;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr; g.scale(dpr, dpr);

  // Cuadrícula del monitor, dibujada una vez.
  const grid = document.createElement('canvas');
  grid.width = W * dpr; grid.height = H * dpr;
  const gg = grid.getContext('2d')!;
  gg.scale(dpr, dpr);
  const bg = gg.createRadialGradient(W / 2, BASE_Y, 20, W / 2, BASE_Y, H * 0.75);
  bg.addColorStop(0, '#2a0f22'); bg.addColorStop(1, '#0a0510');
  gg.fillStyle = bg; gg.fillRect(0, 0, W, H);
  for (let x = 0; x <= W; x += 18) { gg.strokeStyle = x % 90 === 0 ? 'rgba(255,120,160,.12)' : 'rgba(255,120,160,.05)'; gg.lineWidth = 1; gg.beginPath(); gg.moveTo(x + 0.5, 0); gg.lineTo(x + 0.5, H); gg.stroke(); }
  for (let y = BASE_Y % 18; y <= H; y += 18) { gg.strokeStyle = (y - BASE_Y) % 90 === 0 ? 'rgba(255,120,160,.12)' : 'rgba(255,120,160,.05)'; gg.beginPath(); gg.moveTo(0, y + 0.5); gg.lineTo(W, y + 0.5); gg.stroke(); }

  // Sonido: un pequeño grupo de reproductores para el latido y la canción de ayer.
  const pool = Array.from({ length: 3 }, () => { const a = new Audio(BEAT_SOUND); a.preload = 'auto'; return a; });
  let poolIndex = 0;
  const song = new Audio(SONG); song.loop = true; song.preload = 'none';
  let songOn = true;
  const unlock = () => pool.forEach(a => { a.muted = true; void a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); });
  const thump = (strong: boolean) => {
    const a = pool[poolIndex++ % pool.length];
    try { a.currentTime = 0; } catch { /* ignore */ }
    void a.play().catch(() => undefined);
    if (strong) navigator.vibrate?.(25);
  };

  type Phase = 'intro' | 'play' | 'heart' | 'done';
  let phase: Phase = 'intro';
  const setPhase = (p: Phase) => { phase = p; root.dataset.phase = p; };
  let sim = 0, last = performance.now(), raf = 0, nextBeat = 0, currentMoment = -1, heartP = 0, flash = 0, heartClock = 0;
  let afterTimer = 0;

  const showMoment = (i: number) => {
    currentMoment = i;
    const m = momentos[i];
    caption.classList.remove('is-in');
    whenEl.textContent = m.cuando || '';
    titleEl.textContent = m.titulo;
    dots.forEach((dot, k) => { dot.classList.toggle('is-on', k <= i); dot.classList.toggle('is-now', k === i); });
    window.setTimeout(() => { caption.textContent = m.texto; caption.classList.add('is-in'); }, reduced ? 0 : 260);
  };

  const heartPoints = (() => {
    const pts: [number, number][] = [];
    for (let k = 0; k <= 220; k++) {
      const a = Math.PI + (k / 220) * Math.PI * 2;
      const x = 16 * Math.sin(a) ** 3;
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      pts.push([W / 2 + x * 6.4, BASE_Y - 20 - y * 6.4]);
    }
    return pts;
  })();

  // Flores que brotan alrededor del corazón (las primeras flores que te regalé).
  const flowers = heartPoints.filter((_, k) => k % 20 === 10).map(([x, y], k) => {
    const dx = x - W / 2, dy = y - (BASE_Y - 30), len = Math.hypot(dx, dy) || 1;
    return { x: x + (dx / len) * 16, y: y + (dy / len) * 16, size: 0.9 + (k % 3) * 0.2, rot: k * 0.7, color: ['#ff8fae', '#ffffff', '#ff6f91', '#ffc2d1'][k % 4] };
  });

  const draw = (dt: number) => {
    g.drawImage(grid, 0, 0, W, H);
    if (flash > 0) { g.fillStyle = `rgba(255,70,120,${flash * 0.12})`; g.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 2.4); }
    const traceAlpha = phase === 'heart' || phase === 'done' ? Math.max(0.18, 1 - heartP * 0.9) : 1;
    const pts: number[] = [];
    for (let x = 0; x <= HEAD_X; x += 1) pts.push(BASE_Y - ecg(sim - (HEAD_X - x) / SPEED) * SCALE);
    const grad = g.createLinearGradient(0, 0, HEAD_X, 0);
    grad.addColorStop(0, 'rgba(255,92,138,0)'); grad.addColorStop(0.35, `rgba(255,92,138,${0.55 * traceAlpha})`); grad.addColorStop(1, `rgba(255,170,190,${traceAlpha})`);
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [w, a] of [[7, 0.18], [2.4, 1]] as const) {
      g.globalAlpha = a; g.strokeStyle = grad; g.lineWidth = w;
      g.beginPath(); pts.forEach((y, x) => x ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    }
    g.globalAlpha = traceAlpha;
    const hy = pts[pts.length - 1];
    const dot = g.createRadialGradient(HEAD_X, hy, 0, HEAD_X, hy, 16);
    dot.addColorStop(0, '#fff'); dot.addColorStop(0.25, '#ffb3c7'); dot.addColorStop(1, 'rgba(255,92,138,0)');
    g.fillStyle = dot; g.beginPath(); g.arc(HEAD_X, hy, 16, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;

    if (heartP > 0) {
      const n = Math.max(2, Math.floor(heartPoints.length * Math.min(1, heartP)));
      const pulse = phase === 'done' ? 1 + Math.max(0, Math.sin(heartClock * Math.PI * 2 * 72 / 60)) ** 8 * 0.06 : 1;
      g.save(); g.translate(W / 2, BASE_Y - 20); g.scale(pulse, pulse); g.translate(-W / 2, -(BASE_Y - 20));
      if (heartP >= 1) {
        const fill = g.createRadialGradient(W / 2, BASE_Y - 40, 10, W / 2, BASE_Y - 20, 120);
        fill.addColorStop(0, `rgba(255,120,160,${0.38 * Math.min(1, heartP - 1 + 0.3)})`); fill.addColorStop(1, 'rgba(255,60,110,0.05)');
        g.fillStyle = fill; g.beginPath(); heartPoints.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
      }
      for (const [w, a] of [[10, 0.2], [3, 1]] as const) {
        g.globalAlpha = a; g.strokeStyle = '#ff8fae'; g.lineWidth = w;
        g.beginPath(); for (let k = 0; k < n; k++) { const [x, y] = heartPoints[k]; if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
      }
      g.restore(); g.globalAlpha = 1;
    }
    if (phase === 'done') flowers.forEach((f, k) => {
      const grow = easeOut(Math.min(1, Math.max(0, (heartClock - k * 0.16) / 0.9)));
      if (grow <= 0) return;
      g.save(); g.translate(f.x, f.y); g.rotate(f.rot + heartClock * 0.05); g.scale(grow * f.size, grow * f.size);
      g.fillStyle = f.color;
      for (let p = 0; p < 5; p++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.ellipse(0, -7, 4.6, 7.4, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(0, 0, 3.6, 0, Math.PI * 2); g.fill();
      g.restore();
    });
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (phase === 'play') {
      sim += dt;
      while (nextBeat < beats.length && beats[nextBeat].t <= sim) {
        const b = beats[nextBeat++];
        bpmEl.textContent = String(Math.round(b.bpm));
        heartEl.animate?.([{ transform: `scale(${1.2 + b.amp * 0.2})` }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
        if (b.amp > 1.3) flash = Math.min(1, b.amp - 0.6);
        thump(b.amp > 1.3);
      }
      let m = currentMoment;
      while (m + 1 < momentos.length && sim >= starts[m + 1]) m++;
      if (m !== currentMoment) showMoment(m);
      if (sim >= total + 0.6) toHeart();
    } else if (phase === 'heart') {
      heartP = Math.min(1.7, heartP + dt / (reduced ? 0.3 : 2.4));
    } else if (phase === 'done') {
      const before = Math.floor(heartClock * 72 / 60);
      heartClock += dt;
      if (Math.floor(heartClock * 72 / 60) !== before && heartClock < 6) thump(false);
    }
    draw(dt);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  const toHeart = () => {
    setPhase('heart');
    caption.classList.remove('is-in');
    bpmEl.textContent = '72';
    titleEl.textContent = momentos[momentos.length - 1].titulo;
    window.setTimeout(() => {
      setPhase('done'); heartClock = 0;
      afterTimer = window.setTimeout(() => {
        after.hidden = false;
        requestAnimationFrame(() => after.classList.add('is-in'));
        report.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      }, reduced ? 0 : 2200);
    }, reduced ? 300 : 2600);
  };

  const onVisibility = () => {
    if (document.hidden) { cancelAnimationFrame(raf); song.pause(); }
    else { last = performance.now(); raf = requestAnimationFrame(frame); if (!yours.hidden && songOn) void song.play().catch(() => undefined); }
  };
  document.addEventListener('visibilitychange', onVisibility);
  o.cleanups.push(() => {
    cancelAnimationFrame(raf); clearTimeout(afterTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    [...pool, song].forEach(a => { a.pause(); a.removeAttribute('src'); a.load(); });
  });

  const start = () => {
    sim = 0; nextBeat = 0; currentMoment = -1; heartP = 0; flash = 0;
    bpmEl.textContent = '--';
    caption.textContent = ''; caption.classList.remove('is-in');
    setPhase('play');
  };

  root.querySelector<HTMLButtonElement>('.la-sensor')!.addEventListener('click', () => { unlock(); start(); });
  root.querySelector<HTMLButtonElement>('.la-skip')!.addEventListener('click', () => {
    if (phase !== 'play') return;
    let now = 0;
    while (now + 1 < momentos.length && sim >= starts[now + 1] - 0.06) now++;
    const next = now + 1;
    const target = next < momentos.length ? starts[next] : total + 0.6;
    while (nextBeat < beats.length && beats[nextBeat].t < target - 0.05) nextBeat++;
    sim = Math.max(sim, target - 0.05);
  });

  stampBtn.addEventListener('click', () => {
    report.classList.add('is-stamped');
    navigator.vibrate?.([30, 40, 60]);
    if (songOn) { song.preload = 'auto'; void song.play().catch(() => undefined); }
    songBtn.hidden = false;
    window.setTimeout(() => {
      yours.hidden = false;
      letter.hidden = false;
      requestAnimationFrame(() => { yours.classList.add('is-in'); letter.classList.add('is-in'); });
      o.complete();
    }, reduced ? 0 : 900);
  });

  songBtn.addEventListener('click', () => {
    songOn = !songOn;
    if (songOn) void song.play().catch(() => undefined); else song.pause();
    songBtn.setAttribute('aria-pressed', String(songOn));
    songBtn.classList.toggle('is-muted', !songOn);
  });

  root.querySelectorAll<HTMLButtonElement>('.la-option').forEach(button => button.addEventListener('click', () => {
    chosen = Number(button.dataset.i);
    root.querySelectorAll('.la-option').forEach(b => b.classList.toggle('is-chosen', b === button));
    reply.textContent = opciones[chosen].respuesta || '';
    void o.persist({ latido: chosen, texto: opciones[chosen].texto }, status);
  }));

  root.querySelector<HTMLButtonElement>('.la-replay')!.addEventListener('click', () => {
    clearTimeout(afterTimer);
    root.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    start();
  });
}

import './reencuentro.css';

export type ReencuentroOptions = {
  data: Record<string, unknown>;
  preview: boolean;
  saved?: unknown;
  persist: (value: unknown, status?: HTMLElement) => Promise<void>;
  complete: () => void;
  cleanups: (() => void)[];
};

type Carta = { cuando: string; texto: string; icono?: string };
type Petal = { x: number; y: number; vx: number; vy: number; r: number; spin: number; a: number; color: string; life: number };

const W = 360, H = 520;
const MUSIC = '/audio/dia-19-reencuentro.mp3';
const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const txt = (d: Record<string, unknown>, key: string, fallback: string) => typeof d[key] === 'string' && (d[key] as string).trim() ? d[key] as string : fallback;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (c1: number[], c2: number[], t: number) => `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',')})`;
const ease = (t: number) => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

export function mountReencuentro(host: HTMLElement, o: ReencuentroOptions) {
  const d = o.data;
  const nombre = txt(d, 'nombre', 'Ana');
  const firma = txt(d, 'firma', 'Ricardo');
  const desde = txt(d, 'desde', '2026-12-05');
  const hasta = txt(d, 'fecha', '2026-12-19');
  const cartas = (Array.isArray(d.cartas) ? d.cartas : []).filter((c): c is Carta => Boolean(c && typeof c === 'object' && typeof (c as Carta).cuando === 'string' && typeof (c as Carta).texto === 'string'));
  const final = (Array.isArray(d.carta) ? d.carta : []).filter((x): x is string => typeof x === 'string');
  const savedOpen = Array.isArray((o.saved as { abiertas?: unknown })?.abiertas) ? (o.saved as { abiertas: number[] }).abiertas : [];
  const opened = new Set<number>(savedOpen.filter(n => Number.isInteger(n) && n >= 0 && n < cartas.length));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const days = Math.max(1, Math.round((Date.parse(`${hasta}T00:00:00-05:00`) - Date.parse(`${desde}T00:00:00-05:00`)) / 864e5));
  const totalMinutes = days * 24 * 60;

  host.innerHTML = `<section class="xp-wrap re" data-phase="intro">
    <div class="re-stage">
      <canvas class="re-canvas" aria-hidden="true"></canvas>
      <button type="button" class="re-sound" aria-pressed="false" aria-label="Silenciar música" hidden>♫</button>
      <div class="re-counter" aria-live="polite">
        <small>Nos separan</small>
        <div class="re-count-row"><span><b data-days>${days}</b><i>días</i></span><span><b data-hours>${days * 24}</b><i>horas</i></span><span><b data-mins>${totalMinutes.toLocaleString('es-CO')}</b><i>minutos</i></span></div>
      </div>
      <div class="re-intro">
        <small>19 de diciembre · el día que esperábamos</small>
        <h2>Hoy la distancia<br><em>se acaba</em></h2>
        <p>${esc(txt(d, 'intro', `Desde el 5 de diciembre llevo contando. Ayúdame a recorrer lo que nos falta, ${nombre}.`))}</p>
        <button type="button" class="re-start">♡ Empezar</button>
      </div>
      <div class="re-zero" aria-hidden="true"><strong>0</strong><span>Distancia entre nosotros</span></div>
      <div class="re-hold-wrap">
        <button type="button" class="re-hold" aria-label="Mantén presionado para acercarnos"><span class="re-hold-ring"></span><span class="re-hold-label">Mantén presionado<br>para acercarnos</span></button>
        <p class="re-hold-hint" aria-live="polite"></p>
      </div>
    </div>
    <div class="re-after" hidden>
      <p class="re-kicker">Para llevar contigo hoy</p>
      <h3>${esc(txt(d, 'cartasTitulo', 'Cartas para cada momento de hoy'))}</h3>
      <p class="re-sub">${esc(txt(d, 'cartasIntro', 'Ábrelas cuando llegue cada momento. No hagas trampa… bueno, si haces, no me pongo bravo ♡'))}</p>
      <div class="re-cartas">${cartas.map((c, i) => `<article class="re-carta ${opened.has(i) ? 'is-open is-instant' : ''}" data-i="${i}" style="--tilt:${(i % 2 ? 1 : -1) * (0.6 + (i % 3) * 0.5)}deg">
        <button type="button" class="re-env" aria-expanded="${opened.has(i)}">
          <span class="re-flap" aria-hidden="true"></span>
          <span class="re-seal" aria-hidden="true">${esc(c.icono || '♡')}</span>
          <span class="re-when"><small>Ábrela</small>${esc(c.cuando)}</span>
        </button>
        <div class="re-note"><p>${esc(c.texto)}</p><span>— ${esc(firma)}</span></div>
      </article>`).join('')}</div>
      <p class="re-progress" aria-live="polite"></p>
      <p class="xp-status" role="status"></p>
      <article class="re-letter" hidden>${final.map((p, i) => `<p class="${i ? '' : 're-hello'}">${esc(p)}</p>`).join('')}<p class="re-sign">${esc(firma)}</p></article>
      <button type="button" class="xp-link re-replay">↺ Volver a recorrer el camino</button>
    </div>
  </section>`;

  const root = host.querySelector<HTMLElement>('.re')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.re-canvas')!;
  const g = canvas.getContext('2d')!;
  const holdButton = root.querySelector<HTMLButtonElement>('.re-hold')!;
  const holdHint = root.querySelector<HTMLElement>('.re-hold-hint')!;
  const soundButton = root.querySelector<HTMLButtonElement>('.re-sound')!;
  const after = root.querySelector<HTMLElement>('.re-after')!;
  const progressLabel = root.querySelector<HTMLElement>('.re-progress')!;
  const letter = root.querySelector<HTMLElement>('.re-letter')!;
  const status = root.querySelector<HTMLElement>('.xp-status')!;
  const daysEl = root.querySelector<HTMLElement>('[data-days]')!;
  const hoursEl = root.querySelector<HTMLElement>('[data-hours]')!;
  const minsEl = root.querySelector<HTMLElement>('[data-mins]')!;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr; g.scale(dpr, dpr);

  const music = new Audio(MUSIC);
  music.loop = true; music.preload = 'auto';
  let soundOn = true;

  let phase: 'intro' | 'walk' | 'meet' | 'done' = 'intro';
  const setPhase = (p: typeof phase) => { phase = p; root.dataset.phase = p; };
  let progress = 0, holding = false, clock = 0, last = performance.now(), raf = 0, meetT = 0, walkPhase = 0;
  let petals: Petal[] = [];
  const stars = Array.from({ length: 90 }, (_, i) => ({ x: (i * 89.7) % W, y: (i * 41.3) % (H * 0.6), r: (i % 3) * 0.35 + 0.4, p: i }));
  const lights = Array.from({ length: 26 }, (_, i) => ({ x: (i * 37 + 11) % W, y: H - 150 + (i * 13) % 26, p: i }));

  const night = [8, 14, 36], dusk = [62, 36, 78], dawnTop = [246, 166, 192], dawnLow = [255, 214, 150];
  const drawPerson = (x: number, y: number, facing: number, color: string, isAna: boolean, step: number, hug: number) => {
    g.save(); g.translate(x, y); g.scale(1.3, 1.3);
    const swing = Math.sin(step) * 6 * (1 - hug);
    g.strokeStyle = '#1b1320'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-3, -18); g.lineTo(-3 - swing * 0.6, 0); g.moveTo(3, -18); g.lineTo(3 + swing * 0.6, 0); g.stroke();
    g.fillStyle = color;
    g.beginPath(); g.moveTo(-9, -44); g.quadraticCurveTo(-11, -20, -8, -16); g.lineTo(8, -16); g.quadraticCurveTo(11, -20, 9, -44); g.quadraticCurveTo(0, -50, -9, -44); g.fill();
    g.strokeStyle = color; g.lineWidth = 4;
    g.beginPath();
    if (hug > 0) { g.moveTo(facing * 6, -40); g.quadraticCurveTo(facing * (14 + hug * 6), -36, facing * (20 * hug + 4), -30); }
    else { g.moveTo(facing * 6, -40); g.lineTo(facing * 8 + swing * 0.5, -24); }
    g.moveTo(-facing * 6, -40); g.lineTo(-facing * 8 - swing * 0.5, -24 + hug * 4); g.stroke();
    g.fillStyle = '#f3c9a8'; g.beginPath(); g.arc(0, -55, 9, 0, Math.PI * 2); g.fill();
    if (isAna) {
      g.fillStyle = '#1d1216';
      g.beginPath(); g.arc(0, -57, 10, Math.PI * 0.95, Math.PI * 2.05); g.fill();
      g.beginPath(); g.moveTo(-facing * 9, -58); g.quadraticCurveTo(-facing * 15, -40, -facing * 9, -30); g.lineTo(-facing * 4, -46); g.fill();
    } else {
      g.fillStyle = '#f7f3ea'; g.beginPath(); g.arc(0, -59, 9.5, Math.PI, 0); g.fill();
      g.fillRect(facing > 0 ? 0 : -15, -60, 15, 3);
      g.fillStyle = '#3b5d9a'; g.fillRect(-3, -66, 6, 4);
    }
    g.restore();
  };

  const petalBurst = (x: number, y: number, n = 70) => {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 160;
      petals.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, r: 3 + Math.random() * 4, spin: Math.random() * 6, a: Math.random() * 6, color: ['#ff9eb5', '#f6a6c0', '#ffd27a', '#fff3c4', '#e0668f'][k % 5], life: 1 });
    }
  };

  const draw = (dt: number) => {
    clock += dt;
    const t = ease(progress);
    const sky = g.createLinearGradient(0, 0, 0, H);
    const topC = t < 0.5 ? mix(night, dusk, t * 2) : mix(dusk, dawnTop, (t - 0.5) * 2);
    const lowC = t < 0.5 ? mix([20, 40, 58], [190, 110, 130], t * 2) : mix([190, 110, 130], dawnLow, (t - 0.5) * 2);
    sky.addColorStop(0, topC); sky.addColorStop(0.75, lowC); sky.addColorStop(1, lowC);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    stars.forEach(s => { g.globalAlpha = Math.max(0, (1 - t * 1.6)) * (0.4 + 0.35 * Math.sin(clock * 1.5 + s.p)); g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill(); });
    g.globalAlpha = 1;
    const sunY = lerp(H - 120, H - 250, t);
    const sun = g.createRadialGradient(W / 2, sunY, 4, W / 2, sunY, 150 + meetT * 120);
    sun.addColorStop(0, `rgba(255,243,196,${0.15 + t * 0.85})`); sun.addColorStop(0.25, `rgba(255,210,122,${0.1 + t * 0.5})`); sun.addColorStop(1, 'rgba(255,210,122,0)');
    g.fillStyle = sun; g.beginPath(); g.arc(W / 2, sunY, 150 + meetT * 120, 0, Math.PI * 2); g.fill();
    g.fillStyle = `rgba(255,248,220,${t})`; g.beginPath(); g.arc(W / 2, sunY, 22, 0, Math.PI * 2); g.fill();

    g.fillStyle = mix([22, 36, 48], [168, 104, 120], t);
    g.beginPath(); g.moveTo(0, H - 150); g.quadraticCurveTo(W * 0.25, H - 200, W * 0.5, H - 160); g.quadraticCurveTo(W * 0.78, H - 125, W, H - 175); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    lights.forEach(l => { g.globalAlpha = (1 - t) * (0.6 + 0.3 * Math.sin(clock * 2 + l.p)); g.fillStyle = '#ffd27a'; g.fillRect(l.x, l.y, 2, 2); });
    g.globalAlpha = 1;
    g.fillStyle = mix([16, 32, 28], [96, 70, 80], t);
    g.beginPath(); g.moveTo(0, H - 96); g.quadraticCurveTo(W / 2, H - 132, W, H - 96); g.lineTo(W, H); g.lineTo(0, H); g.fill();

    // camino
    const groundY = (x: number) => H - 96 - Math.sin((x / W) * Math.PI) * 36 + 8;
    g.setLineDash([3, 7]); g.strokeStyle = 'rgba(255,230,180,.55)'; g.lineWidth = 2;
    g.beginPath(); for (let x = 20; x <= W - 20; x += 6) { const y = groundY(x) + 2; if (x === 20) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); g.setLineDash([]);

    const meet = W / 2;
    const anaX = lerp(34, meet - 9, t), ricX = lerp(W - 34, meet + 9, t);
    if (phase === 'walk' && holding) walkPhase += dt * 9;
    // corazones en el camino
    for (let x = 44; x < anaX; x += 22) { g.fillStyle = 'rgba(255,158,181,.55)'; g.font = '9px serif'; g.fillText('♥', x, groundY(x) + 6); }
    for (let x = W - 44; x > ricX; x -= 22) { g.fillStyle = 'rgba(255,214,140,.55)'; g.font = '9px serif'; g.fillText('♥', x, groundY(x) + 6); }
    const hug = Math.min(1, meetT * 1.4);
    drawPerson(anaX, groundY(anaX), 1, '#e0668f', true, walkPhase, hug);
    drawPerson(ricX, groundY(ricX), -1, '#2f6b55', false, walkPhase + Math.PI, hug);
    g.font = 'italic 11px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = `rgba(255,243,220,${0.85 - hug * 0.85})`;
    g.fillText(nombre, anaX, groundY(anaX) + 18); g.fillText(firma, ricX, groundY(ricX) + 18);

    if (meetT > 0) {
      const hy = groundY(meet) - 110 - Math.sin(clock * 3) * 3;
      g.save(); g.globalAlpha = Math.min(1, meetT); g.fillStyle = '#ff6f91'; g.shadowColor = '#ff9eb5'; g.shadowBlur = 20;
      g.translate(meet, hy); const sc = 1 + Math.sin(clock * 6) * 0.08; g.scale(sc, sc);
      g.beginPath(); g.moveTo(0, 6); g.bezierCurveTo(-14, -6, -8, -18, 0, -10); g.bezierCurveTo(8, -18, 14, -6, 0, 6); g.fill(); g.restore();
    }

    g.globalCompositeOperation = 'source-over';
    petals.forEach(p => {
      p.vy += 40 * dt; p.vx *= 1 - dt * 0.8; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt; p.life -= dt * 0.28;
      g.save(); g.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.color;
      g.beginPath(); g.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2); g.fill(); g.restore();
    });
    petals = petals.filter(p => p.life > 0 && p.y < H + 20);
    if (phase === 'done' && Math.random() < dt * 6) petals.push({ x: Math.random() * W, y: -10, vx: (Math.random() - 0.5) * 20, vy: 30 + Math.random() * 30, r: 3 + Math.random() * 3, spin: Math.random() * 4, a: 0, color: ['#ff9eb5', '#ffd27a', '#fff3c4'][Math.floor(Math.random() * 3)], life: 1.6 });
  };

  const updateCounter = () => {
    const left = Math.round(totalMinutes * (1 - progress));
    daysEl.textContent = String(Math.floor(left / 1440));
    hoursEl.textContent = String(Math.floor(left / 60));
    minsEl.textContent = left.toLocaleString('es-CO');
  };

  const hints = ['Así, sin soltar…', 'Ya se ve más cerquita.', 'Ya casi amanece.', 'Un pasito más, mi amor…'];
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (phase === 'walk' && holding) {
      progress = Math.min(1, progress + dt / (reduced ? 2 : 9));
      updateCounter();
      holdButton.style.setProperty('--p', String(progress));
      holdHint.textContent = hints[Math.min(hints.length - 1, Math.floor(progress * hints.length))];
      if (progress >= 1) meetNow();
    }
    if (phase === 'meet' || phase === 'done') meetT = Math.min(1.4, meetT + dt * 0.8);
    draw(dt);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  const onVisibility = () => {
    if (document.hidden) { cancelAnimationFrame(raf); music.pause(); }
    else { last = performance.now(); raf = requestAnimationFrame(frame); if (phase !== 'intro' && soundOn) void music.play().catch(() => undefined); }
  };
  document.addEventListener('visibilitychange', onVisibility);
  o.cleanups.push(() => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onVisibility); music.pause(); music.removeAttribute('src'); music.load(); });

  root.querySelector<HTMLButtonElement>('.re-start')!.addEventListener('click', () => {
    setPhase('walk');
    soundButton.hidden = false;
    void music.play().catch(() => { holdHint.textContent = 'Toca ♫ si no escuchas la música.'; });
  });
  soundButton.addEventListener('click', () => {
    soundOn = !soundOn; music.muted = !soundOn;
    if (soundOn && music.paused) void music.play().catch(() => undefined);
    soundButton.textContent = soundOn ? '♫' : '♪';
    soundButton.classList.toggle('is-muted', !soundOn);
    soundButton.setAttribute('aria-pressed', String(!soundOn));
  });

  const start = (event: Event) => { if (phase !== 'walk') return; event.preventDefault(); holding = true; holdButton.classList.add('is-holding'); };
  const stop = () => { holding = false; holdButton.classList.remove('is-holding'); if (phase === 'walk' && progress > 0 && progress < 1) holdHint.textContent = 'No sueltes… ya casi llegamos ♡'; };
  holdButton.addEventListener('pointerdown', start);
  holdButton.addEventListener('pointerup', stop);
  holdButton.addEventListener('pointerleave', stop);
  holdButton.addEventListener('pointercancel', stop);
  holdButton.addEventListener('contextmenu', e => e.preventDefault());
  holdButton.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') start(e); });
  holdButton.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stop(); });

  const meetNow = () => {
    holding = false;
    setPhase('meet');
    holdHint.textContent = '';
    navigator.vibrate?.([40, 60, 40]);
    setTimeout(() => petalBurst(W / 2, H - 230, 110), reduced ? 0 : 500);
    setTimeout(() => petalBurst(W / 2, H - 230, 60), reduced ? 0 : 1300);
    setTimeout(() => {
      setPhase('done');
      after.hidden = false;
      requestAnimationFrame(() => after.classList.add('is-in'));
      refreshProgress();
    }, reduced ? 0 : 3600);
  };

  const refreshProgress = () => {
    progressLabel.textContent = opened.size < cartas.length ? `${opened.size} de ${cartas.length} cartas abiertas` : 'Abriste todas. Gracias por este día, mi amor.';
    if (opened.size >= cartas.length && cartas.length) {
      if (letter.hidden) { letter.hidden = false; requestAnimationFrame(() => letter.classList.add('is-in')); }
      o.complete();
    }
  };
  root.querySelectorAll<HTMLElement>('.re-carta').forEach(card => {
    const i = Number(card.dataset.i);
    card.querySelector<HTMLButtonElement>('.re-env')!.addEventListener('click', () => {
      if (card.classList.contains('is-open')) return;
      card.classList.add('is-open');
      card.querySelector('.re-env')!.setAttribute('aria-expanded', 'true');
      opened.add(i);
      void o.persist({ abiertas: [...opened].sort((a, b) => a - b) }, status);
      refreshProgress();
    });
  });

  root.querySelector<HTMLButtonElement>('.re-replay')!.addEventListener('click', () => {
    progress = 0; meetT = 0; petals = []; walkPhase = 0;
    holdButton.style.setProperty('--p', '0');
    updateCounter();
    setPhase('walk');
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  if (opened.size) status.textContent = '';
}

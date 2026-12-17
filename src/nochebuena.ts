import './nochebuena.css';

export type NochebuenaOptions = {
  data: Record<string, unknown>;
  preview: boolean;
  saved?: unknown;
  persist: (value: unknown, status?: HTMLElement) => Promise<void>;
  complete: () => void;
  cleanups: (() => void)[];
};

type Phase = 'intro' | 'stars' | 'heart' | 'show' | 'letter' | 'question' | 'yes';
type Spark = { x: number; y: number; vx: number; vy: number; life: number; decay: number; color: string; size: number; trail?: boolean };
type Rocket = { x: number; y: number; vy: number; tx: number; ty: number; color: string; heart: boolean };

const W = 360, H = 560;
const COLORS = ['#ffd27a', '#ff9eb5', '#f6a6c0', '#9fe3d1', '#fff3c4', '#e0668f', '#c9b6ff'];
const MUSIC = '/audio/dia-24-noche-de-paz.mp3';

const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const strings = (value: unknown) => Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
const text = (d: Record<string, unknown>, key: string, fallback: string) => typeof d[key] === 'string' && (d[key] as string).trim() ? d[key] as string : fallback;
const safePhoto = (path: string) => /^\/images\/day-(1[3-9]|2[0-4])\/[a-z0-9._-]+\.(?:jpe?g|png|webp)$/i.test(path);

function heartPoint(t: number, scale: number, cx: number, cy: number) {
  const x = 16 * Math.sin(t) ** 3;
  const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
  return { x: cx + x * scale, y: cy + y * scale };
}

export function mountNochebuena(host: HTMLElement, o: NochebuenaOptions) {
  const d = o.data;
  const nombre = text(d, 'nombre', 'Ana');
  const firma = text(d, 'firma', 'Ricardo');
  const recuerdos = strings(d.recuerdos);
  while (recuerdos.length < 24) recuerdos.push('Un pedacito de diciembre contigo.');
  const fotos = strings(d.fotos).filter(safePhoto).slice(0, 4);
  const captions = strings(d.captions);
  const carta = strings(d.carta);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const alreadyYes = Boolean(o.saved && typeof o.saved === 'object' && (o.saved as { respuesta?: unknown }).respuesta === 'sí');

  host.innerHTML = `<section class="xp-wrap nb" data-phase="intro">
    <div class="nb-stage">
      <canvas class="nb-canvas" aria-label="Un cielo de Nochebuena con 24 estrellas en forma de corazón"></canvas>
      <button type="button" class="nb-sound" aria-pressed="false" aria-label="Silenciar música" hidden>♫</button>
      <div class="nb-intro">
        <small>24 de diciembre · Nochebuena</small>
        <h2>La última<br>ventanita</h2>
        <p>Sube el volumen, ${esc(nombre)}. Esta noche el cielo es solo para ti.</p>
        <button type="button" class="nb-start">✦ Encender la noche</button>
      </div>
      <p class="nb-hint" aria-live="polite"></p>
      <div class="nb-memory" aria-live="polite"></div>
      <div class="nb-center" aria-hidden="true"><strong>24 días</strong><span>y en todos estabas tú</span></div>
      <div class="nb-photos">${fotos.map((src, i) => `<figure class="nb-polaroid p${i}"><img src="${esc(src)}" alt="Un recuerdo de ${esc(nombre)} y ${esc(firma)}" loading="lazy"><figcaption>${esc(captions[i] || '')}</figcaption></figure>`).join('')}</div>
      <button type="button" class="nb-next" hidden>Abrir mi última carta ✉</button>
    </div>
    <article class="nb-letter" hidden><div class="nb-letter-body"></div><p class="nb-sign"></p><button type="button" class="xp-link nb-skip">Mostrar toda la carta</button></article>
    <div class="nb-question" hidden>
      <p class="nb-q-kicker">Una última pregunta</p>
      <h3>${esc(text(d, 'pregunta', `${nombre}, ¿pasas todas tus Navidades conmigo?`))}</h3>
      <div class="nb-answers"><button type="button" class="nb-yes">Sí ♡</button><button type="button" class="nb-no">No</button></div>
      <p class="nb-no-msg" aria-live="polite"></p>
    </div>
    <div class="nb-vale" hidden>
      <div class="nb-ticket">
        <small>Vale especial · sin fecha de vencimiento</small>
        <strong>${esc(text(d, 'valeTitulo', 'Vale por todas mis Navidades'))}</strong>
        <p>${esc(text(d, 'valeDetalle', 'Válido desde hoy, 24 de diciembre de 2026, y todos los diciembres que vengan.'))}</p>
        <span class="nb-ticket-sign">${esc(firma)}</span>
      </div>
      <p class="xp-status" role="status"></p>
      <button type="button" class="xp-link nb-replay">↺ Volver a encender el cielo</button>
    </div>
  </section>`;

  const root = host.querySelector<HTMLElement>('.nb')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.nb-canvas')!;
  const g = canvas.getContext('2d')!;
  const hint = root.querySelector<HTMLElement>('.nb-hint')!;
  const memory = root.querySelector<HTMLElement>('.nb-memory')!;
  const soundButton = root.querySelector<HTMLButtonElement>('.nb-sound')!;
  const nextButton = root.querySelector<HTMLButtonElement>('.nb-next')!;
  const letter = root.querySelector<HTMLElement>('.nb-letter')!;
  const question = root.querySelector<HTMLElement>('.nb-question')!;
  const vale = root.querySelector<HTMLElement>('.nb-vale')!;
  const noButton = root.querySelector<HTMLButtonElement>('.nb-no')!;
  const noMsg = root.querySelector<HTMLElement>('.nb-no-msg')!;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  g.scale(dpr, dpr);

  const music = new Audio(MUSIC);
  music.loop = true;
  music.preload = 'auto';
  let soundOn = true;

  let phase: Phase = 'intro';
  const setPhase = (next: Phase) => { phase = next; root.dataset.phase = next; };
  const stars = (() => {
    const samples = Array.from({ length: 721 }, (_, i) => heartPoint((i / 720) * Math.PI * 2, 9.2, W / 2, 232));
    const lengths = [0];
    for (let i = 1; i < samples.length; i++) lengths.push(lengths[i - 1] + Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y));
    const total = lengths[lengths.length - 1];
    return Array.from({ length: 24 }, (_, k) => {
      const target = (k / 24) * total;
      const idx = lengths.findIndex(l => l >= target);
      return { ...samples[Math.max(0, idx)], lit: 0 };
    });
  })();
  let connected = 0;
  let heartGlow = 0;
  let pathProgress = 0;
  let clock = 0;
  let last = performance.now();
  let raf = 0;
  let sparks: Spark[] = [];
  let rockets: Rocket[] = [];
  let showTimer = 0;
  let nextRocket = 0;
  let shooting: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
  const bgStars = Array.from({ length: 110 }, (_, i) => ({ x: (i * 97.3) % W, y: (i * 53.7) % (H * 0.72), r: (i % 3) * 0.4 + 0.4, p: i * 0.7 }));
  const snow = Array.from({ length: 55 }, (_, i) => ({ x: (i * 67) % W, y: (i * 131) % H, r: (i % 3) + 1, s: 12 + (i % 5) * 6, w: i }));

  const burst = (x: number, y: number, color: string, heart = false, count = 70) => {
    for (let k = 0; k < count; k++) {
      let vx: number, vy: number;
      if (heart) {
        const t = (k / count) * Math.PI * 2;
        const p = heartPoint(t, 1, 0, 0);
        vx = p.x * 7.5; vy = p.y * 7.5;
      } else {
        const a = (k / count) * Math.PI * 2 + Math.random() * 0.1, sp = 60 + Math.random() * 120;
        vx = Math.cos(a) * sp; vy = Math.sin(a) * sp;
      }
      sparks.push({ x, y, vx, vy, life: 1, decay: 0.45 + Math.random() * 0.3, color: Math.random() < 0.2 ? '#fff3c4' : color, size: heart ? 2.2 : 1.8, trail: true });
    }
  };
  const launch = (heart = false) => {
    const tx = 50 + Math.random() * (W - 100), ty = 70 + Math.random() * 170;
    rockets.push({ x: tx + (Math.random() * 40 - 20), y: H - 60, vy: -330 - Math.random() * 60, tx, ty, color: COLORS[Math.floor(Math.random() * COLORS.length)], heart });
  };

  const drawHouse = (x: number, color: string, roof: string, glow: number) => {
    g.fillStyle = color; g.fillRect(x - 22, H - 92, 44, 30);
    g.fillStyle = roof; g.beginPath(); g.moveTo(x - 28, H - 91); g.lineTo(x, H - 116); g.lineTo(x + 28, H - 91); g.fill();
    const wg = g.createRadialGradient(x, H - 78, 1, x, H - 78, 26);
    wg.addColorStop(0, `rgba(255,210,122,${0.55 + glow * 0.4})`); wg.addColorStop(1, 'rgba(255,210,122,0)');
    g.fillStyle = wg; g.beginPath(); g.arc(x, H - 78, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd27a'; g.fillRect(x - 6, H - 84, 12, 11);
  };

  const draw = (dt: number) => {
    clock += dt;
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#070d24'); sky.addColorStop(0.55, '#12283a'); sky.addColorStop(1, '#1b3b33');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (heartGlow > 0) {
      const aura = g.createRadialGradient(W / 2, 240, 10, W / 2, 240, 260);
      aura.addColorStop(0, `rgba(255,158,181,${0.22 * heartGlow})`); aura.addColorStop(1, 'rgba(255,158,181,0)');
      g.fillStyle = aura; g.fillRect(0, 0, W, H);
    }
    bgStars.forEach(s => { g.globalAlpha = 0.35 + 0.35 * Math.sin(clock * 1.6 + s.p); g.fillStyle = '#fff6e8'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill(); });
    g.globalAlpha = 1;
    const moon = g.createRadialGradient(58, 62, 4, 58, 62, 46);
    moon.addColorStop(0, 'rgba(255,246,214,.95)'); moon.addColorStop(0.35, 'rgba(255,246,214,.35)'); moon.addColorStop(1, 'rgba(255,246,214,0)');
    g.fillStyle = moon; g.beginPath(); g.arc(58, 62, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(58, 62, 13, 0, Math.PI * 2); g.fill();

    if (!shooting && Math.random() < dt * 0.12) shooting = { x: 60 + Math.random() * 240, y: 20 + Math.random() * 60, vx: 260, vy: 110, life: 1 };
    if (shooting) {
      shooting.x += shooting.vx * dt; shooting.y += shooting.vy * dt; shooting.life -= dt * 1.3;
      const tail = g.createLinearGradient(shooting.x, shooting.y, shooting.x - 60, shooting.y - 25);
      tail.addColorStop(0, `rgba(255,246,232,${Math.max(0, shooting.life)})`); tail.addColorStop(1, 'rgba(255,246,232,0)');
      g.strokeStyle = tail; g.lineWidth = 2; g.beginPath(); g.moveTo(shooting.x, shooting.y); g.lineTo(shooting.x - 60, shooting.y - 25); g.stroke();
      if (shooting.life <= 0) shooting = null;
    }

    // Colinas y las dos casitas
    g.fillStyle = '#132b26'; g.beginPath(); g.moveTo(0, H - 70); g.quadraticCurveTo(W * 0.3, H - 110, W / 2, H - 78); g.quadraticCurveTo(W * 0.75, H - 50, W, H - 88); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = '#0d1f1b'; g.beginPath(); g.moveTo(0, H - 40); g.quadraticCurveTo(W / 2, H - 70, W, H - 36); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    drawHouse(58, '#d58aae', '#e0668f', heartGlow);
    drawHouse(W - 58, '#5b7a6c', '#38584a', heartGlow);
    g.font = 'italic 11px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,243,220,.75)';
    g.fillText(nombre, 58, H - 46); g.fillText(firma.replace(/^Siempre tuyo,\s*/i, ''), W - 58, H - 46);

    // Camino de luz entre las dos casas
    if (pathProgress > 0) {
      g.save(); g.strokeStyle = '#ffd27a'; g.lineWidth = 2.5; g.shadowColor = '#ffd27a'; g.shadowBlur = 12;
      g.beginPath();
      const steps = 60;
      for (let i = 0; i <= steps * pathProgress; i++) {
        const t = i / steps, x = 58 + (W - 116) * t, y = (H - 84) - Math.sin(Math.PI * t) * 62;
        if (!i) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke(); g.restore();
    }

    // Corazón de 24 estrellas
    if (phase !== 'intro') {
      if (heartGlow > 0) {
        g.save(); g.beginPath();
        stars.forEach((s, i) => i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y)); g.closePath();
        const beat = 1 + Math.sin(clock * 3.2) * 0.04 * heartGlow;
        g.translate(W / 2, 232); g.scale(beat, beat); g.translate(-W / 2, -232);
        const fill = g.createRadialGradient(W / 2, 220, 10, W / 2, 240, 170);
        fill.addColorStop(0, `rgba(255,158,181,${0.42 * heartGlow})`); fill.addColorStop(1, `rgba(224,102,143,${0.12 * heartGlow})`);
        g.fillStyle = fill; g.fill(); g.restore();
      }
      if (connected > 1) {
        g.save(); g.strokeStyle = 'rgba(255,214,140,.85)'; g.lineWidth = 1.6; g.shadowColor = '#ffd27a'; g.shadowBlur = 8;
        g.beginPath(); stars.slice(0, connected).forEach((s, i) => i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y));
        if (connected === 24) g.closePath();
        g.stroke(); g.restore();
      }
      stars.forEach((s, i) => {
        s.lit = Math.min(1, s.lit + (i < connected ? dt * 3 : 0));
        const isNext = phase === 'stars' && i === connected;
        const r = 2.6 + s.lit * 1.8 + (isNext ? Math.sin(clock * 5) * 0.8 + 0.8 : 0);
        const halo = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 5);
        halo.addColorStop(0, s.lit ? 'rgba(255,230,170,.75)' : 'rgba(255,246,232,.3)'); halo.addColorStop(1, 'rgba(255,230,170,0)');
        g.fillStyle = halo; g.beginPath(); g.arc(s.x, s.y, r * 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = s.lit ? '#fff3c4' : 'rgba(255,246,232,.55)'; g.beginPath(); g.arc(s.x, s.y, r, 0, Math.PI * 2); g.fill();
        if (isNext) { g.strokeStyle = `rgba(255,210,122,${0.5 + Math.sin(clock * 5) * 0.4})`; g.lineWidth = 1.5; g.beginPath(); g.arc(s.x, s.y, 13 + Math.sin(clock * 5) * 2, 0, Math.PI * 2); g.stroke(); }
        if (phase === 'stars') { g.font = '9px system-ui, sans-serif'; g.fillStyle = s.lit ? 'rgba(255,243,220,.9)' : 'rgba(255,243,220,.5)'; g.fillText(String(i + 1), s.x, s.y - 10); }
      });
    }

    // Pólvora
    if (phase === 'show' || phase === 'yes') {
      nextRocket -= dt;
      const limit = phase === 'yes' ? 0.28 : 0.55;
      if (nextRocket <= 0 && showTimer > 0) { launch(Math.random() < 0.3); nextRocket = limit + Math.random() * limit; }
      showTimer -= dt;
    }
    rockets.forEach(r => {
      r.y += r.vy * dt; r.x += (r.tx - r.x) * dt * 2;
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(r.x, r.y, 1.8, 0, Math.PI * 2); g.fill();
      sparks.push({ x: r.x, y: r.y + 4, vx: (Math.random() - 0.5) * 15, vy: 30, life: 0.6, decay: 2.2, color: '#ffd27a', size: 1.2 });
      if (r.y <= r.ty) { burst(r.x, r.y, r.color, r.heart); r.vy = 0; }
    });
    rockets = rockets.filter(r => r.vy !== 0);
    g.globalCompositeOperation = 'lighter';
    sparks.forEach(p => {
      p.vy += 55 * dt; p.vx *= 1 - dt * 1.2; p.vy *= 1 - dt * 1.2;
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.decay * dt;
      g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.color;
      g.beginPath(); g.arc(p.x, p.y, p.size, 0, Math.PI * 2); g.fill();
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    sparks = sparks.filter(p => p.life > 0);

    // Nieve
    g.fillStyle = 'rgba(255,255,255,.75)';
    snow.forEach(f => { f.y += f.s * dt; f.x += Math.sin(clock + f.w) * 0.25; if (f.y > H) { f.y = -4; f.x = Math.random() * W; } g.beginPath(); g.arc(f.x, f.y, f.r * 0.8, 0, Math.PI * 2); g.fill(); });
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (phase === 'heart' || phase === 'show' || phase === 'letter' || phase === 'question' || phase === 'yes') heartGlow = Math.min(1, heartGlow + dt * 0.6);
    if (phase === 'show' || phase === 'letter' || phase === 'question' || phase === 'yes') pathProgress = Math.min(1, pathProgress + dt * 0.35);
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

  const showMemory = (i: number) => {
    memory.innerHTML = `<b>Día ${i + 1}</b><span>${esc(recuerdos[i])}</span>`;
    memory.classList.remove('is-in'); void memory.offsetWidth; memory.classList.add('is-in');
  };

  root.querySelector<HTMLButtonElement>('.nb-start')!.addEventListener('click', () => {
    setPhase('stars');
    soundButton.hidden = false;
    void music.play().catch(() => { hint.textContent = 'Toca ♫ si no escuchas la música.'; });
    hint.textContent = 'Une las estrellas en orden, empezando por la 1. Cada una es un día de este diciembre.';
  });
  soundButton.addEventListener('click', () => {
    soundOn = !soundOn;
    music.muted = !soundOn;
    if (soundOn && music.paused) void music.play().catch(() => undefined);
    soundButton.textContent = soundOn ? '♫' : '♪';
    soundButton.classList.toggle('is-muted', !soundOn);
    soundButton.setAttribute('aria-pressed', String(!soundOn));
    soundButton.setAttribute('aria-label', soundOn ? 'Silenciar música' : 'Activar música');
  });

  const connectNext = () => {
    const i = connected;
    connected++;
    burst(stars[i].x, stars[i].y, COLORS[i % COLORS.length], false, 14);
    showMemory(i);
    hint.textContent = connected < 24 ? `${connected} de 24 · sigue con la ${connected + 1}` : '';
    if (connected === 24) finishHeart();
  };
  canvas.addEventListener('pointerdown', event => {
    if (phase !== 'stars') return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (W / rect.width), y = (event.clientY - rect.top) * (H / rect.height);
    let best = -1, bestDist = 30;
    stars.forEach((s, i) => { const dd = Math.hypot(s.x - x, s.y - y); if (dd < bestDist) { bestDist = dd; best = i; } });
    if (best < 0) return;
    if (best === connected) connectNext();
    else if (best > connected) { hint.textContent = `Esa es la ${best + 1}. Primero la ${connected + 1} ✦`; hint.classList.remove('is-shake'); void hint.offsetWidth; hint.classList.add('is-shake'); }
  });

  const finishHeart = () => {
    setPhase('heart');
    hint.textContent = '';
    setTimeout(() => {
      memory.classList.remove('is-in');
      root.classList.add('is-center');
      for (let k = 0; k < 3; k++) setTimeout(() => burst(W / 2 + (k - 1) * 70, 175 - (k % 2) * 30, COLORS[k + 1], true, 90), k * 260);
    }, reduced ? 0 : 900);
    setTimeout(() => {
      setPhase('show');
      showTimer = 11;
      root.classList.add('is-photos');
    }, reduced ? 0 : 3200);
    setTimeout(() => { root.classList.remove('is-center'); nextButton.hidden = false; }, reduced ? 0 : 7600);
  };

  const typeLetter = () => {
    const body = letter.querySelector<HTMLElement>('.nb-letter-body')!;
    const sign = letter.querySelector<HTMLElement>('.nb-sign')!;
    const skip = letter.querySelector<HTMLButtonElement>('.nb-skip')!;
    body.innerHTML = carta.map((p, i) => `<p class="${i ? '' : 'nb-hello'}"></p>`).join('');
    const ps = Array.from(body.querySelectorAll('p'));
    let pi = 0, ci = 0, done = false, timer = 0;
    const finish = () => {
      if (done) return;
      done = true; clearTimeout(timer);
      ps.forEach((p, i) => { p.textContent = carta[i]; });
      sign.textContent = firma;
      skip.hidden = true;
      setTimeout(() => { question.hidden = false; requestAnimationFrame(() => question.classList.add('is-in')); question.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, reduced ? 0 : 900);
    };
    const step = () => {
      if (done) return;
      if (pi >= carta.length) { finish(); return; }
      ci++;
      ps[pi].textContent = carta[pi].slice(0, ci);
      if (ci >= carta[pi].length) { pi++; ci = 0; timer = window.setTimeout(step, 420); return; }
      const ch = carta[pi][ci - 1];
      timer = window.setTimeout(step, /[.,:;!?]/.test(ch) ? 160 : 26);
    };
    skip.onclick = finish;
    o.cleanups.push(() => clearTimeout(timer));
    if (reduced) finish(); else step();
  };

  nextButton.addEventListener('click', () => {
    nextButton.hidden = true;
    setPhase('letter');
    letter.hidden = false;
    requestAnimationFrame(() => letter.classList.add('is-in'));
    letter.scrollIntoView({ behavior: 'smooth', block: 'start' });
    typeLetter();
  });

  const noLines = ['¿Segura? Piénsalo bien…', 'Ese botón está dañado.', 'Mmm, no te escuché.', 'Inténtalo con el otro ♡', 'Ya, se volvió un sí.'];
  let dodges = 0;
  const dodge = () => {
    if (dodges >= noLines.length - 1) {
      noButton.textContent = 'Sí ♡';
      noButton.classList.add('nb-yes');
      noButton.style.transform = '';
      noMsg.textContent = noLines[noLines.length - 1];
      return true;
    }
    const room = Math.max(30, Math.min(90, (noButton.parentElement!.clientWidth - 260) / 2 + 40));
    const x = (dodges % 2 ? -1 : 1) * (20 + Math.random() * room), y = (Math.random() * 2 - 1) * 26;
    noButton.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) scale(${Math.max(0.55, 1 - dodges * 0.12)})`;
    noMsg.textContent = noLines[dodges];
    dodges++;
    return false;
  };
  noButton.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse' && !noButton.classList.contains('nb-yes')) dodge(); });
  noButton.addEventListener('click', () => { if (noButton.classList.contains('nb-yes')) sayYes(); else dodge(); });
  root.querySelector<HTMLButtonElement>('.nb-yes')!.addEventListener('click', () => sayYes());

  const sayYes = () => {
    if (phase === 'yes') return;
    setPhase('yes');
    question.classList.add('is-answered');
    noMsg.textContent = '';
    showTimer = 9;
    root.querySelector('.nb-stage')!.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => { for (let k = 0; k < 5; k++) setTimeout(() => burst(W / 2 + (k - 2) * 50, 150 + (k % 2) * 60, COLORS[k], true, 100), k * 300); }, reduced ? 0 : 600);
    hint.textContent = `Dijiste que sí. Feliz Navidad, ${nombre} ♡`;
    setTimeout(() => {
      vale.hidden = false;
      requestAnimationFrame(() => vale.classList.add('is-in'));
      void o.persist({ respuesta: 'sí', fecha: new Date().toISOString() }, vale.querySelector<HTMLElement>('.xp-status')!);
      o.complete();
    }, reduced ? 0 : 2600);
  };

  root.querySelector<HTMLButtonElement>('.nb-replay')!.addEventListener('click', () => {
    connected = 0; heartGlow = 0; pathProgress = 0; sparks = []; rockets = []; dodges = 0;
    stars.forEach(s => { s.lit = 0; });
    root.classList.remove('is-center', 'is-photos');
    letter.hidden = true; letter.classList.remove('is-in');
    question.hidden = true; question.classList.remove('is-in', 'is-answered');
    noButton.textContent = 'No'; noButton.classList.remove('nb-yes'); noButton.style.transform = '';
    memory.classList.remove('is-in');
    setPhase('stars');
    hint.textContent = 'Une otra vez las estrellas, empezando por la 1.';
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  if (alreadyYes) noMsg.textContent = 'Ya me dijiste que sí una vez, pero me encanta volver a escucharlo ♡';
}

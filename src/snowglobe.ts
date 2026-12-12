import './snowglobe.css';

type SnowglobeOptions = {
  nombre: string;
  firma: string;
  reunion: string;
  intro: string;
  planes: string[];
  finalNote: string;
  onComplete?: () => void;
};

type Flake = {
  x: number; y: number; vx: number; vy: number; angle: number; spin: number;
  phase: number; size: number; shape: number; tint: number; alpha: number;
};

const TAU = Math.PI * 2;
const CENTER = 260;
const RADIUS = 242;
const COLORS = ['#fffaf0', '#e5f2f0', '#ffe4ad'];
const SIZES = [1.8, 2.4, 3.1, 4, 5.2, 6.6];
const htmlEscapes: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => htmlEscapes[character]);

function buildFlakeSprites(): HTMLCanvasElement[][][] {
  return COLORS.map((color) => SIZES.map((size) => [0, 1, 2].map((shape) => {
    const extent = Math.ceil(size * 3.5 + 5);
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = extent * 2;
    const ctx = sprite.getContext('2d')!;
    ctx.translate(extent, extent);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(.65, size * .18);
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = shape === 0 ? size * .75 : size * .4;
    if (shape === 0) {
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.8);
      glow.addColorStop(0, color);
      glow.addColorStop(.45, `${color}aa`);
      glow.addColorStop(1, `${color}00`);
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, size * 1.8, 0, TAU); ctx.fill();
    } else {
      for (let arm = 0; arm < 6; arm++) {
        ctx.save(); ctx.rotate(arm * Math.PI / 3);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -size * (shape === 1 ? 1.6 : 1.35));
        if (shape === 2) {
          for (const armAt of [.48, .76]) {
            const y = -size * armAt, branch = size * (armAt === .48 ? .43 : .3);
            ctx.moveTo(0, y); ctx.lineTo(branch, y - branch * .65);
            ctx.moveTo(0, y); ctx.lineTo(-branch, y - branch * .65);
          }
        }
        ctx.stroke(); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, size * .2, 0, TAU); ctx.fill();
    }
    return sprite;
  })));
}

function makeScene(): string {
  return `<svg class="cgl-svg" data-snowglobe-scene viewBox="0 0 320 330" role="img" aria-label="Una casita nevada con una ventana cálida, pinos y un cielo lleno de estrellas">
    <defs>
      <linearGradient id="cgl-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#102d3c"/><stop offset=".67" stop-color="#244653"/><stop offset="1" stop-color="#657b77"/></linearGradient>
      <linearGradient id="cgl-base" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#70482d"/><stop offset=".52" stop-color="#382719"/><stop offset="1" stop-color="#1e201a"/></linearGradient>
      <linearGradient id="cgl-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0bd"/><stop offset=".45" stop-color="#d5a75d"/><stop offset="1" stop-color="#9c6936"/></linearGradient>
      <linearGradient id="cgl-snow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fffef7"/><stop offset="1" stop-color="#d7e8df"/></linearGradient>
      <radialGradient id="cgl-moon-glow"><stop stop-color="#ffe9a9" stop-opacity=".8"/><stop offset="1" stop-color="#ffe9a9" stop-opacity="0"/></radialGradient>
      <radialGradient id="cgl-glass"><stop offset=".72" stop-color="#eaf5f2" stop-opacity="0"/><stop offset="1" stop-color="#cde6e6" stop-opacity=".19"/></radialGradient>
      <clipPath id="cgl-circle"><circle cx="160" cy="150" r="126"/></clipPath>
    </defs>
    <ellipse cx="160" cy="318" rx="102" ry="8" fill="#1c261f" opacity=".42"/>
    <path d="M74 271h172l13 25q2 14-15 16H76q-17-2-14-16z" fill="url(#cgl-base)" stroke="url(#cgl-gold)" stroke-width="2"/>
    <path d="M101 286h118v14H101z" fill="url(#cgl-gold)" opacity=".9"/>
    <text class="cgl-name" x="160" y="297" text-anchor="middle" font-family="Georgia,serif" font-size="11" font-weight="700" fill="#352417"></text>
    <g clip-path="url(#cgl-circle)">
      <rect x="32" y="22" width="256" height="256" fill="url(#cgl-sky)"/>
      <circle cx="229" cy="66" r="37" fill="url(#cgl-moon-glow)"/>
      <circle cx="229" cy="66" r="12" fill="#fff0c2"/>
      <g class="cgl-stars" fill="#fff8df">
        <circle cx="73" cy="74" r="1.4"/><circle cx="110" cy="49" r="1"/><circle cx="152" cy="77" r="1.2"/>
        <circle cx="190" cy="47" r="1.4"/><circle cx="260" cy="113" r="1"/><circle cx="87" cy="130" r="1.1"/>
        <path d="M129 93l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M251 88l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4z"/>
      </g>
      <path d="M26 202q54-44 105-17t91-3q31-14 74 8v91H26z" fill="#294b50"/>
      <path d="M24 218q42-22 89-9 48 14 80-1 53-26 111 3v75H24z" fill="url(#cgl-snow)"/>
      <path d="M27 236q54-23 94-7 44 18 90-3 35-16 85 5v62H27z" fill="#edf4e8"/>
      <g class="cgl-pine-left" fill="#173f39">
        <path d="M73 216l28-78 29 78z"/><path d="M72 191l29-73 29 73z"/><path d="M77 164l24-62 25 62z"/><path d="M97 215v18h10v-18z" fill="#68432b"/>
      </g>
      <g class="cgl-pine-right" fill="#204c43">
        <path d="M248 220l25-70 26 70z"/><path d="M250 194l23-64 24 64z"/><path d="M254 169l19-51 20 51z"/><path d="M270 219v16h8v-16z" fill="#68432b"/>
      </g>
      <g class="cgl-cabin">
        <rect x="132" y="165" width="71" height="53" rx="2" fill="#e994ad"/>
        <path d="M122 169l45-39 47 39z" fill="#b64770"/>
        <path d="M126 168l41-35 43 35" fill="none" stroke="#f4e9d2" stroke-width="4" stroke-linejoin="round"/>
        <rect x="182" y="142" width="8" height="21" fill="#d7e6df"/><path d="M179 143h14v-4h-14z" fill="#fffaf0"/>
        <rect class="cgl-window cgl-window-one" x="142" y="180" width="16" height="15" rx="2" fill="#294553"/>
        <rect class="cgl-window cgl-window-two" x="178" y="180" width="16" height="15" rx="2" fill="#294553"/>
        <path d="M150 181v13m-7-6h14m29-7v13m-7-6h14" stroke="#a94c6e" stroke-width="1.4"/>
        <rect x="161" y="190" width="15" height="28" rx="7" fill="#99506c"/><circle cx="172" cy="204" r="1.3" fill="#edcf8d"/>
        <path d="M126 169q41-7 83 0" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/>
      </g>
      <g class="cgl-smoke" fill="none" stroke="#eaf4ed" stroke-width="2" stroke-linecap="round" opacity="0">
        <path d="M187 138q-7-7 0-13t0-13"/><path d="M194 137q8-8 1-14t1-11" opacity=".65"/>
      </g>
      <path class="cgl-path" d="M169 220q-8 12-2 22t-1 20" fill="none" stroke="#f8e2a5" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 6" opacity="0"/>
      <g class="cgl-tree-lights" opacity="0"><circle cx="88" cy="176" r="2.5"/><circle cx="111" cy="157" r="2.5"/><circle cx="96" cy="194" r="2.5"/><circle cx="265" cy="174" r="2.5"/></g>
      <g class="cgl-couple" opacity="0">
        <circle cx="220" cy="215" r="5" fill="#d7a67b"/><path d="M214 222q6-5 12 0l4 15h-20z" fill="#bb6470"/>
        <circle cx="235" cy="218" r="4.6" fill="#d6ae8e"/><path d="M229 225q6-5 12 0l4 12h-18z" fill="#5e8290"/>
        <path d="M221 227q7 6 13 0" fill="none" stroke="#fff3d8" stroke-width="1.5"/>
      </g>
      <g class="cgl-heart-star" opacity="0">
        <circle cx="165" cy="97" r="21" fill="url(#cgl-moon-glow)"/>
        <path d="M165 106c-12-8-10-18-4-18 3 0 4 2 4 4 0-2 2-4 5-4 6 0 8 10-5 18z" fill="#ffe09b"/>
        <path d="M165 75v-7m0 57v-7m-29-21h-7m79 0h-7m-47-21-5-5m41 41-5-5m0-31 5-5m-41 41 5-5" stroke="#fff0c0" stroke-width="1.4" stroke-linecap="round"/>
      </g>
      <path d="M30 219q40-16 75-7t62 3q-1 23 2 61H30z" fill="#f5f8ee" opacity=".76"/>
      <g class="cgl-snow-dust" fill="#fff">
        <circle cx="56" cy="221" r="1.4"/><circle cx="118" cy="228" r="1"/><circle cx="207" cy="225" r="1.2"/><circle cx="282" cy="229" r="1.1"/>
      </g>
    </g>
    <circle cx="160" cy="150" r="126" fill="url(#cgl-glass)"/>
    <circle cx="160" cy="150" r="127" fill="none" stroke="#f8f5e8" stroke-opacity=".68" stroke-width="3"/>
    <circle cx="160" cy="150" r="131" fill="none" stroke="url(#cgl-gold)" stroke-opacity=".7" stroke-width="2"/>
    <path d="M83 107A94 94 0 0 1 132 45" fill="none" stroke="#fff" stroke-opacity=".48" stroke-width="6" stroke-linecap="round"/>
    <path d="M75 127q2-5 5-7" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="160" cy="276" rx="97" ry="8" fill="url(#cgl-gold)" opacity=".8"/>
  </svg>`;
}

function getBogotaDay(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Bogota', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date);
  return { year: Number(parts.find((part) => part.type === 'year')?.value), month: Number(parts.find((part) => part.type === 'month')?.value), day: Number(parts.find((part) => part.type === 'day')?.value) };
}

function dateNote(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const now = getBogotaDay(new Date());
  const difference = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(now.year, now.month - 1, now.day)) / 86_400_000);
  if (difference > 1) return `Faltan ${difference} días para vernos el ${day} de diciembre. Ya quiero que llegue ese día. ♡`;
  if (difference === 1) return `Mañana nos vemos, mi amor. Ya quiero darte ese abrazo. ♡`;
  if (difference === 0) return `Hoy nos vemos, mi amor. Por fin llegó el día de ese abrazo. ♡`;
  return `Nos vimos el ${day} de diciembre; guardo ese abrazo con mucho cariño. ♡`;
}

export function mountSnowglobe(host: HTMLElement, options: SnowglobeOptions): () => void {
  const plans = options.planes.slice(0, 6);
  host.innerHTML = `<div class="cgl-wrap">
    <div class="cgl-head"><span class="cgl-eyebrow">un pedacito de nuestros planes</span><h2>Nuestra casita de nieve</h2><p>${escapeHtml(options.intro)}</p></div>
    <div class="cgl-globe" data-snowglobe-touch><div class="cgl-inner">${makeScene()}<canvas class="cgl-canvas" aria-hidden="true"></canvas><span class="cgl-shine" aria-hidden="true"></span></div></div>
    <button class="cgl-button" type="button"><span class="cgl-button-icon" aria-hidden="true">✧</span><span data-button-label>Agitar el globo</span><span class="cgl-button-tail" aria-hidden="true">↗</span></button>
    <p class="cgl-hint">También puedes moverlo con el dedo, mi amor ♡</p>
    <div class="cgl-progress-row"><span data-count>0 de ${plans.length} planes</span><span class="cgl-progress" role="progressbar" aria-label="Planes descubiertos" aria-valuemin="0" aria-valuemax="${plans.length}" aria-valuenow="0"><i data-progress style="--progress:0"></i></span></div>
    <ul class="cgl-plans" aria-label="Planes que quiero compartir contigo"></ul>
    <div class="cgl-finale" data-finale hidden><span class="cgl-finale-heart" aria-hidden="true">♡</span><p>${escapeHtml(options.finalNote)}</p><p class="cgl-reunion" data-reunion></p><span class="cgl-signature"></span></div>
    <p class="cgl-live" role="status" aria-live="polite"></p>
  </div>`;

  const globe = host.querySelector<HTMLElement>('[data-snowglobe-touch]')!;
  const mover = host.querySelector<HTMLElement>('.cgl-inner')!;
  const canvas = host.querySelector<HTMLCanvasElement>('.cgl-canvas')!;
  const ctx = canvas.getContext('2d', { alpha: true })!;
  const button = host.querySelector<HTMLButtonElement>('.cgl-button')!;
  const buttonLabel = host.querySelector<HTMLElement>('[data-button-label]')!;
  const plansList = host.querySelector<HTMLUListElement>('.cgl-plans')!;
  const count = host.querySelector<HTMLElement>('[data-count]')!;
  const progress = host.querySelector<HTMLElement>('[data-progress]')!;
  const progressTrack = host.querySelector<HTMLElement>('.cgl-progress')!;
  const finale = host.querySelector<HTMLElement>('[data-finale]')!;
  const live = host.querySelector<HTMLElement>('.cgl-live')!;
  const sprite = buildFlakeSprites();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(520 * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let seed = 12021926;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const flakes: Flake[] = [];
  const flakeCount = window.matchMedia('(max-width: 560px)').matches ? 760 : 1020;
  for (let i = 0; i < flakeCount; i++) {
    const angle = random() * TAU;
    const radius = Math.pow(random(), .78) * (RADIUS - 5);
    const x = CENTER + Math.cos(angle) * radius;
    const y = CENTER + Math.sin(angle) * radius;
    flakes.push({ x, y, vx: 0, vy: 0, angle: random() * TAU, spin: (random() - .5) * 1.1, phase: random() * TAU, size: Math.floor(random() * SIZES.length), shape: random() < .42 ? 0 : random() < .72 ? 1 : 2, tint: random() < .14 ? 2 : random() < .52 ? 1 : 0, alpha: .62 + random() * .38 });
  }
  const draw = () => {
    ctx.clearRect(0, 0, 520, 520);
    for (const flake of flakes) {
      const image = sprite[flake.tint][flake.size][flake.shape];
      const radius = image.width / 2;
      ctx.globalAlpha = flake.alpha;
      if (flake.shape === 0) ctx.drawImage(image, flake.x - radius, flake.y - radius);
      else {
        ctx.save(); ctx.translate(flake.x, flake.y); ctx.rotate(flake.angle);
        ctx.drawImage(image, -radius, -radius); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  };
  draw();

  let frame = 0;
  let lastTime = 0;
  let energy = 0;
  let windX = 0;
  let globeX = 0;
  let globeY = 0;
  let globeAngle = 0;
  let globeVelocityX = 0;
  let globeVelocityY = 0;
  let globeAngularVelocity = 0;
  let aimX = 0;
  let aimY = 0;
  let aimAngle = 0;
  let pointerDown = false;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let pointerMoved = 0;
  let stage = 0;
  let busy = false;
  let destroyed = false;
  const timers: number[] = [];
  const motionAllowed = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.classList.contains('no-effects');

  const animate = (now: number) => {
    frame = 0;
    if (destroyed || document.hidden || !motionAllowed()) { lastTime = 0; return; }
    const dt = Math.min(.04, Math.max(0, (now - (lastTime || now)) / 1000));
    lastTime = now;
    const time = now / 1000;
    const accelX = (aimX - globeX) * 170 - globeVelocityX * 19;
    const accelY = (aimY - globeY) * 170 - globeVelocityY * 19;
    const angularAccel = (aimAngle - globeAngle) * 190 - globeAngularVelocity * 18;
    globeVelocityX += accelX * dt; globeVelocityY += accelY * dt; globeAngularVelocity += angularAccel * dt;
    globeX += globeVelocityX * dt; globeY += globeVelocityY * dt; globeAngle += globeAngularVelocity * dt;
    const floatX = Math.sin(time * .43) * 1.2, floatY = Math.sin(time * .7) * 1.8;
    const floatAngle = Math.sin(time * .5) * .45;
    mover.style.transform = `translate3d(${(globeX + floatX).toFixed(2)}px,${(globeY + floatY).toFixed(2)}px,0) rotate(${(globeAngle + floatAngle).toFixed(2)}deg)`;

    energy *= Math.exp(-dt / 2.8);
    windX *= Math.exp(-dt / 1.6);
    for (const flake of flakes) {
      const dx = flake.x - CENTER, dy = flake.y - CENTER;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const nx = dx / distance, ny = dy / distance;
      const swirl = (30 + 17 * Math.sin(time * .43 + flake.phase)) * (1 + energy * 3.8);
      const radial = Math.sin(time * .57 + flake.phase) * (25 + energy * 105)
        + Math.sin(time * .89 + flake.x * .018 + flake.phase) * (9 + energy * 18);
      const breeze = Math.sin(time * .71 + flake.phase + flake.y * .012) * (9 + energy * 20) + windX * .22;
      const ux = -ny * swirl + nx * radial + breeze;
      const uy = nx * swirl + ny * radial + 4 + Math.sin(time * .83 + flake.phase + flake.x * .01) * (8 + energy * 20);
      const follow = 1 - Math.exp(-dt * 2.1);
      flake.vx += (ux - flake.vx) * follow;
      flake.vy += (uy - flake.vy) * follow;
      flake.x += flake.vx * dt;
      flake.y += flake.vy * dt;
      flake.angle += flake.spin * dt * (1 + Math.hypot(flake.vx, flake.vy) * .02);

      const bx = flake.x - CENTER, by = flake.y - CENTER, nextDistance = Math.hypot(bx, by), limit = RADIUS - 5;
      if (nextDistance > limit) {
        const nx2 = bx / nextDistance, ny2 = by / nextDistance;
        flake.x = CENTER + nx2 * limit; flake.y = CENTER + ny2 * limit;
        const normalSpeed = flake.vx * nx2 + flake.vy * ny2;
        if (normalSpeed > 0) { flake.vx -= normalSpeed * nx2 * 1.6; flake.vy -= normalSpeed * ny2 * 1.6; }
        flake.vx *= .96; flake.vy *= .96;
      }
    }
    draw();
    frame = requestAnimationFrame(animate);
  };
  const startAnimation = () => {
    if (!frame && !destroyed && !document.hidden && motionAllowed()) frame = requestAnimationFrame(animate);
  };
  const wakeSnow = (force: number, direction = 0) => {
    if (!motionAllowed()) return;
    energy = Math.min(1.8, energy + force);
    windX = Math.max(-200, Math.min(200, windX + direction * 85 + (random() - .5) * 30));
    for (const flake of flakes) {
      flake.vx += (random() - .5) * (30 + force * 64) + direction * (48 + force * 42);
      flake.vy -= 18 + random() * (25 + force * 65);
    }
    globeVelocityX += (random() - .5) * 340 + direction * 210;
    globeVelocityY -= 105 + force * 95;
    globeAngularVelocity += (random() - .5) * 6.8 + direction * 2.5;
    startAnimation();
  };
  const handleVisibility = () => {
    if (document.hidden) { if (frame) cancelAnimationFrame(frame); frame = 0; lastTime = 0; }
    else startAnimation();
  };
  const handleMotionPreference = () => {
    if (motionAllowed()) startAnimation();
    else { if (frame) cancelAnimationFrame(frame); frame = 0; lastTime = 0; }
  };
  const effectsObserver = new MutationObserver(handleMotionPreference);
  effectsObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.addEventListener('change', handleMotionPreference);
  document.addEventListener('visibilitychange', handleVisibility);
  startAnimation();

  const revealPlan = () => {
    if (destroyed || stage >= plans.length) return;
    busy = true;
    button.disabled = true;
    buttonLabel.textContent = 'Mira cómo cae la nieve…';
    globe.classList.add('is-shaking');
    wakeSnow(1.18, (random() - .5) * 1.2);
    const svg = host.querySelector<SVGSVGElement>('[data-snowglobe-scene]')!;
    stage += 1;
    svg.classList.add(`s${stage}`);
    const index = stage - 1;
    const timer = window.setTimeout(() => {
      if (destroyed) return;
      const item = document.createElement('li');
      item.textContent = plans[index] || 'Seguir sumando recuerdos bonitos contigo. ♡';
      plansList.appendChild(item);
      requestAnimationFrame(() => item.classList.add('is-visible'));
      count.textContent = `${stage} de ${plans.length} planes`;
      progressTrack.setAttribute('aria-valuenow', String(stage));
      progress.style.setProperty('--progress', String(stage / plans.length));
      live.textContent = `Plan ${stage}: ${item.textContent}`;
      if (stage >= plans.length) {
        svg.classList.add('is-complete');
        const reunion = finale.querySelector<HTMLElement>('[data-reunion]')!;
        reunion.textContent = dateNote(options.reunion);
        finale.querySelector<HTMLElement>('.cgl-signature')!.textContent = `${options.nombre}  ♡  ${options.firma}`;
        finale.hidden = false;
        requestAnimationFrame(() => finale.classList.add('is-visible'));
        const completeTimer = window.setTimeout(() => { if (!destroyed) options.onComplete?.(); }, 1450);
        timers.push(completeTimer);
        buttonLabel.textContent = 'Todos nuestros planes ♡';
        button.classList.add('is-finished');
        busy = false; button.disabled = true;
      } else {
        buttonLabel.textContent = 'Agitar el globo otra vez';
        busy = false; button.disabled = false;
      }
      globe.classList.remove('is-shaking');
    }, 930);
    timers.push(timer);
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (busy || stage >= plans.length) return;
    pointerDown = true; pointerMoved = 0;
    pointerStartX = event.clientX; pointerStartY = event.clientY;
    try { globe.setPointerCapture(event.pointerId); } catch { /* Pointer capture is not supported in every browser. */ }
  };
  const handlePointerMove = (event: PointerEvent) => {
    if (!pointerDown || !motionAllowed()) return;
    const dx = event.clientX - pointerStartX, dy = event.clientY - pointerStartY;
    pointerMoved = Math.max(pointerMoved, Math.hypot(dx, dy));
    aimX = Math.max(-42, Math.min(42, dx * .58)); aimY = Math.max(-33, Math.min(33, dy * .48));
    aimAngle = Math.max(-10, Math.min(10, dx * .12));
    windX = Math.max(-210, Math.min(210, windX + (event.movementX || 0) * 2.2));
    energy = Math.min(1.8, energy + Math.hypot(event.movementX || 0, event.movementY || 0) * .008);
    wakeSnow(.04, Math.sign(event.movementX || 0));
  };
  const handlePointerUp = (event: PointerEvent) => {
    if (!pointerDown) return;
    pointerDown = false; aimX = aimY = aimAngle = 0;
    try { if (globe.hasPointerCapture(event.pointerId)) globe.releasePointerCapture(event.pointerId); } catch { /* Pointer capture was already released. */ }
    if (!busy && stage < plans.length) revealPlan();
  };
  const handleCancel = () => { pointerDown = false; aimX = aimY = aimAngle = 0; };
  const handleButton = () => revealPlan();

  mover.style.transformOrigin = '50% 88%';
  host.querySelector<SVGTextElement>('.cgl-name')!.textContent = `${options.nombre}  ♡  ${options.firma}`;
  button.addEventListener('click', handleButton);
  globe.addEventListener('pointerdown', handlePointerDown);
  globe.addEventListener('pointermove', handlePointerMove);
  globe.addEventListener('pointerup', handlePointerUp);
  globe.addEventListener('pointercancel', handleCancel);
  globe.addEventListener('lostpointercapture', handleCancel);

  return () => {
    destroyed = true;
    if (frame) cancelAnimationFrame(frame);
    timers.forEach(window.clearTimeout);
    button.removeEventListener('click', handleButton);
    globe.removeEventListener('pointerdown', handlePointerDown);
    globe.removeEventListener('pointermove', handlePointerMove);
    globe.removeEventListener('pointerup', handlePointerUp);
    globe.removeEventListener('pointercancel', handleCancel);
    globe.removeEventListener('lostpointercapture', handleCancel);
    effectsObserver.disconnect();
    reducedMotion.removeEventListener('change', handleMotionPreference);
    document.removeEventListener('visibilitychange', handleVisibility);
    host.replaceChildren();
  };
}

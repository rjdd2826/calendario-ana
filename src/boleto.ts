import './boleto.css';

export type BoardingPassOptions = {
  nombre?: string;
  firma?: string;
  encuentro?: string;
  incluye?: string[];
  coupon?: string;
  onComplete?: () => void;
};

const escapeHTML = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date(2026, 11, 19);
  const result = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(result.getTime()) ? new Date(2026, 11, 19) : result;
}

export function mountBoleto(host: HTMLElement, options: BoardingPassOptions = {}): () => void {
  const nombre = options.nombre?.trim() || 'Ana';
  const firma = options.firma?.trim() || 'Ricardo';
  const target = parseDate(options.encuentro || '2026-12-19');
  const include = options.incluye?.length ? options.incluye : [
    'Un abrazo largo, de esos que no se sueltan hasta que tú digas.',
    'Un plan bonito que tú elijas para disfrutar juntos.',
    'Un ratito sin afán para hablar, reírnos y estar cerquita.',
  ];
  const targetDay = String(target.getDate()).padStart(2, '0');
  const targetMonth = new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(target).replace('.', '').toUpperCase();
  const targetYear = target.getFullYear();
  const flightCode = `TA ${targetDay}${String(target.getMonth() + 1).padStart(2, '0')}`;

  let seed = 1712 + target.getDate();
  const random = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const stars = Array.from({ length: 34 }, () => `<circle class="bol-star" cx="${(random() * 320).toFixed(0)}" cy="${(random() * 72).toFixed(0)}" r="${(.55 + random() * .8).toFixed(1)}" style="--star-delay:${(random() * 3).toFixed(1)}s"/>`).join('');
  const barcode = Array.from({ length: 52 }, () => `<i style="width:${1 + Math.floor(random() * 3)}px;margin-right:${1 + Math.floor(random() * 2)}px"></i>`).join('');
  const coupon = options.coupon?.trim() || `Con este boleto tienes un cupón para pedirme que haga lo que quieras cuando nos veamos el ${target.getDate}. Tú eliges algo bonito que hagamos juntos; yo lo haré con todo mi cariño. TE AMO, Ana. ♡`;

  host.innerHTML = `
    <section class="bol-wrap" aria-label="Boleto para nuestro reencuentro">
      <p class="bol-title">${escapeHTML(nombre)}, tienes un vuelo pendiente</p>
      <article class="bol-ticket">
        <header class="bol-head"><span>✈ Aerolínea Te Amo</span><b>Pase de abordar</b></header>
        <div class="bol-sky">
          <i class="bol-cloud cloud-one" aria-hidden="true"></i><i class="bol-cloud cloud-two" aria-hidden="true"></i>
          <svg viewBox="0 0 320 150" role="img" aria-label="Un avión volará desde extrañarte hasta abrazarte">
            ${stars}
            <path class="bol-route-guide" d="M36 100 Q160 -34 284 100"/>
            <path class="bol-route-trail" d="M36 100 Q160 -34 284 100"/>
            <circle cx="36" cy="100" r="4" fill="#fff8eb"/>
            <circle class="bol-arrival-pulse" cx="284" cy="100" r="5"/>
            <circle cx="284" cy="100" r="4" fill="#f4d58d"/>
            <text class="bol-code" x="36" y="122">EXT</text><text class="bol-code-sub" x="36" y="134">extrañándote</text>
            <text class="bol-code" x="284" y="122">ABR</text><text class="bol-code-sub" x="284" y="134">abrazándote</text>
            <g class="bol-plane" aria-hidden="true"><path d="M12 0L-7 -8L-4 0L-7 8Z" fill="#fff8eb"/><path d="M3 0L-6 -14L-9 -14L-4 0L-9 14L-6 14Z" fill="#e3ebf4"/></g>
          </svg>
        </div>
        <div class="bol-flight-control">
          <div class="bol-track" aria-label="Control de despegue">
            <span class="bol-fill" aria-hidden="true"></span>
            <span class="bol-track-label">Desliza el avión para despegar</span>
            <button class="bol-handle" type="button" role="slider" aria-label="Desliza para despegar o presiona Enter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">✈</button>
          </div>
          <p class="bol-flight-status" role="status" aria-live="polite">Un viajecito está esperando por ti. ♡</p>
        </div>
        <div class="bol-details-wrap">
          <div class="bol-details">
            <div class="bol-passenger"><small>Pasajera</small><span>${escapeHTML(nombre)}</span></div><div><small>Vuelo</small><span>${flightCode}</span></div>
            <div><small>Fecha</small><span>${targetDay} ${targetMonth} ${targetYear}</span></div><div><small>Puerta</small><span>Tus brazos</span></div>
            <div><small>Asiento</small><span>1A · a mi lado</span></div><div><small>Clase</small><span>Primera de cariño</span></div>
          </div>
          <span class="bol-stamp" aria-hidden="true">ABORDADO<br>♡</span>
        </div>
        <div class="bol-perforation" aria-hidden="true"></div>
        <footer class="bol-stub"><div class="bol-barcode" aria-hidden="true">${barcode}</div><p>${escapeHTML(nombre)} ♥ ${escapeHTML(firma)} · sin cancelaciones</p></footer>
      </article>
      <section class="bol-arrival" hidden>
        <p class="bol-includes-title">Tu vuelo incluye</p>
        <ul class="bol-includes"></ul>
        <div class="bol-coupon" hidden><span>✦ CUPÓN ESPECIAL · CANJEABLE EL ${targetDay} ${targetMonth} ✦</span><p></p><b>Un deseo bonito para nuestro reencuentro ♡</b></div>
        <p class="bol-message" aria-live="polite"></p>
      </section>
    </section>`;

  const wrap = host.querySelector<HTMLElement>('.bol-wrap')!;
  const ticket = wrap.querySelector<HTMLElement>('.bol-ticket')!;
  const sky = wrap.querySelector<HTMLElement>('.bol-sky')!;
  const route = wrap.querySelector<SVGPathElement>('.bol-route-guide')!;
  const trail = wrap.querySelector<SVGPathElement>('.bol-route-trail')!;
  const plane = wrap.querySelector<SVGGElement>('.bol-plane')!;
  const sliderTrack = wrap.querySelector<HTMLElement>('.bol-track')!;
  const handle = wrap.querySelector<HTMLButtonElement>('.bol-handle')!;
  const flightStatus = wrap.querySelector<HTMLElement>('.bol-flight-status')!;
  const arrival = wrap.querySelector<HTMLElement>('.bol-arrival')!;
  const includesList = wrap.querySelector<HTMLUListElement>('.bol-includes')!;
  const couponPanel = wrap.querySelector<HTMLElement>('.bol-coupon')!;
  const couponCopy = couponPanel.querySelector('p')!;
  const message = wrap.querySelector<HTMLElement>('.bol-message')!;
  const pending = new Set<number>();
  const totalLength = route.getTotalLength();
  let frame = 0;
  let sparkleInterval = 0;
  let drag = false;
  let launched = false;
  let offset = 0;
  let dragStart = 0;
  let dragDistance = 0;
  let flightStartedAt = 0;

  trail.style.strokeDasharray = String(totalLength);
  trail.style.strokeDashoffset = String(totalLength);
  function placePlane(length: number) {
    const point = route.getPointAtLength(length);
    const next = route.getPointAtLength(Math.min(totalLength, length + 1));
    const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI;
    plane.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
    return point;
  }
  placePlane(0);

  function later(delay: number, callback: () => void) {
    const id = window.setTimeout(() => { pending.delete(id); if (wrap.isConnected) callback(); }, delay);
    pending.add(id);
    return id;
  }
  function floatingHeart(x: number, y: number, celebration = false) {
    if (document.body.classList.contains('no-effects')) return;
    const heart = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    heart.textContent = '♥';
    heart.setAttribute('x', String(x));
    heart.setAttribute('y', String(y));
    heart.setAttribute('class', `bol-floating-heart${celebration ? ' is-celebration' : ''}`);
    heart.setAttribute('fill', Math.random() > .45 ? '#ff9eb5' : '#ffe9a8');
    heart.setAttribute('font-size', celebration ? String(12 + Math.random() * 8) : '8');
    wrap.querySelector('svg')!.appendChild(heart);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const dx = (Math.random() - .5) * (celebration ? 110 : 18);
      const dy = -(celebration ? 44 + Math.random() * 58 : 22);
      heart.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: celebration ? 1800 : 1050, easing: 'ease-out' });
    }
    later(celebration ? 1900 : 1150, () => heart.remove());
  }

  function updateSlider(next: number) {
    const max = Math.max(0, sliderTrack.clientWidth - handle.offsetWidth - 8);
    offset = Math.max(0, Math.min(max, next));
    const percent = max ? offset / max : 0;
    handle.style.transform = `translate3d(${offset}px,0,0)`;
    sliderTrack.style.setProperty('--flight-progress', String(percent));
    handle.setAttribute('aria-valuenow', String(Math.round(percent * 100)));
  }

  const dayDiff = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target.getTime() - today.getTime()) / 86_400_000);
  };

  function finishMessage() {
    const remaining = dayDiff();
    if (remaining > 0) message.innerHTML = `Faltan <b>${remaining} ${remaining === 1 ? 'día' : 'días'}</b> para que este vuelo aterrice en mis brazos, el ${target.getDate()} de diciembre.<span class="bol-signoff">Te amo, ${escapeHTML(nombre)} ♡</span>`;
    else if (remaining === 0) message.innerHTML = `¡Hoy aterrizamos juntos, mi amor!<span class="bol-signoff">Te amo, ${escapeHTML(nombre)} ♡</span>`;
    else message.innerHTML = `Este vuelo ya aterrizó el ${target.getDate}; ojalá ese reencuentro nos haya dejado un recuerdo precioso.<span class="bol-signoff">Te amo, ${escapeHTML(nombre)} ♡</span>`;
    message.classList.add('is-visible');
    flightStatus.textContent = 'Aterrizaje completado. Bienvenida a mis brazos, mi amor. ♡';
    later(1100, () => options.onComplete?.());
  }

  function land() {
    ticket.classList.add('has-landed');
    sky.classList.add('is-sunset');
    arrival.hidden = false;
    requestAnimationFrame(() => arrival.classList.add('is-visible'));
    flightStatus.textContent = '¡Aterrizamos! Mira todo lo que trae este boleto. ♡';
    const endpoint = route.getPointAtLength(totalLength);
    for (let index = 0; index < 22; index++) later(index * 55, () => floatingHeart(endpoint.x, endpoint.y, true));
    include.forEach((item, index) => {
      const line = document.createElement('li');
      line.textContent = item;
      includesList.appendChild(line);
      later(420 + index * 470, () => line.classList.add('is-visible'));
    });
    const couponDelay = 550 + include.length * 470;
    later(couponDelay, () => {
      couponCopy.textContent = coupon;
      couponPanel.hidden = false;
      requestAnimationFrame(() => couponPanel.classList.add('is-visible'));
    });
    later(couponDelay + 450, finishMessage);
  }

  function launch() {
    if (launched) return;
    launched = true;
    drag = false;
    ticket.classList.add('is-flying');
    updateSlider(sliderTrack.clientWidth - handle.offsetWidth - 8);
    handle.disabled = true;
    handle.setAttribute('aria-valuenow', '100');
    sliderTrack.style.setProperty('--flight-progress', '1');
    sliderTrack.classList.add('is-launched');
    sliderTrack.querySelector<HTMLElement>('.bol-track-label')!.textContent = 'El vuelo ya despegó ✦';
    flightStatus.textContent = 'Sigue la ruta hasta nuestro abrazo…';
    try { navigator.vibrate?.(38); } catch { /* Vibración no disponible en todos los dispositivos. */ }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('no-effects')) {
      placePlane(totalLength);
      trail.style.strokeDashoffset = '0';
      land();
      return;
    }
    flightStartedAt = performance.now();
    sparkleInterval = window.setInterval(() => {
      if (!frame) return;
      const progress = Math.min(1, (performance.now() - flightStartedAt) / 4600);
      const point = route.getPointAtLength(progress * totalLength);
      floatingHeart(point.x - 6, point.y + 4);
    }, 150);
    const duration = 4600;
    const travel = (now: number) => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('no-effects')) {
        frame = 0;
        window.clearInterval(sparkleInterval);
        placePlane(totalLength);
        trail.style.strokeDashoffset = '0';
        land();
        return;
      }
      const progress = Math.min(1, (now - flightStartedAt) / duration);
      const eased = progress < .5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      placePlane(eased * totalLength);
      trail.style.strokeDashoffset = String(totalLength * (1 - eased));
      if (progress < 1) frame = requestAnimationFrame(travel);
      else { frame = 0; window.clearInterval(sparkleInterval); placePlane(totalLength); land(); }
    };
    frame = requestAnimationFrame(travel);
  }

  handle.addEventListener('pointerdown', event => {
    if (launched || event.button !== 0) return;
    drag = true;
    dragStart = event.clientX - offset;
    dragDistance = 0;
    handle.setPointerCapture(event.pointerId);
    handle.style.transition = 'none';
  });
  handle.addEventListener('pointermove', event => {
    if (!drag || launched) return;
    const next = Math.max(0, Math.min(sliderTrack.clientWidth - handle.offsetWidth - 8, event.clientX - dragStart));
    dragDistance = Math.max(dragDistance, Math.abs(next - offset));
    updateSlider(next);
    if (Number(handle.getAttribute('aria-valuenow')) >= 98) launch();
  });
  const release = () => {
    if (!drag || launched) return;
    drag = false;
    handle.style.transition = 'transform .32s cubic-bezier(.23,1,.32,1)';
    if (dragDistance < 4) updateSlider(0);
    else updateSlider(0);
  };
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  handle.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); launch(); }
    if (event.key === 'ArrowRight') { event.preventDefault(); updateSlider(offset + 18); if (Number(handle.getAttribute('aria-valuenow')) >= 98) launch(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); updateSlider(offset - 18); }
  });

  return () => {
    cancelAnimationFrame(frame);
    window.clearInterval(sparkleInterval);
    pending.forEach(id => window.clearTimeout(id));
    pending.clear();
  };
}

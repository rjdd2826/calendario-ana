import './vela.css';

type VelaPhoto = { src: string; caption: string; position: string };
export type VelaOptions = {
  nombre?: string;
  firma?: string;
  lineas?: string[];
  deseos?: string[];
  photos?: string[];
  captions?: string[];
  positions?: string[];
  onComplete?: () => void;
};

const safePhotoPath = (path: string) => /^\/images\/day-08\/[a-z0-9-]+\.jpe?g$/i.test(path);
const safePosition = (value: string) => /^\d{1,3}%\s+\d{1,3}%$/.test(value) ? value : '50% 50%';

export function mountVela(host: HTMLElement, options: VelaOptions = {}): () => void {
  const nombre = options.nombre?.trim() || 'Ana';
  const firma = options.firma?.trim() || 'Ricardo';
  const lineas = options.lineas?.length ? options.lineas : ['Enciendo esta velita pensando en ti.'];
  const deseos = options.deseos?.length ? options.deseos : ['Que nunca se apague tu sonrisa.'];
  const id = `vela-${crypto.randomUUID().replaceAll('-', '')}`;
  const photos: VelaPhoto[] = (options.photos ?? []).flatMap((src, index) => {
    if (!safePhotoPath(src)) return [];
    return [{
      src,
      caption: options.captions?.[index]?.trim() || 'Un recuerdo nuestro ♡',
      position: safePosition(options.positions?.[index] ?? '50% 50%'),
    }];
  });

  host.innerHTML = `
    <div class="vela-wrap">
      <p class="vela-intro">Hoy encendemos una lucecita por nosotros. Tócala y descubre lo que guardé para ti. ♡</p>
      <button class="vela-scene" type="button" aria-label="Encender la velita para ${nombre}">
        <span class="vela-halo" aria-hidden="true"></span>
        <span class="vela-plato" aria-hidden="true"></span>
        <span class="vela-cuerpo" aria-hidden="true">
          <i class="vela-gota gota-one"></i><i class="vela-gota gota-two"></i><i class="vela-gota gota-three"></i>
          <i class="vela-luz"></i>
          <i class="vela-mecha"><i class="vela-llama"><svg viewBox="0 0 40 72" aria-hidden="true"><defs>
            <linearGradient id="${id}-outer" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff8a1f"/><stop offset=".6" stop-color="#ffb43a"/><stop offset="1" stop-color="#ffd86a" stop-opacity=".2"/></linearGradient>
            <linearGradient id="${id}-middle" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd24a"/><stop offset="1" stop-color="#fff3a8"/></linearGradient>
            <linearGradient id="${id}-core" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8fc7ff"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fffbe0"/></linearGradient>
          </defs><path class="flame-outer" fill="url(#${id}-outer)" d="M20 0C22 20 38 32 38 54A18 18 0 0 1 2 54C2 32 18 20 20 0Z"/><path class="flame-middle" fill="url(#${id}-middle)" d="M20 16C22 30 31 38 31 55A11 11 0 0 1 9 55C9 38 18 30 20 16Z"/><path class="flame-core" fill="url(#${id}-core)" d="M20 36C21 44 25 48 25 57A5 5 0 0 1 15 57C15 48 19 44 20 36Z"/></svg></i></i>
          <span class="vela-cap">mi deseo</span><span class="vela-nombre"></span><span class="vela-cor" aria-hidden="true">♡</span>
        </span>
      </button>
      <button class="vela-btn" type="button">Encender la velita <span aria-hidden="true">✦</span></button>
      <p class="vela-status" role="status" aria-live="polite">Una lucecita espera por ti.</p>

      <section class="vela-message" hidden>
        <h3>Una luz por ti</h3>
        <div class="vela-letter"></div>
      </section>
      <section class="vela-extra" hidden>
        ${photos.length ? '<h4 class="vela-sub">Nuestros recuerdos</h4><p class="vela-photo-note">Cada foto me guarda un pedacito de nosotros. Toca cualquiera para verla completa. ♡</p><div class="vela-fotos"></div>' : ''}
        <h4 class="vela-sub">Mis deseos para nosotros</h4><ul class="vela-deseos"></ul>
        <p class="vela-firma"></p>
      </section>
      <dialog class="vela-lb" aria-label="Recuerdo ampliado"><button type="button" class="vela-lb-close" aria-label="Cerrar foto">×</button><img alt=""><p></p></dialog>
    </div>`;

  const wrap = host.querySelector<HTMLElement>('.vela-wrap')!;
  const scene = wrap.querySelector<HTMLButtonElement>('.vela-scene')!;
  const button = wrap.querySelector<HTMLButtonElement>('.vela-btn')!;
  const status = wrap.querySelector<HTMLElement>('.vela-status')!;
  const message = wrap.querySelector<HTMLElement>('.vela-message')!;
  const extra = wrap.querySelector<HTMLElement>('.vela-extra')!;
  const lightbox = wrap.querySelector<HTMLDialogElement>('.vela-lb')!;
  const timers = new Set<number>();
  let sparkleTimer = 0;
  let observer: IntersectionObserver | undefined;
  let lit = false;

  wrap.querySelector<HTMLElement>('.vela-nombre')!.textContent = nombre;
  const letter = wrap.querySelector<HTMLElement>('.vela-letter')!;
  lineas.forEach((line, index) => {
    const paragraph = document.createElement('p');
    paragraph.className = `vela-reveal${index === lineas.length - 1 ? ' vela-last-line' : ''}`;
    paragraph.style.setProperty('--reveal-delay', `${Math.min(index, 8) * 115}ms`);
    paragraph.textContent = line;
    letter.appendChild(paragraph);
  });
  const wishList = wrap.querySelector<HTMLUListElement>('.vela-deseos')!;
  deseos.forEach((wish, index) => {
    const item = document.createElement('li');
    item.className = 'vela-reveal';
    item.style.setProperty('--reveal-delay', `${Math.min(index, 8) * 90}ms`);
    item.textContent = wish;
    wishList.appendChild(item);
  });
  const signature = wrap.querySelector<HTMLElement>('.vela-firma')!;
  signature.textContent = `Con todo mi cariño, ${firma} ♡`;
  signature.classList.add('vela-reveal');

  const photoGrid = wrap.querySelector<HTMLElement>('.vela-fotos');
  photos.forEach((photo, index) => {
    if (!photoGrid) return;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'vela-pol vela-reveal';
    card.style.setProperty('--photo-rotation', `${[-3, 2.5, 2, -2.5][index % 4]}deg`);
    card.style.setProperty('--reveal-delay', `${index % 2 * 100}ms`);
    card.setAttribute('aria-label', `Ver foto: ${photo.caption}`);
    const image = document.createElement('img');
    image.src = photo.src;
    image.alt = photo.caption;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.style.objectPosition = photo.position;
    image.onerror = () => card.remove();
    const caption = document.createElement('span');
    caption.className = 'vela-caption';
    caption.textContent = photo.caption;
    card.appendChild(image);
    card.appendChild(caption);
    card.addEventListener('click', () => {
      const large = lightbox.querySelector('img')!;
      large.src = photo.src;
      large.alt = photo.caption;
      lightbox.querySelector('p')!.textContent = photo.caption;
      if (!lightbox.open) lightbox.showModal();
    });
    photoGrid.appendChild(card);
  });

  const revealItems = () => {
    const items = Array.from(wrap.querySelectorAll<HTMLElement>('.vela-reveal'));
    if (!('IntersectionObserver' in window)) {
      items.forEach(item => item.classList.add('is-visible'));
      return;
    }
    observer?.disconnect();
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer?.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });
    items.forEach(item => observer!.observe(item));
  };

  const sparkle = (className: string, duration: number, distance: number) => {
    if (!wrap.isConnected || document.body.classList.contains('no-effects') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const specks = scene.querySelectorAll(`.${className}`);
    if (specks.length >= 5) specks[0].remove();
    const speck = document.createElement('i');
    speck.className = className;
    speck.style.marginLeft = `${Math.random() * 18 - 9}px`;
    speck.style.setProperty('--drift', `${Math.random() * distance * 2 - distance}px`);
    scene.appendChild(speck);
    const timer = window.setTimeout(() => { speck.remove(); timers.delete(timer); }, duration);
    timers.add(timer);
  };

  const light = () => {
    if (lit) return;
    lit = true;
    wrap.classList.add('is-lit');
    scene.disabled = true;
    scene.setAttribute('aria-label', `Velita encendida para ${nombre}`);
    button.disabled = true;
    button.innerHTML = 'La velita ya está encendida <span aria-hidden="true">♡</span>';
    status.textContent = `Una luz por ti, ${nombre}. ♡`;
    try { navigator.vibrate?.(28); } catch { /* Vibración no disponible en algunos celulares. */ }
    sparkleTimer = window.setInterval(() => sparkle('vela-chispa', 2600, 28), 720);
    const revealTimer = window.setTimeout(() => {
      message.hidden = false;
      message.classList.add('is-visible');
      revealItems();
    }, 650);
    timers.add(revealTimer);
    const extraTimer = window.setTimeout(() => {
      extra.hidden = false;
      extra.classList.add('is-visible');
      revealItems();
      const endingTimer = window.setTimeout(() => options.onComplete?.(), 1400);
      timers.add(endingTimer);
    }, 1250);
    timers.add(extraTimer);
  };

  button.addEventListener('click', light);
  scene.addEventListener('click', light);
  wrap.querySelector<HTMLButtonElement>('.vela-lb-close')!.addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });

  return () => {
    window.clearInterval(sparkleTimer);
    timers.forEach(timer => window.clearTimeout(timer));
    observer?.disconnect();
    if (lightbox.open) lightbox.close();
  };
}

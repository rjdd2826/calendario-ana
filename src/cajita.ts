import './cajita.css';

type MusicBoxOptions = {
  nombre?: string;
  audioUrl?: string;
  title?: string;
  caption?: string;
  reunion?: string;
};

const esc = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));

function reunionMessage(target: string): string {
  const match = target.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return 'Ya quiero volver a verte y darte ese abrazo que nos debemos. ♡';

  const [year, month, day] = match.slice(1).map(Number);
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const today = new Map(parts.map((part) => [part.type, part.value]));
  const start = Date.UTC(Number(today.get('year')), Number(today.get('month')) - 1, Number(today.get('day')));
  const end = Date.UTC(year, month - 1, day);
  const remaining = Math.round((end - start) / 86_400_000);
  if (remaining > 1) return `Faltan ${remaining} días para vernos el ${day} de diciembre. Ya quiero abrazarte, Ana. ♡`;
  if (remaining === 1) return 'Mañana, 19 de diciembre, por fin volvemos a vernos. Ya quiero abrazarte, Ana. ♡';
  if (remaining === 0) return 'Hoy, 19 de diciembre, por fin volvemos a vernos. Te guardo un abrazo enorme, Ana. ♡';
  return 'Ese abrazo del 19 ya se volvió un recuerdo bonito que quiero repetir contigo. ♡';
}

export function mountCajita(host: HTMLElement, options: MusicBoxOptions = {}): () => void {
  const nombre = options.nombre || 'Ana';
  const audioUrl = options.audioUrl?.startsWith('/') ? options.audioUrl : '/audio/dia-11-cajita.mp3';
  const reunion = reunionMessage(options.reunion || '2026-12-19');
  const dust = Array.from({ length: 15 }, (_, index) => {
    const x = 31 + ((index * 47) % 254);
    const y = 31 + ((index * 61) % 230);
    return `<circle class="caj-dust" cx="${x}" cy="${y}" r="${index % 3 === 0 ? 2 : 1.3}" style="--dust-delay:${(index % 7) * -0.7}s"/>`;
  }).join('');

  host.innerHTML = `
    <div class="day11-cajita">
      <header class="caj-copy">
        <span class="caj-eyebrow">un detalle para escuchar cerquita</span>
        <h2>${esc(options.title || 'Una cajita de música para ti')}</h2>
        <p>${esc(options.caption || 'Dale cuerda a la llave dorada y deja que esta melodía te acompañe. ♡')}</p>
      </header>
      <div class="caj-stage">
        <svg class="caj-svg" viewBox="0 0 320 300" aria-hidden="true">
          <defs>
            <linearGradient id="caj-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#69452e"/><stop offset=".48" stop-color="#37251d"/><stop offset="1" stop-color="#1d1514"/></linearGradient>
            <linearGradient id="caj-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c0"/><stop offset=".48" stop-color="#c9953c"/><stop offset="1" stop-color="#f4d58d"/></linearGradient>
            <radialGradient id="caj-vinyl"><stop offset="0" stop-color="#9a3151"/><stop offset=".74" stop-color="#51182e"/><stop offset="1" stop-color="#290d1c"/></radialGradient>
            <radialGradient id="caj-glow"><stop offset="0" stop-color="#fff0bd" stop-opacity=".65"/><stop offset="1" stop-color="#ffc85a" stop-opacity="0"/></radialGradient>
            <filter id="caj-shadow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          </defs>
          <rect x="12" y="12" width="296" height="276" rx="30" fill="url(#caj-wood)" stroke="url(#caj-gold)" stroke-width="3"/>
          <rect x="22" y="22" width="276" height="256" rx="22" fill="none" stroke="#f4d58d" stroke-opacity=".32"/>
          ${dust}
          <g class="caj-platter">
            <circle cx="160" cy="150" r="108" fill="url(#caj-gold)"/>
            <circle cx="160" cy="150" r="100" fill="url(#caj-vinyl)"/>
            <circle cx="160" cy="150" r="88" fill="none" stroke="#fff0c0" stroke-opacity=".15"/>
            <circle cx="160" cy="150" r="68" fill="none" stroke="#fff0c0" stroke-opacity=".13"/>
            <circle cx="160" cy="150" r="48" fill="none" stroke="#fff0c0" stroke-opacity=".13"/>
            <circle cx="160" cy="150" r="28" fill="none" stroke="#fff0c0" stroke-opacity=".13"/>
            <path d="M160 150 160 52A98 98 0 0 1 214 68Z" fill="#fff" fill-opacity=".1"/>
            <circle cx="160" cy="150" r="5" fill="#ffe9a8"/>
          </g>
          <circle class="caj-progress" cx="160" cy="150" r="104" fill="none" stroke="#fff3c4" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="653.5" stroke-dashoffset="653.5" transform="rotate(-90 160 150)"/>
          <g class="caj-tone tone-one"><path d="M160 150 C132 107 110 95 76 88" fill="none" stroke="#ffe9a8" stroke-width="1.6" stroke-linecap="round"/></g>
          <g class="caj-tone tone-two"><path d="M160 150 C185 188 211 203 250 210" fill="none" stroke="#ff9eb5" stroke-width="1.6" stroke-linecap="round"/></g>
          <g class="caj-note note-one"><path d="M0 12V-13L15-16V8" fill="none" stroke="#ffe9a8" stroke-width="3"/><ellipse cx="-4" cy="13" rx="5" ry="3.5" fill="#ffe9a8"/><ellipse cx="11" cy="8" rx="5" ry="3.5" fill="#ffe9a8"/></g>
          <g class="caj-note note-two"><text x="0" y="0" fill="#ff9eb5" font-size="24">♫</text></g>
          <g class="caj-heart"><path d="M0 7C-13-3-10-13-5-13C-2-13 0-11 0-9C0-11 2-13 5-13C10-13 13-3 0 7Z" fill="#ffe9a8" filter="url(#caj-shadow)"/></g>
          <g class="caj-key" data-caj-key role="button" tabindex="0" aria-label="Dar cuerda y reproducir la canción">
            <circle class="caj-key-aura" cx="0" cy="-6" r="26" fill="url(#caj-glow)"/>
            <circle class="caj-key-pulse" cx="0" cy="-6" r="14"/>
            <g class="caj-key-orbit"><text x="20" y="0">✦</text><text x="-24" y="-8">✧</text><text x="-4" y="-30">✦</text></g>
            <rect x="-3" y="-4" width="6" height="18" rx="2" fill="url(#caj-gold)"/>
            <g class="caj-key-wing"><ellipse cx="-11" cy="-8" rx="10" ry="7" fill="url(#caj-gold)"/><ellipse cx="11" cy="-8" rx="10" ry="7" fill="url(#caj-gold)"/></g>
            <circle cx="0" cy="-6" r="25" fill="transparent"/>
          </g>
          <text class="caj-key-label" x="268" y="205">dale cuerda</text>
        </svg>
      </div>
      <button class="caj-start" data-caj-key type="button"><span class="caj-start-icon" aria-hidden="true">↻</span><span data-caj-label>Dale cuerda</span></button>
      <p class="caj-status" data-caj-status role="status" aria-live="polite">Pulsa el botón dorado para escucharla. 🎵</p>
      <audio class="caj-audio" controls preload="metadata" playsinline src="${esc(audioUrl)}" aria-label="${esc(`Canción para ${nombre}`)}"></audio>
      <div class="caj-finale" data-caj-finale aria-live="polite" hidden>
        <span aria-hidden="true">✦　♡　✦</span>
        <p>${esc(reunion)}</p>
      </div>
    </div>`;

  const root = host.querySelector<HTMLElement>('.day11-cajita')!;
  const svg = root.querySelector<SVGSVGElement>('.caj-svg')!;
  const audio = root.querySelector<HTMLAudioElement>('.caj-audio')!;
  const key = root.querySelector<HTMLButtonElement>('[data-caj-key]')!;
  const keyLabel = root.querySelector<HTMLElement>('[data-caj-label]')!;
  const progress = root.querySelector<SVGCircleElement>('.caj-progress')!;
  const status = root.querySelector<HTMLElement>('[data-caj-status]')!;
  const finale = root.querySelector<HTMLElement>('[data-caj-finale]')!;
  let windTimer = 0;

  const play = async () => {
    if (audio.ended || !audio.paused) audio.currentTime = 0;
    svg.classList.add('is-winding');
    window.clearTimeout(windTimer);
    windTimer = window.setTimeout(() => svg.classList.remove('is-winding'), 720);
    status.textContent = 'La cajita está empezando a sonar… ♡';
    try {
      await audio.play();
    } catch {
      svg.classList.remove('is-winding');
      status.textContent = 'Toca reproducir en el control de audio para escuchar la canción.';
    }
  };

  const onPlay = () => {
    svg.classList.remove('is-winding', 'is-finished');
    root.classList.add('is-playing');
    finale.hidden = true;
    finale.classList.remove('is-visible');
    keyLabel.textContent = 'Reiniciar canción';
    status.textContent = 'La melodía ya está sonando. Quédate un ratito con ella. ♡';
  };
  const onPause = () => {
    if (audio.ended) return;
    root.classList.remove('is-playing');
    keyLabel.textContent = 'Seguir escuchando';
    status.textContent = 'La cajita quedó en pausa. Puedes seguir cuando quieras. ♡';
  };
  const onTimeUpdate = () => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const ratio = Math.min(1, audio.currentTime / audio.duration);
    progress.setAttribute('stroke-dashoffset', String(653.5 * (1 - ratio)));
  };
  const onEnded = () => {
    root.classList.remove('is-playing');
    svg.classList.add('is-finished');
    progress.setAttribute('stroke-dashoffset', '0');
    keyLabel.textContent = 'Volver a escuchar';
    status.textContent = 'La canción terminó, pero este pedacito de cariño se queda contigo. ♡';
    finale.hidden = false;
    requestAnimationFrame(() => finale.classList.add('is-visible'));
  };

  key.addEventListener('click', play);
  audio.addEventListener('play', onPlay);
  audio.addEventListener('pause', onPause);
  audio.addEventListener('timeupdate', onTimeUpdate);
  audio.addEventListener('ended', onEnded);

  return () => {
    window.clearTimeout(windTimer);
    key.removeEventListener('click', play);
    audio.removeEventListener('play', onPlay);
    audio.removeEventListener('pause', onPause);
    audio.removeEventListener('timeupdate', onTimeUpdate);
    audio.removeEventListener('ended', onEnded);
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  };
}

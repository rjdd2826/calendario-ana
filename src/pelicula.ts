import './pelicula.css';

const DURATION = 116;
const SCENES = [0, 6, 19, 33, 57, 74, 77.5, 108, DURATION];
const DEFAULT_PHOTOS = [1, 2, 3, 4].map(index => `/images/day-17/foto-${index}.jpg`);
const SUBTITLES: [number, number, string][] = [
  [6.6, 2.4, 'Ella en un lugar.'],
  [9.2, 2.2, 'Yo en otro.'],
  [11.6, 3.4, 'Y entre los dos, muchos kilómetros.'],
  [15.4, 3.2, 'Pero un día llegó un mensaje.'],
  [19.6, 4.6, 'Desde ese mensaje, no hemos parado.'],
  [26.4, 5.8, 'Y entre tantos, lo que más se repite es «te amo».'],
  [33.6, 5.4, 'El 5 de diciembre volvimos a vernos.'],
  [39.6, 5.4, 'Cuando estamos juntos, todo se calma.'],
  [45.6, 5.4, 'Casi ninguna foto salió bien enfocada.'],
  [51.6, 5, 'No importa. Estas son mis favoritas.'],
  [57.6, 2.6, 'Y lo que viene:'],
  [60.2, 3.2, 'una casita rosada.'],
  [63.6, 3.4, 'Un arbolito de Navidad armado entre los dos.'],
  [67.2, 3.2, 'Películas con cobija, abrazados.'],
  [70.6, 3.2, 'Llegar a casa, y que estés tú.'],
];
const CREDITS = [
  ['Villana', 'La distancia (pierde un poquito cada día)'],
  ['Efectos especiales', '81.489 mensajes'],
  ['Música', 'La canción que me dedicaste'],
  ['Dirección de fotografía', 'Nuestras fotos movidas'],
  ['Reparto de apoyo', 'Mi celular y tu paciencia'],
  ['Casting', 'Ya estaba decidido'],
  ['Duración', 'Toda la vida'],
  ['Basada en', 'Hechos reales'],
];
const CHORDS: Record<string, string[]> = {
  Am: ['A2', 'A3', 'C4', 'E4'],
  F: ['F2', 'A3', 'C4', 'F4'],
  C: ['C3', 'E3', 'G3', 'C4'],
  G: ['G2', 'B3', 'D4', 'G4'],
};
const MELODY: Record<string, [string, number, number][]> = {
  Am: [['E5', 0, 1.4], ['D5', 1.5, 0.6], ['C5', 2, 2]],
  F: [['C5', 0, 1.4], ['A4', 1.5, 0.6], ['C5', 2, 2]],
  C: [['E5', 0, 1.4], ['G5', 1.5, 0.6], ['E5', 2, 2]],
  G: [['D5', 0, 1.4], ['B4', 1.5, 0.6], ['D5', 2, 2]],
};

export type PeliculaOptions = {
  nombre?: string;
  firma?: string;
  dia?: number;
  fotos?: string[];
  onComplete?: () => void;
};

type Envelope = { element: SVGGElement; direction: number; progress: number; large: boolean };
type Heart = { x: number; y: number; speed: number; size: number; sway: number; alpha: number; color: string };

function safePhotoPath(path: string): boolean {
  return /^\/images\/day-17\/[a-z0-9._-]+\.(?:jpe?g|png|webp)$/i.test(path);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

function svgScene(id: string, sunrise = false): string {
  if (!sunrise) {
    return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="#081510"/><stop offset=".7" stop-color="#183a32"/><stop offset="1" stop-color="#6c4960"/></linearGradient>
        <radialGradient id="${id}-light"><stop stop-color="#f4d58d" stop-opacity=".85"/><stop offset="1" stop-color="#f4d58d" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="360" height="640" fill="url(#${id}-sky)"/>
      ${Array.from({ length: 42 }, (_, index) => {
        const x = (index * 83 + 17) % 360;
        const y = (index * 47 + 13) % 370;
        const radius = (index % 3 + 1) * 0.45;
        return `<circle class="movie-star" cx="${x}" cy="${y}" r="${radius}" style="animation-delay:-${index % 9 * 0.3}s"/>`;
      }).join('')}
      <circle cx="250" cy="130" r="80" fill="url(#${id}-light)"/><circle cx="250" cy="130" r="26" fill="#fff6d6"/>
      <path d="M0 470Q60 440 120 480T200 500T290 470T360 480V640H0Z" fill="#172b27"/>
      <path d="M0 500Q40 462 80 486V640H0ZM360 505Q320 466 270 490V640H360Z" fill="#10201d"/>
      <rect x="42" y="462" width="40" height="26" fill="#344940"/><path d="M36 463 62 442 88 463Z" fill="#263d34"/>
      <rect x="282" y="466" width="40" height="26" fill="#d58aae"/><path d="m276 467 26-21 26 21Z" fill="#e0668f"/>
      <circle cx="302" cy="478" r="22" fill="url(#${id}-light)"/><rect x="297" y="473" width="10" height="10" fill="#ffd27a"/>
      <g class="movie-envelopes"></g>
    </svg>`;
  }
  return `<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="#183a32"/><stop offset=".55" stop-color="#e891a4"/><stop offset="1" stop-color="#ffe3b0"/></linearGradient>
      <radialGradient id="${id}-sun"><stop stop-color="#fff3c4"/><stop offset=".5" stop-color="#ffd27a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}-window"><stop stop-color="#ffd27a" stop-opacity=".95"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="360" height="640" fill="#1f1546"/><rect class="movie-dawn" width="360" height="640" fill="url(#${id}-sky)"/>
    <g class="movie-sun"><circle cx="180" cy="400" r="90" fill="url(#${id}-sun)"/><circle cx="180" cy="400" r="38" fill="#fff3c4"/></g>
    <path d="M0 470Q90 430 180 462T360 450V640H0Z" fill="#6c5360"/><path d="M0 520Q110 480 200 510T360 495V640H0Z" fill="#4a3b42"/><path d="M0 575Q130 545 240 568T360 555V640H0Z" fill="#28352f"/>
    <rect x="110" y="420" width="140" height="84" fill="#f6a6c0"/><rect x="110" y="488" width="140" height="16" fill="#e48aa9"/>
    <path d="m94 424 86-74 86 74Z" fill="#e0668f"/><path d="m95 424 85-73 85 73" fill="none" stroke="#fff3f7" stroke-width="4"/>
    <g class="movie-windows"><circle cx="138" cy="454" r="28" fill="url(#${id}-window)"/><circle cx="222" cy="454" r="28" fill="url(#${id}-window)"/>
      <rect x="127" y="443" width="22" height="22" fill="#ffd27a"/><rect x="211" y="443" width="22" height="22" fill="#ffd27a"/>
      <path d="M138 443v22m-11-11h22m62-11v22m-11-11h22" stroke="#ad5b72" stroke-width="1.5"/>
    </g>
    <rect x="166" y="452" width="28" height="52" rx="14" fill="#b2507a"/>
    <path d="M65 436 46 470h38Zm0 16-23 36h46Zm0 18-27 38h54Z" fill="#28664a"/>
    <rect x="62" y="500" width="6" height="12" fill="#4a2c18"/>
  </svg>`;
}

export function mountPelicula(host: HTMLElement, options: PeliculaOptions = {}): () => void {
  const nombre = options.nombre?.trim() || 'Ana';
  const firma = options.firma?.trim() || 'Ricardo';
  const safeNombre = escapeHtml(nombre);
  const safeFirma = escapeHtml(firma);
  const dia = Number.isInteger(options.dia) && (options.dia ?? 0) > 0 ? options.dia! : 19;
  const fotos = Array.from({ length: 4 }, (_, index) => {
    const candidate = options.fotos?.[index];
    return candidate && safePhotoPath(candidate) ? candidate : DEFAULT_PHOTOS[index];
  });
  const id = `movie-${crypto.randomUUID().replaceAll('-', '')}`;

  host.innerHTML = `
    <section class="movie-wrap" aria-label="Película Nosotros">
      <p class="movie-heading">Una película para nosotros</p>
      <div class="movie-screen" role="group" aria-label="Película Nosotros. Toca la pantalla para pausar o continuar.">
        <div class="movie-scene movie-scene-title">
          <div class="movie-title-card"><small>${safeFirma.toLocaleUpperCase('es-CO')} PRESENTA</small><h2>NOSOTROS</h2><em>una historia real</em></div>
        </div>
        <div class="movie-scene movie-scene-homes">${svgScene(id)}</div>
        <div class="movie-scene movie-scene-messages"><canvas class="movie-hearts" width="360" height="640" aria-hidden="true"></canvas>
          <div class="movie-count"><b>0</b><span>mensajes en 38 días</span></div>
        </div>
        <div class="movie-scene movie-scene-photos"></div>
        <div class="movie-scene movie-scene-dawn">${svgScene(`${id}-dawn`, true)}</div>
        <div class="movie-scene movie-scene-thanks"><p>Gracias por ser la protagonista.</p></div>
        <div class="movie-scene movie-scene-credits"><div class="movie-credit-roll"><h3>NOSOTROS</h3></div></div>
        <div class="movie-scene movie-scene-finale"><div><h3>Fin del primer capítulo</h3><p>Segunda parte: ${dia} de diciembre</p><strong>Te amo, ${safeNombre}<br>— ${safeFirma}</strong></div></div>
        <div class="movie-subtitle" aria-live="polite"></div>
        <div class="movie-grain" aria-hidden="true"></div><div class="movie-vignette" aria-hidden="true"></div>
        <div class="movie-progress" role="progressbar" aria-label="Progreso de la película" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>
        <button class="movie-sound" type="button" aria-label="Silenciar música" aria-pressed="false">♫</button>
        <button class="movie-pause" type="button" aria-label="Pausar película" aria-pressed="false" hidden>Ⅱ</button>
        <div class="movie-poster">
          <div class="movie-poster-photo"></div><small>${safeFirma.toLocaleUpperCase('es-CO')} PRESENTA</small>
          <h2>NOSOTROS</h2><p>Una película de 2 minutos. Sube el volumen.</p>
          <button class="movie-play" type="button">▶ <span>Ver película</span></button>
        </div>
      </div>
      <p class="movie-hint" aria-live="polite">Dale play cuando estés lista. Puedes tocar la película para pausarla. ♡</p>
      <button class="movie-replay" type="button" hidden>↺ Ver otra vez</button>
      <p class="movie-status" role="status" aria-live="polite"></p>
    </section>`;

  const wrap = host.querySelector<HTMLElement>('.movie-wrap')!;
  const screen = wrap.querySelector<HTMLElement>('.movie-screen')!;
  const scenes = Array.from(wrap.querySelectorAll<HTMLElement>('.movie-scene'));
  const poster = wrap.querySelector<HTMLElement>('.movie-poster')!;
  const playButton = wrap.querySelector<HTMLButtonElement>('.movie-play')!;
  const pauseButton = wrap.querySelector<HTMLButtonElement>('.movie-pause')!;
  const soundButton = wrap.querySelector<HTMLButtonElement>('.movie-sound')!;
  const replayButton = wrap.querySelector<HTMLButtonElement>('.movie-replay')!;
  const subtitle = wrap.querySelector<HTMLElement>('.movie-subtitle')!;
  const progress = wrap.querySelector<HTMLElement>('.movie-progress')!;
  const progressFill = progress.querySelector<HTMLElement>('span')!;
  const count = wrap.querySelector<HTMLElement>('.movie-count b')!;
  const countLabel = wrap.querySelector<HTMLElement>('.movie-count span')!;
  const canvas = wrap.querySelector<HTMLCanvasElement>('.movie-hearts')!;
  const context = canvas.getContext('2d');
  const creditRoll = wrap.querySelector<HTMLElement>('.movie-credit-roll')!;
  const status = wrap.querySelector<HTMLElement>('.movie-status')!;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const envelopeGroup = wrap.querySelector<SVGGElement>('.movie-envelopes')!;
  const photos = Array.from({ length: 4 }, (_, index) => {
    const image = document.createElement('img');
    image.className = 'movie-photo';
    image.src = fotos[index];
    image.alt = `Un recuerdo de Ana y Ricardo, foto ${index + 1}`;
    image.decoding = 'async';
    image.loading = 'eager';
    wrap.querySelector('.movie-scene-photos')!.appendChild(image);
    return image;
  });
  const credits = [...CREDITS.slice(0, 2), ['Protagonista', nombre], ['Protagonista también', firma], ...CREDITS.slice(2)];
  credits.forEach(([label, value]) => {
    const row = document.createElement('p');
    const strong = document.createElement('strong');
    row.textContent = label;
    strong.textContent = value;
    row.appendChild(strong);
    creditRoll.appendChild(row);
  });
  wrap.querySelector<HTMLElement>('.movie-poster-photo')!.style.backgroundImage = `url("${fotos[0]}")`;
  progress.setAttribute('aria-valuenow', '0');

  const audioContextConstructor = window.AudioContext
    || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  let audio: AudioContext | undefined;
  let master: GainNode | undefined;
  let raf = 0;
  let time = 0;
  let lastFrame = 0;
  let playing = false;
  let finished = false;
  let soundOn = true;
  let activeScene = -1;
  let activeSubtitle = -1;
  let envelopeClock = 0;
  let creditSpeed = 0;
  let hearts: Heart[] = [];
  let envelopes: Envelope[] = [];
  let disposed = false;
  const onVisibilityChange = () => {
    if (!document.hidden || !playing) return;
    setPlaying(false);
    status.textContent = 'Película en pausa porque saliste de la página. Toca para continuar.';
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const stopAudio = () => {
    if (!audio) return;
    const closing = audio.close();
    void closing.catch(error => console.error('No se pudo cerrar el audio de la película.', error));
    audio = undefined;
    master = undefined;
  };

  const frequency = (note: string) => {
    const pitchClasses: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    return 440 * 2 ** ((pitchClasses[note[0]] + 12 * (Number(note.slice(1)) + 1) - 69) / 12);
  };

  const playNote = (note: string, start: number, peak: number, duration: number) => {
    if (!audio || !master) return;
    const base = frequency(note);
    [1, 2, 3, 4].forEach((multiple, index) => {
      const oscillator = audio!.createOscillator();
      const gain = audio!.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = base * multiple;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak * [1, 0.35, 0.13, 0.05][index], start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0006, start + duration / multiple + 0.15);
      oscillator.connect(gain);
      gain.connect(master!);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.3);
    });
  };

  const startMusic = (): boolean => {
    if (!audioContextConstructor) {
      status.textContent = 'Este navegador no tiene audio disponible; la película continuará sin música.';
      return false;
    }
    try {
      audio = new audioContextConstructor();
      master = audio.createGain();
      master.gain.value = soundOn ? 0.8 : 0;
      const compressor = audio.createDynamicsCompressor();
      const impulse = audio.createBuffer(2, audio.sampleRate * 2.8, audio.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const samples = impulse.getChannelData(channel);
        for (let index = 0; index < samples.length; index++) {
          samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length) ** 2.6;
        }
      }
      const reverb = audio.createConvolver();
      reverb.buffer = impulse;
      const wet = audio.createGain();
      wet.gain.value = 0.55;
      master.connect(compressor);
      master.connect(reverb);
      reverb.connect(wet);
      wet.connect(compressor);
      compressor.connect(audio.destination);

      const beat = 60 / 70;
      const bar = 4 * beat;
      const start = audio.currentTime + 0.2;
      const progression = ['Am', 'F', 'C', 'G'];
      const alternate = ['C', 'G', 'Am', 'F'];
      const outro = ['F', 'G', 'C', 'C'];
      for (let index = 0; index < 34; index++) {
        const chordName = index >= 30 ? outro[index - 30] : index >= 18 && index < 22
          ? alternate[index % 4] : progression[index % 4];
        const chord = CHORDS[chordName];
        const at = start + index * bar;
        const volume = index < 2 ? 0 : index < 6 ? 0.07 : index < 18 ? 0.1 : index < 22 ? 0.115 : index < 30 ? 0.075 : 0.05;
        const filter = audio.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 760;
        filter.connect(master);
        chord.slice(1).forEach(note => [-7, 7].forEach(detune => {
          const oscillator = audio!.createOscillator();
          const gain = audio!.createGain();
          oscillator.type = 'sawtooth';
          oscillator.frequency.value = frequency(note);
          oscillator.detune.value = detune;
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(index < 2 ? 0.01 : index < 6 ? 0.014 : index < 10 ? 0.02 : index < 18 ? 0.03 : index < 22 ? 0.036 : index < 30 ? 0.022 : 0.026, at + 1.6);
          const padVolume = index < 2 ? 0.01 : index < 6 ? 0.014 : index < 10 ? 0.02 : index < 18 ? 0.03 : index < 22 ? 0.036 : index < 30 ? 0.022 : 0.026;
          gain.gain.linearRampToValueAtTime(padVolume, at + bar - 0.4);
          gain.gain.linearRampToValueAtTime(0, at + bar + 1.4);
          oscillator.connect(gain);
          gain.connect(filter);
          oscillator.start(at);
          oscillator.stop(at + bar + 1.5);
        }));
        if (index >= 2) {
          const bass = audio.createOscillator();
          const gain = audio.createGain();
          bass.type = 'sine';
          bass.frequency.value = frequency(chord[0]);
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(index < 10 ? 0.2 : 0.28, at + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, at + bar * 0.95);
          bass.connect(gain);
          gain.connect(master);
          bass.start(at);
          bass.stop(at + bar + 0.1);
        }
        if (volume) {
          [1, 2, 3, 2, 1, 2, 3, 2].forEach((position, beatIndex) =>
            playNote(chord[position], at + beatIndex * beat / 2, volume, 1.8));
          if (index >= 10 && index < 30) {
            MELODY[chordName].forEach(([note, offset, duration]) =>
              playNote(note, at + offset * beat, index >= 18 && index < 22 ? 0.2 : 0.15, duration * beat + 1));
          }
        } else if (index < 2) {
          playNote(index ? 'A4' : 'E5', at + beat, 0.12, 3);
          playNote('C5', at + beat * 2.5, 0.1, 3);
        }
      }
      master.gain.setTargetAtTime(0, start + 108, 2.4);
      void audio.resume().catch(error => {
        console.error('No se pudo iniciar la música de la película.', error);
        status.textContent = 'La película continuará; no se pudo iniciar la música en este navegador.';
      });
      return true;
    } catch (error) {
      console.error('No se pudo preparar la música de la película.', error);
      stopAudio();
      status.textContent = 'La película continuará; no se pudo preparar la música.';
      return false;
    }
  };

  const setPlaying = (next: boolean) => {
    if (!next || finished || disposed) {
      playing = false;
      cancelAnimationFrame(raf);
      pauseButton.setAttribute('aria-label', 'Continuar película');
      pauseButton.setAttribute('aria-pressed', 'true');
      pauseButton.textContent = '▶';
      screen.classList.add('is-paused');
      if (audio?.state === 'running') void audio.suspend().catch(error => console.error('No se pudo pausar la música.', error));
      return;
    }
    playing = true;
    screen.classList.remove('is-paused');
    pauseButton.setAttribute('aria-label', 'Pausar película');
    pauseButton.setAttribute('aria-pressed', 'false');
    pauseButton.textContent = 'Ⅱ';
    if (audio?.state === 'suspended') void audio.resume().catch(error => {
      console.error('No se pudo reanudar la música.', error);
      status.textContent = 'La película continúa sin música.';
    });
    lastFrame = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const addEnvelope = (direction: number, large: boolean) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    element.innerHTML = `<circle r="${large ? 22 : 12}" fill="#f4d58d" opacity=".3"/>
      <rect x="-9" y="-6" width="18" height="12" rx="2" fill="#fff6e8"/>
      <path d="M-9 -6 0 1 9 -6" fill="none" stroke="#c9953c" stroke-width="1.2"/>`;
    if (large) element.classList.add('is-large');
    envelopeGroup.appendChild(element);
    envelopes.push({ element, direction, progress: 0, large });
  };

  const drawEnvelopes = (elapsed: number, delta: number) => {
    if (elapsed < 6 || elapsed >= 19) return;
    const local = elapsed - 6;
    const step = local > 9 ? 0.55 : 0.9;
    const nextClock = Math.floor(local / step);
    if (nextClock !== envelopeClock) {
      envelopeClock = nextClock;
      if (local < 8.8 || local > 9.2) addEnvelope(nextClock % 2 ? -1 : 1, false);
      if (local > 9.2 && local < 9.7) addEnvelope(1, true);
    }
    envelopes.forEach(envelope => {
      envelope.progress = Math.min(1, envelope.progress + delta / (envelope.large ? 4 : 3.2));
      const progressValue = envelope.progress;
      const startX = envelope.direction > 0 ? 64 : 298;
      const endX = envelope.direction > 0 ? 298 : 64;
      const controlY = envelope.large ? 170 : 230;
      const inverse = 1 - progressValue;
      const x = inverse ** 2 * startX + 2 * inverse * progressValue * 180 + progressValue ** 2 * endX;
      const y = inverse ** 2 * 478 + 2 * inverse * progressValue * controlY + progressValue ** 2 * 478;
      envelope.element.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${envelope.large ? 1.6 : 1})`);
      envelope.element.style.opacity = progressValue > 0.92 ? String((1 - progressValue) * 12) : '1';
      if (progressValue >= 1) envelope.element.remove();
    });
    envelopes = envelopes.filter(envelope => envelope.progress < 1);
  };

  const drawHearts = (elapsed: number, delta: number) => {
    context?.clearRect(0, 0, canvas.width, canvas.height);
    if (elapsed < 19 || elapsed >= 33) return;
    const local = elapsed - 19;
    const secondCounter = local > 7.6;
    countLabel.textContent = secondCounter ? 'veces escribimos «te amo»' : 'mensajes en 38 días';
    const total = secondCounter ? 1898 : 81489;
    const countProgress = Math.min(1, Math.max(0, (local - (secondCounter ? 7.8 : 0.6)) / (secondCounter ? 4.5 : 6.8)));
    count.textContent = Math.round(total * (1 - (1 - countProgress) ** 3)).toLocaleString('es-CO');
    if (!context) return;
    if (!reducedMotion) {
      const rate = secondCounter ? 2.4 : Math.min(3.2, 0.8 + local * 0.6);
      for (let index = 0; index < rate; index++) {
        if (Math.random() < 0.9) hearts.push({
          x: Math.random() * 360, y: 650, speed: 50 + Math.random() * 110,
          size: 8 + Math.random() * 14, sway: Math.random() * 6,
          alpha: 0.35 + Math.random() * 0.6, color: Math.random() < 0.3 ? '#ffe9a8' : '#ff9eb5',
        });
      }
    }
    hearts.forEach(heart => {
      heart.y -= heart.speed * delta;
      heart.sway += delta * 3;
      heart.x += Math.sin(heart.sway) * 0.5;
      context!.globalAlpha = heart.alpha * Math.min(1, heart.y / 120);
      context!.fillStyle = heart.color;
      context!.font = `${heart.size}px serif`;
      context!.fillText('♥', heart.x, heart.y);
    });
    context.globalAlpha = 1;
    hearts = hearts.filter(heart => heart.y > -20);
  };

  const render = (elapsed: number, delta: number) => {
    let sceneIndex = SCENES.findIndex((start, index) => elapsed >= start && elapsed < SCENES[index + 1]);
    if (elapsed >= DURATION) sceneIndex = scenes.length - 1;
    if (sceneIndex !== activeScene && sceneIndex >= 0) {
      activeScene = sceneIndex;
      scenes.forEach((scene, index) => scene.classList.toggle('is-active', index === sceneIndex));
    }
    const subtitleIndex = SUBTITLES.findIndex(([start, duration]) => elapsed >= start && elapsed < start + duration);
    if (subtitleIndex !== activeSubtitle) {
      activeSubtitle = subtitleIndex;
      subtitle.textContent = subtitleIndex >= 0 ? SUBTITLES[subtitleIndex][2] : '';
      subtitle.classList.toggle('is-visible', subtitleIndex >= 0);
    }
    progressFill.style.width = `${Math.min(100, elapsed / DURATION * 100)}%`;
    progress.setAttribute('aria-valuenow', String(Math.round(Math.min(100, elapsed / DURATION * 100))));
    drawEnvelopes(elapsed, delta);
    drawHearts(elapsed, delta);
    if (elapsed >= 33 && elapsed < 57) {
      const photoIndex = Math.min(3, Math.floor((elapsed - 33) / 6));
      photos.forEach((photo, index) => photo.classList.toggle('is-current', index === photoIndex));
    }
    if (elapsed >= 57 && elapsed < 74) {
      const progressValue = Math.min(1, (elapsed - 57) / 12);
      wrap.querySelector<HTMLElement>('.movie-sun')!.style.transform = `translateY(${120 - 130 * progressValue}px)`;
      wrap.querySelector<HTMLElement>('.movie-dawn')!.style.opacity = String(progressValue);
    }
    if (elapsed >= 77.5 && elapsed < 108) {
      const screenHeight = screen.clientHeight || 640;
      if (!creditSpeed) creditSpeed = (creditRoll.scrollHeight + screenHeight) / (108 - 77.5 - 0.5);
      creditRoll.style.transform = `translateY(${screenHeight - creditSpeed * (elapsed - 77.5)}px)`;
    }
  };

  const finish = () => {
    finished = true;
    setPlaying(false);
    pauseButton.hidden = true;
    replayButton.hidden = false;
    wrap.querySelector<HTMLElement>('.movie-hint')!.textContent = 'Si quieres, puedes volver a verla. ♡';
    options.onComplete?.();
  };

  function frame(now: number): void {
    if (!playing || disposed) return;
    const delta = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    time += delta;
    render(time, delta);
    if (time >= DURATION + 4) finish();
    else raf = requestAnimationFrame(frame);
  }

  const start = () => {
    if (playing || finished || disposed) return;
    const musicStarted = Boolean(audio) || startMusic();
    poster.hidden = true;
    if (time === 0) {
      activeScene = -1;
      render(0, 0);
    }
    pauseButton.hidden = false;
    playButton.blur();
    setPlaying(true);
    status.textContent = musicStarted ? 'La película empezó.' : 'La película empezó sin música.';
  };

  const toggle = () => {
    if (!time && !finished) {
      start();
      return;
    }
    setPlaying(!playing);
    status.textContent = playing ? 'La película continúa.' : 'Película en pausa.';
  };

  const reset = () => {
    cancelAnimationFrame(raf);
    stopAudio();
    time = 0;
    lastFrame = 0;
    playing = false;
    finished = false;
    activeScene = -1;
    activeSubtitle = -1;
    envelopeClock = 0;
    creditSpeed = 0;
    envelopes.forEach(envelope => envelope.element.remove());
    envelopes = [];
    hearts = [];
    photos.forEach(photo => photo.classList.remove('is-current'));
    scenes.forEach(scene => scene.classList.remove('is-active'));
    wrap.querySelector<HTMLElement>('.movie-sun')!.style.transform = '';
    wrap.querySelector<HTMLElement>('.movie-dawn')!.style.opacity = '';
    creditRoll.style.transform = '';
    subtitle.textContent = '';
    subtitle.classList.remove('is-visible');
    progressFill.style.width = '0%';
    progress.setAttribute('aria-valuenow', '0');
    count.textContent = '0';
    countLabel.textContent = 'mensajes en 38 días';
    poster.hidden = false;
    pauseButton.hidden = true;
    replayButton.hidden = true;
    screen.classList.remove('is-paused');
    wrap.querySelector<HTMLElement>('.movie-hint')!.textContent = 'Dale play cuando estés lista. Puedes tocar la película para pausarla. ♡';
  };

  playButton.addEventListener('click', start);
  replayButton.addEventListener('click', reset);
  pauseButton.addEventListener('click', toggle);
  screen.addEventListener('click', event => {
    if ((event.target as HTMLElement).closest('button') || poster.contains(event.target as Node)) return;
    if (time > 0 && !finished) toggle();
  });
  soundButton.addEventListener('click', () => {
    soundOn = !soundOn;
    soundButton.classList.toggle('is-muted', !soundOn);
    soundButton.setAttribute('aria-pressed', String(!soundOn));
    soundButton.setAttribute('aria-label', soundOn ? 'Silenciar música' : 'Activar música');
    soundButton.textContent = soundOn ? '♫' : '♪';
    if (master && audio) master.gain.setTargetAtTime(soundOn ? 0.8 : 0, audio.currentTime, 0.15);
    else if (soundOn && !audioContextConstructor) status.textContent = 'Este navegador no tiene audio disponible; la película continuará sin música.';
  });
  return () => {
    disposed = true;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    cancelAnimationFrame(raf);
    stopAudio();
    host.replaceChildren();
  };
}

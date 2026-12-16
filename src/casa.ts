import './casa.css';

export type CasaSavedData = {
  houseName: string;
  wish: string;
  selections: Record<string, number>;
};

export type CasaOptions = {
  nombre?: string;
  firma?: string;
  fotos?: string[];
  preview?: boolean;
  saved?: unknown;
  save?: (value: CasaSavedData) => Promise<void>;
  onComplete?: () => void;
};

type OptionChoice = readonly [label: string, color?: string, extra?: string];
type FieldDef = { id: string; n: string; css?: string; css2?: string; o: readonly OptionChoice[] };
type TabDef = { t: string; k: readonly FieldDef[] };

const DEFAULT_FOTOS = [
  '/images/day-14/foto-1.jpg',
  '/images/day-14/foto-2.jpg',
  '/images/day-14/foto-3.jpg',
  '/images/day-14/foto-4.jpg',
];

const safePhoto = (path: string) => /^\/images\/day-14\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/i.test(path);

const TABS: readonly TabDef[] = [
  {
    t: '🏡 Afuera',
    k: [
      { id: 'fachada', n: 'Color de la casita', css: '--fachada', css2: '--borde', o: [
        ['Rosa pastel', '#ffeef3', '#f6a6c0'],
        ['Rosa algodón', '#ffd8e7', '#ea7ca2'],
        ['Crema cálido', '#fff5e4', '#eeb5c6'],
        ['Lavanda suave', '#f2e9ff', '#cda0df'],
        ['Menta rosada', '#eaf7f0', '#f29fb8'],
      ] },
      { id: 'techo', n: 'Techo', css: '--techo1', css2: '--techo2', o: [
        ['Rosa cereza', '#ef7ba0', '#d9507f'],
        ['Vino romántico', '#b84467', '#842544'],
        ['Terracota', '#e68b71', '#c45d44'],
        ['Verde pino', '#5b9479', '#376953'],
      ] },
      { id: 'puerta', n: 'Puerta', css: '--puerta', o: [
        ['Rosa fuerte', '#d6336c'],
        ['Blanca', '#f7f1ea'],
        ['Verde salvia', '#5f9e80'],
        ['Azul cielo', '#6c8fd6'],
        ['Madera miel', '#b77c48'],
      ] },
      { id: 'luces', n: 'Luces navideñas', o: [
        ['Multicolor ✨'], ['Doradas 🌟'], ['Rosadas 💕'], ['Sin luces'],
      ] },
      { id: 'humo', n: 'Chimenea', o: [['🔥 Con humito'], ['Apagada']] },
      { id: 'masc', n: 'Mascota', o: [
        ['🐶 Perrito'], ['🐱 Gatito'], ['🐰 Conejito'], ['🐶🐱 Los dos'], ['Ninguna'],
      ] },
      { id: 'jardin', n: 'Jardín de la entrada', o: [
        ['🌸 Florecitas'], ['🎄 Pinito navideño'], ['🪑 Banquita'],
      ] },
    ],
  },
  {
    t: '🛋️ Sala',
    k: [
      { id: 'paredSala', n: 'Pared de la sala', css: '--paredSala', o: [
        ['Rosa nube', '#ffeef3'], ['Crema cálido', '#fff6e6'], ['Salvia suave', '#e4f1e6'], ['Durazno', '#ffebd9'],
      ] },
      { id: 'sofa', n: 'Sofá', css: '--sofa', o: [
        ['Rosado', '#f4a0b8'], ['Crema', '#efe2c9'], ['Verde salvia', '#9fbf9d'], ['Azul cielo', '#9db7e6'], ['Vino', '#a83a5a'],
      ] },
      { id: 'tapete', n: 'Tapete', css: '--tapete', o: [
        ['Rosado claro', '#ffd0dc'], ['Crema', '#f3e6cf'], ['Verde', '#cfe3cf'], ['Dorado suave', '#f5dfa9'],
      ] },
      { id: 'cuadro', n: 'Cuadro de la pared', o: [
        ['📸 Foto 1'], ['📸 Foto 2'], ['📸 Foto 3'], ['📸 Foto 4'], ['💗 Un corazón'], ['🌸 Flores'],
      ] },
      { id: 'rinconSala', n: 'Rincón de la sala', o: [
        ['🪔 Lámpara cálida'], ['🔥 Chimenea'], ['🎄 Arbolito y regalos'],
      ] },
    ],
  },
  {
    t: '🍳 Cocina',
    k: [
      { id: 'pared', n: 'Color de la pared', css: '--pared', o: [
        ['Crema', '#fff1e0'], ['Menta', '#dff3e8'], ['Rosa pálido', '#ffe3ec'], ['Mantequilla', '#fff5cc'],
      ] },
      { id: 'gabinete', n: 'Gabinetes', css: '--gabinete', o: [
        ['Blancos', '#ffffff'], ['Rosa pastel', '#ffd4e2'], ['Madera miel', '#e2b98b'], ['Verde menta', '#cbe6d4'],
      ] },
      { id: 'cortina', n: 'Cortinas', css: '--cortina', o: [
        ['Blancas', '#ffffff'], ['Rosadas', '#ffc4d6'], ['Amarillas', '#ffe9a0'], ['Lila', '#e2ccf7'],
      ] },
      { id: 'flores', n: 'Flores de la mesa', o: [
        ['🌹 Rosas'], ['🌷 Tulipanes'], ['🌻 Girasoles'], ['💐 Ramo mixto'], ['Ninguna'],
      ] },
      { id: 'antojo', n: 'En la mesa', o: [
        ['☕ Dos cafecitos'], ['🍰 Pastelito'], ['🥐 Desayuno'], ['🍓 Fresas'],
      ] },
    ],
  },
  {
    t: '🎬 Cinecito',
    k: [
      { id: 'paredCine', n: 'Pared del cinecito', css: '--paredCine', o: [
        ['Morado noche', '#4f3a68'], ['Azul medianoche', '#283a66'], ['Vino acogedor', '#5c283e'], ['Gris cálido', '#4b4856'],
      ] },
      { id: 'pantalla', n: '¿Qué vemos?', o: [
        ['💕 Peli romántica'], ['🌌 Estrellas'], ['📺 Nuestra serie'], ['🎮 Jugar juntos'],
      ] },
      { id: 'puff', n: 'Sofá de películas', css: '--puff', o: [
        ['Rosado', '#f4a0b8'], ['Vino', '#a83a5a'], ['Azul', '#7f9be0'], ['Crema', '#efe2c9'],
      ] },
      { id: 'cobija', n: 'Cobija', css: '--cobija', o: [
        ['Rosada', '#ffc2d6'], ['Gris', '#c9c9d2'], ['Blanca', '#fffaf0'], ['Dorada', '#f5dc99'],
      ] },
      { id: 'snack', n: 'Snack', o: [
        ['🍿 Crispetas'], ['🍕 Pizza'], ['🍫 Chocolates'], ['Sin snack'],
      ] },
    ],
  },
  {
    t: '📚 Rincón',
    k: [
      { id: 'paredRincon', n: 'Pared del rincón', css: '--paredRincon', o: [
        ['Crema cálido', '#fdf0dc'], ['Rosa suave', '#fce3ec'], ['Azul cielo', '#e3f0fb'], ['Menta claro', '#e2f3ea'],
      ] },
      { id: 'butaca', n: 'Butaca', css: '--butaca', o: [
        ['Rosada', '#f4a0b8'], ['Crema', '#efe2c9'], ['Verde', '#9fbf9d'], ['Mostaza', '#e8be6b'],
      ] },
      { id: 'libros', n: 'Repisa', o: [
        ['📚 Libros'], ['🪴 Plantas'], ['🕯️ Velitas'], ['✨ Mixta'],
      ] },
      { id: 'pel', n: 'Compañero del sillón', o: [
        ['🧸 Osito grande'], ['🐰 Conejito'], ['💗 Cojín corazón'], ['Ninguno'],
      ] },
      { id: 'hobby', n: 'Detalle especial', o: [
        ['🎸 Guitarra'], ['📻 Tocadiscos'], ['🧶 Canasta'], ['Ninguno'],
      ] },
    ],
  },
  {
    t: '✨ Cielo',
    k: [
      { id: 'hora', n: 'Momento del día', o: [
        ['☀️ Mañana rosada'], ['🌅 Atardecer'], ['🌙 Noche estrellada'],
      ] },
      { id: 'clima', n: 'Magia en el cielo', o: [
        ['✨ Despejado'], ['❄️ Nieve suave'], ['🪄 Luciérnagas'],
      ] },
      { id: 'buzon', n: 'Buzón de la entrada', css: '--buzon', o: [
        ['💌 Rosado', '#ff9eb5'], ['🤍 Blanco', '#f7f1ea'], ['🪵 Madera', '#c89a6a'],
      ] },
    ],
  },
];

const PRESETS: readonly { label: string; apply: Record<string, number> }[] = [
  {
    label: '🌸 Casita rosada',
    apply: {
      fachada: 0, techo: 0, puerta: 0, luces: 2, humo: 0, masc: 0, jardin: 0,
      paredSala: 0, sofa: 0, tapete: 0, cuadro: 0, rinconSala: 0,
      pared: 2, gabinete: 1, cortina: 1, flores: 0, antojo: 0,
      paredCine: 0, pantalla: 0, puff: 0, cobija: 0, snack: 0,
      paredRincon: 1, butaca: 0, libros: 3, pel: 0, hobby: 0,
      hora: 0, clima: 0, buzon: 0,
    },
  },
  {
    label: '🎄 Navidad juntos',
    apply: {
      fachada: 2, techo: 3, puerta: 1, luces: 0, humo: 0, masc: 3, jardin: 1,
      paredSala: 1, sofa: 4, tapete: 1, cuadro: 1, rinconSala: 2,
      pared: 0, gabinete: 2, cortina: 0, flores: 3, antojo: 1,
      paredCine: 2, pantalla: 0, puff: 1, cobija: 2, snack: 2,
      paredRincon: 0, butaca: 1, libros: 2, pel: 0, hobby: 2,
      hora: 2, clima: 1, buzon: 1,
    },
  },
  {
    label: '🌙 Noche de peli',
    apply: {
      fachada: 3, techo: 1, puerta: 3, luces: 1, humo: 0, masc: 1, jardin: 2,
      paredSala: 2, sofa: 2, tapete: 3, cuadro: 2, rinconSala: 1,
      pared: 1, gabinete: 0, cortina: 2, flores: 1, antojo: 3,
      paredCine: 1, pantalla: 1, puff: 2, cobija: 3, snack: 0,
      paredRincon: 2, butaca: 3, libros: 0, pel: 1, hobby: 1,
      hora: 2, clima: 2, buzon: 0,
    },
  },
];

export const CASA_FIELD_LABELS: Record<string, { label: string; options: string[] }> = Object.fromEntries(
  TABS.flatMap((tab) => tab.k.map((field) => [field.id, { label: field.n, options: field.o.map((op) => op[0]) }]))
);

function buildSvg(fotos: string[]): string {
  const cols = ['#ff5f7e', '#ffd27a', '#6fe3b0', '#7fb2ff'];
  const lightsFor = (mode: number) => {
    let out = '';
    for (let a = 0; a <= 9; a++) {
      const u = a / 9;
      const c1 = mode === 1 ? '#ffd87a' : mode === 2 ? '#ff9ec4' : cols[a % 4];
      const c2 = mode === 1 ? '#ffe8a8' : mode === 2 ? '#ffc4dd' : cols[(a + 2) % 4];
      out += `<circle class="cas-tw" cx="${(32 + 148 * u).toFixed(0)}" cy="${(158 - 90 * u).toFixed(0)}" r="2.7" fill="${c1}" style="animation-delay:${(a * 0.2).toFixed(1)}s"/>`;
      out += `<circle class="cas-tw" cx="${(180 + 148 * u).toFixed(0)}" cy="${(68 + 90 * u).toFixed(0)}" r="2.7" fill="${c2}" style="animation-delay:${(a * 0.2 + 0.1).toFixed(1)}s"/>`;
    }
    return out;
  };

  let stars = '';
  for (let s = 0; s < 22; s++) {
    const cx = 14 + ((s * 53) % 332);
    const cy = 10 + ((s * 37) % 108);
    const r = (0.7 + (s % 3) * 0.45).toFixed(1);
    stars += `<circle class="cas-tw" cx="${cx}" cy="${cy}" r="${r}" fill="#fff8de" style="animation-delay:${((s % 7) * 0.35).toFixed(2)}s"/>`;
  }

  let snow = '';
  for (let s = 0; s < 16; s++) {
    const cx = 18 + ((s * 43) % 324);
    const delay = ((s * 0.45) % 4.5).toFixed(2);
    const dur = (3.6 + (s % 4) * 0.8).toFixed(1);
    snow += `<circle class="cas-snow" cx="${cx}" cy="0" r="${(1.5 + (s % 3) * 0.6).toFixed(1)}" fill="#fff" style="animation-duration:${dur}s;animation-delay:-${delay}s"/>`;
  }

  let fireflies = '';
  for (let s = 0; s < 12; s++) {
    const cx = 24 + ((s * 61) % 312);
    const cy = 40 + ((s * 47) % 290);
    const delay = ((s * 0.4) % 3).toFixed(2);
    fireflies += `<circle class="cas-ff" cx="${cx}" cy="${cy}" r="${(1.8 + (s % 2) * 0.8).toFixed(1)}" fill="#ffe89c" style="animation-delay:-${delay}s"/>`;
  }

  const photoLayers = [0, 1, 2, 3].map((idx) => {
    const src = fotos[idx] || DEFAULT_FOTOS[idx];
    return `<g class="cas-v cas-cuadro${idx}" data-photo-idx="${idx}" style="cursor:pointer"><image href="${src}" x="92" y="269" width="38" height="29" preserveAspectRatio="xMidYMid slice" clip-path="url(#ccu)"/></g>`;
  }).join('');

  const visPairs = [
    'luces:4', 'humo:2', 'masc:5', 'jardin:3',
    'cuadro:6', 'rinconSala:3',
    'flores:5', 'antojo:4',
    'pantalla:4', 'snack:4',
    'libros:4', 'pel:4', 'hobby:4',
    'clima:3',
  ];
  const visCss = visPairs.map((p) => {
    const [name, count] = p.split(':');
    return Array.from({ length: Number(count) }, (_, i) => `svg[data-${name}="${i}"] .cas-${name}${i}`).join(',');
  }).join(',') + ',svg[data-cuadro="0"] .cas-photo-hit,svg[data-cuadro="1"] .cas-photo-hit,svg[data-cuadro="2"] .cas-photo-hit,svg[data-cuadro="3"] .cas-photo-hit{display:inline}';

  return `<svg class="cas-svg" viewBox="0 0 360 392" xmlns="http://www.w3.org/2000/svg"
    data-hora="0" data-clima="0" data-luces="0" data-humo="0" data-masc="0" data-jardin="0"
    data-cuadro="0" data-rinconSala="0" data-flores="0" data-antojo="0" data-pantalla="0"
    data-snack="0" data-libros="0" data-pel="0" data-hobby="0"
    style="--fachada:#ffeef3;--borde:#f6a6c0;--techo1:#ef7ba0;--techo2:#d9507f;--puerta:#d6336c;--paredSala:#ffeef3;--sofa:#f4a0b8;--tapete:#ffd0dc;--pared:#fff1e0;--gabinete:#ffffff;--cortina:#ffffff;--paredCine:#4f3a68;--puff:#f4a0b8;--cobija:#ffc2d6;--paredRincon:#fdf0dc;--butaca:#f4a0b8;--buzon:#ff9eb5">
    <style>
      .cas-v{display:none}${visCss}
      .cas-dy,.cas-sn,.cas-nd,.cas-win-sky{transition:opacity 1s ease}
      .cas-sn,.cas-nd{opacity:0}
      svg[data-hora="1"] .cas-sn{opacity:1}
      svg[data-hora="1"] .cas-dy{opacity:0}
      svg[data-hora="2"] .cas-nd{opacity:1}
      svg[data-hora="2"] .cas-dy{opacity:0}
      .cas-tw{animation:cas-tw 2.2s ease-in-out infinite}
      @keyframes cas-tw{50%{opacity:.28}}
      .cas-smoke{animation:cas-smoke 3.4s ease-out infinite}
      @keyframes cas-smoke{0%{opacity:.75;transform:translate(0,0) scale(.7)}100%{opacity:0;transform:translate(10px,-32px) scale(1.6)}}
      .cas-flame{transform-origin:165px 338px;animation:cas-flame 1.1s ease-in-out infinite alternate}
      @keyframes cas-flame{0%{transform:scaleY(.92) skewX(-2deg)}100%{transform:scaleY(1.1) skewX(3deg)}}
      .cas-snow{animation:cas-snow linear infinite}
      @keyframes cas-snow{0%{transform:translateY(-10px);opacity:0}12%{opacity:.85}85%{opacity:.85}100%{transform:translateY(385px);opacity:0}}
      .cas-ff{animation:cas-ff 3.4s ease-in-out infinite}
      @keyframes cas-ff{0%,100%{opacity:.15;transform:translate(0,0)}50%{opacity:.95;transform:translate(6px,-10px)}}
      .cas-hl{fill:rgba(255,255,255,0);stroke:#fff;stroke-width:2.5;stroke-dasharray:6 5;opacity:0;cursor:pointer;transition:opacity .25s}
      .cas-hl:hover{opacity:.45}
      .cas-hl.on{opacity:.9;animation:cas-hb 1.4s ease-in-out infinite}
      @keyframes cas-hb{50%{opacity:.32}}
    </style>
    <defs>
      <linearGradient id="cdy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd3e2"/><stop offset="1" stop-color="#fff6ee"/></linearGradient>
      <linearGradient id="csn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f28c88"/><stop offset=".52" stop-color="#ffc39a"/><stop offset="1" stop-color="#ffe7c7"/></linearGradient>
      <linearGradient id="cnt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#172356"/><stop offset="1" stop-color="#4e4082"/></linearGradient>
      <radialGradient id="cgl"><stop offset="0" stop-color="#fff0b8" stop-opacity=".95"/><stop offset="1" stop-color="#ffc85a" stop-opacity="0"/></radialGradient>
      <linearGradient id="crf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--techo1)"/><stop offset="1" stop-color="var(--techo2)"/></linearGradient>
      <clipPath id="ccu"><rect x="92" y="269" width="38" height="29" rx="2"/></clipPath>
    </defs>

    <!-- Cielo -->
    <rect width="360" height="392" fill="url(#cdy)"/>
    <rect class="cas-sn" width="360" height="392" fill="url(#csn)"/>
    <rect class="cas-nd" width="360" height="392" fill="url(#cnt)"/>
    <g class="cas-nd">${stars}</g>
    <g class="cas-dy" opacity=".65" fill="#fff">
      <ellipse cx="78" cy="48" rx="26" ry="11"/><ellipse cx="94" cy="44" rx="18" ry="11"/>
      <ellipse cx="222" cy="36" rx="22" ry="9"/><ellipse cx="236" cy="33" rx="14" ry="8"/>
    </g>
    <circle class="cas-dy" cx="312" cy="52" r="21" fill="#ffe28a"/>
    <circle class="cas-sn" cx="312" cy="84" r="24" fill="#ffd27d" opacity=".9"/>
    <g class="cas-nd"><circle cx="312" cy="52" r="26" fill="url(#cgl)" opacity=".45"/><circle cx="312" cy="52" r="16" fill="#fff6d6"/><circle cx="318" cy="48" r="13" fill="#1c275d"/></g>

    <!-- Jardín fondo -->
    <path d="M0 342Q90 316 180 334T360 326V392H0Z" fill="#cfe9c0"/>

    <!-- Chimenea + humito -->
    <g class="cas-v cas-humo0" fill="#fff" opacity=".8">
      <circle class="cas-smoke" cx="260" cy="68" r="6" style="animation-delay:0s"/>
      <circle class="cas-smoke" cx="265" cy="58" r="8" style="animation-delay:1.1s"/>
      <circle class="cas-smoke" cx="260" cy="50" r="10" style="animation-delay:2.2s"/>
    </g>
    <rect x="250" y="82" width="20" height="44" fill="#d97a9b"/><rect x="246" y="78" width="28" height="7" rx="2" fill="#f3b4c9"/>

    <!-- Techo -->
    <polygon points="32,158 180,68 328,158" fill="url(#crf)"/>
    <polygon points="32,158 180,68 328,158" fill="none" stroke="rgba(255,255,255,.32)" stroke-width="2"/>

    <!-- Paredes de los 4 cuartos -->
    <rect x="54" y="156" width="252" height="196" fill="var(--fachada)"/>
    <rect x="56" y="158" width="124" height="92" style="fill:var(--paredRincon)"/>
    <rect x="184" y="158" width="120" height="92" style="fill:var(--paredCine)"/>
    <rect x="56" y="256" width="124" height="92" style="fill:var(--paredSala)"/>
    <rect x="184" y="256" width="120" height="92" style="fill:var(--pared)"/>
    <!-- Pisos -->
    <rect x="56" y="242" width="124" height="8" fill="#c89a6a"/>
    <rect x="184" y="242" width="120" height="8" fill="#8a6a8e"/>
    <rect x="56" y="342" width="124" height="8" fill="#c89a6a"/>
    <rect x="184" y="342" width="120" height="8" fill="#d9b48a"/>

    <!-- SALA (bottom-left) -->
    <ellipse cx="118" cy="346" rx="46" ry="5" style="fill:var(--tapete)"/>
    <g stroke="rgba(0,0,0,.14)">
      <rect x="86" y="308" width="54" height="25" rx="9" style="fill:var(--sofa)"/>
      <rect x="80" y="325" width="66" height="16" rx="7" style="fill:var(--sofa)"/>
      <rect x="76" y="316" width="12" height="25" rx="6" style="fill:var(--sofa)"/>
      <rect x="138" y="316" width="12" height="25" rx="6" style="fill:var(--sofa)"/>
    </g>
    <rect x="92" y="315" width="12" height="11" rx="3" fill="#fff5e9" transform="rotate(-8 98 320)"/>
    <rect x="122" y="315" width="12" height="11" rx="3" fill="#ffd9e5" transform="rotate(8 128 320)"/>
    <!-- Cuadro -->
    <rect x="90" y="267" width="42" height="33" rx="2" fill="#fff" stroke="#c9953c" stroke-width="2.5"/>
    ${photoLayers}
    <path class="cas-v cas-cuadro4" d="M111 294C97 285 97 274 103 274C107 274 111 277 111 280C111 277 115 274 119 274C125 274 125 285 111 294Z" fill="#e0457a"/>
    <g class="cas-v cas-cuadro5"><circle cx="102" cy="282" r="5" fill="#ff9eb5"/><circle cx="112" cy="278" r="5" fill="#ffd27a"/><circle cx="120" cy="284" r="5" fill="#ff9eb5"/><path d="M102 287v8M112 283v12M120 289v6" stroke="#5f9e80" stroke-width="1.5"/></g>
    <!-- Rincón de sala -->
    <g class="cas-v cas-rinconSala0"><line x1="166" y1="296" x2="166" y2="342" stroke="#8a6a4a" stroke-width="2.5"/><polygon points="157,280 175,280 171,298 161,298" fill="#ffe6a8"/></g>
    <g class="cas-v cas-rinconSala1">
      <rect x="152" y="312" width="26" height="30" rx="3" fill="#c98574" stroke="#995b4b" stroke-width="1.5"/>
      <rect x="150" y="309" width="30" height="5" rx="2" fill="#e7c6a5"/>
      <path d="M158 342v-13a7 7 0 0 1 14 0v13Z" fill="#2c191a"/>
      <path class="cas-flame" d="M165 340c-5-4-4-11 0-15 4 4 5 11 0 15Z" fill="#ff8f32"/>
      <path class="cas-flame" d="M165 340c-2-2-2-6 0-9 2 3 2 7 0 9Z" fill="#ffe27a"/>
    </g>
    <g class="cas-v cas-rinconSala2">
      <rect x="163" y="334" width="5" height="8" fill="#8a5a36"/>
      <polygon points="165.5,289 151,334 180,334" fill="#3b7d5b"/>
      <polygon points="165.5,283 167.2,287 171,287 168,290 169,294 165.5,291.5 162,294 163,290 160,287 163.8,287" fill="#ffd25a"/>
      <circle cx="161" cy="310" r="2.2" fill="#ff7aa0"/><circle cx="170" cy="318" r="2.2" fill="#ffd25a"/><circle cx="160" cy="326" r="2.2" fill="#7fb2ff"/><circle cx="172" cy="328" r="2.2" fill="#ff7aa0"/>
      <rect x="151" y="335" width="9" height="7" rx="1" fill="#e0457a"/><rect x="169" y="336" width="8" height="6" rx="1" fill="#f4d58d"/>
    </g>
    <!-- Puerta principal -->
    <rect x="57" y="294" width="22" height="48" rx="3" style="fill:var(--puerta)" stroke="rgba(0,0,0,.2)"/>
    <circle cx="68" cy="309" r="5" fill="none" stroke="#6aa678" stroke-width="2.2"/><circle cx="74" cy="320" r="2" fill="#ffd27a"/>

    <!-- COCINA (bottom-right) -->
    <rect x="262" y="272" width="34" height="36" fill="#cfe9ff" stroke="#fff" stroke-width="3"/>
    <rect class="cas-nd" x="263" y="273" width="32" height="34" fill="#233368" opacity=".85"/>
    <path d="M262 270h17v34q-9 -4 -17 0Z M296 270h-17v34q9 -4 17 0Z" style="fill:var(--cortina)" opacity=".93"/>
    <rect x="260" y="320" width="42" height="22" rx="2" style="fill:var(--gabinete)" stroke="#e2cfd4"/>
    <path d="M260 320h42" stroke="#c89a6a" stroke-width="3"/>
    <circle cx="272" cy="315" r="4" fill="#ff7a5a"/><circle cx="282" cy="316" r="4" fill="#ffd27a"/>
    <ellipse cx="222" cy="322" rx="25" ry="6" fill="#d9a56b"/><line x1="222" y1="322" x2="222" y2="342" stroke="#b9854b" stroke-width="3"/>
    <rect x="191" y="326" width="11" height="16" rx="3" fill="#e8c6a0"/><rect x="242" y="326" width="11" height="16" rx="3" fill="#e8c6a0"/>
    <!-- Flores -->
    <g class="cas-v cas-flores0"><path d="M222 316v-9" stroke="#5f9e80" stroke-width="1.5"/><circle cx="222" cy="304" r="4.5" fill="#ff7aa0"/><circle cx="216" cy="308" r="3.5" fill="#ff9eb5"/><circle cx="228" cy="308" r="3.5" fill="#ff9eb5"/></g>
    <g class="cas-v cas-flores1"><path d="M217 316v-10M227 316v-11" stroke="#5f9e80" stroke-width="1.5"/><path d="M213 306q4-9 8 0ZM223 305q4-9 8 0Z" fill="#ff8fb3"/></g>
    <g class="cas-v cas-flores2"><path d="M222 316v-10" stroke="#5f9e80" stroke-width="1.5"/><circle cx="222" cy="303" r="6" fill="#ffd23f"/><circle cx="222" cy="303" r="2.8" fill="#8a5a2b"/></g>
    <g class="cas-v cas-flores3"><path d="M217 316v-9M222 316v-11M227 316v-9" stroke="#5f9e80" stroke-width="1.4"/><circle cx="217" cy="306" r="3.6" fill="#ff8eb3"/><circle cx="222" cy="303" r="4" fill="#ffd25a"/><circle cx="227" cy="306" r="3.6" fill="#c79cf2"/></g>
    <!-- Antojos mesa -->
    <g class="cas-v cas-antojo0"><rect x="206" y="313" width="6" height="6" rx="1.5" fill="#fff"/><rect x="232" y="313" width="6" height="6" rx="1.5" fill="#ffd2dc"/></g>
    <g class="cas-v cas-antojo1"><rect x="230" y="313" width="11" height="6" rx="2" fill="#ffe6f0"/><rect x="230" y="311" width="11" height="2.5" rx="1" fill="#ff7aa0"/><circle cx="235.5" cy="310" r="1.6" fill="#e0457a"/></g>
    <g class="cas-v cas-antojo2"><ellipse cx="209" cy="316" rx="5.5" ry="3" fill="#e8ab65"/><ellipse cx="235" cy="316" rx="5.5" ry="3" fill="#e8ab65"/></g>
    <g class="cas-v cas-antojo3"><path d="M230 315h11l-2 4h-7Z" fill="#fff"/><circle cx="234" cy="314" r="2.2" fill="#e63e62"/><circle cx="238" cy="314" r="2.2" fill="#e63e62"/></g>
    <line x1="222" y1="256" x2="222" y2="272" stroke="#8a6a4a"/><path d="M210 282a12 11 0 0 1 24 0Z" fill="#ffd9e5"/>

    <!-- CINECITO (top-right) -->
    <path d="M188 164Q244 176 300 164" fill="none" stroke="rgba(255,232,168,.55)" stroke-width="1"/>
    <circle cx="204" cy="168" r="2" fill="#ffe89c"/><circle cx="232" cy="171" r="2" fill="#ff9eb5"/><circle cx="260" cy="171" r="2" fill="#ffe89c"/><circle cx="286" cy="168" r="2" fill="#ff9eb5"/>
    <rect x="200" y="174" width="84" height="42" rx="4" fill="#1b1427"/>
    <g class="cas-v cas-pantalla0">
      <rect x="204" y="178" width="76" height="34" rx="2" fill="#ff9ebd"/>
      <path d="M242 203C234 198 234 190 238 190C240 190 242 192 242 194C242 192 244 190 246 190C250 190 250 198 242 203Z" fill="#fff4f7"/>
    </g>
    <g class="cas-v cas-pantalla1">
      <rect x="204" y="178" width="76" height="34" rx="2" fill="#212d66"/>
      <circle cx="220" cy="189" r="1.5" fill="#fff"/><circle cx="238" cy="185" r="1.8" fill="#ffe89c"/><circle cx="262" cy="192" r="1.4" fill="#fff"/><circle cx="250" cy="201" r="1.2" fill="#ff9eb5"/>
      <circle cx="266" cy="186" r="4" fill="#ffe5a3"/>
    </g>
    <g class="cas-v cas-pantalla2">
      <rect x="204" y="178" width="76" height="34" rx="2" fill="#8fd3ff"/>
      <polygon points="236,188 250,195 236,202" fill="#fff"/>
    </g>
    <g class="cas-v cas-pantalla3">
      <rect x="204" y="178" width="76" height="34" rx="2" fill="#2a1f4a"/>
      <rect x="216" y="186" width="16" height="16" rx="4" fill="#6fe3b0"/><rect x="252" y="186" width="16" height="16" rx="4" fill="#ff7aa0"/>
      <circle cx="242" cy="194" r="3" fill="#ffd27a"/>
    </g>
    <!-- Puff cinecito + cobija -->
    <rect x="208" y="220" width="64" height="22" rx="8" style="fill:var(--puff)"/>
    <rect x="204" y="228" width="14" height="14" rx="5" style="fill:var(--puff)"/>
    <rect x="262" y="228" width="14" height="14" rx="5" style="fill:var(--puff)"/>
    <path d="M222 230q22 -8 48 6v6h-48Z" style="fill:var(--cobija)" stroke="rgba(0,0,0,.1)"/>
    <!-- Snacks cinecito -->
    <g class="cas-v cas-snack0"><polygon points="282,231 294,231 292,242 284,242" fill="#e64568"/><circle cx="285" cy="229" r="2.5" fill="#fff4cc"/><circle cx="289" cy="228" r="2.8" fill="#ffe89c"/><circle cx="292" cy="230" r="2.3" fill="#fff4cc"/></g>
    <g class="cas-v cas-snack1"><rect x="280" y="236" width="16" height="6" rx="1.5" fill="#f7eed7"/><polygon points="283,236 293,236 288,228" fill="#ffd25a"/><circle cx="288" cy="233" r="1.4" fill="#d94545"/></g>
    <g class="cas-v cas-snack2"><rect x="282" y="233" width="12" height="9" rx="2" fill="#6e3f2d"/><rect x="284" y="235" width="8" height="5" fill="#ffd27a"/></g>

    <!-- RINCÓN (top-left) -->
    <rect x="60" y="166" width="40" height="76" fill="#c89a6a" stroke="#a87a4a"/>
    <path d="M60 192h40M60 218h40" stroke="#a87a4a" stroke-width="3"/>
    <g class="cas-v cas-libros0"><rect x="64" y="174" width="5" height="18" fill="#e0457a"/><rect x="70" y="177" width="5" height="15" fill="#6c8fd6"/><rect x="76" y="173" width="6" height="19" fill="#ffd27a"/><rect x="84" y="176" width="5" height="16" fill="#5f9e80"/><rect x="66" y="202" width="6" height="16" fill="#ff9eb5"/><rect x="74" y="199" width="5" height="19" fill="#7a5a9a"/><rect x="82" y="203" width="6" height="15" fill="#ffd27a"/></g>
    <g class="cas-v cas-libros1"><rect x="68" y="182" width="9" height="10" rx="2" fill="#d9a56b"/><path d="M72 182q-6-8 -2-12M72 182q6-8 2-12M72 182v-12" stroke="#5f9e80" stroke-width="2" fill="none"/><rect x="82" y="208" width="9" height="10" rx="2" fill="#d9a56b"/><path d="M86 208q-6-8-2-12M86 208q6-8 2-12" stroke="#5f9e80" stroke-width="2" fill="none"/></g>
    <g class="cas-v cas-libros2"><rect x="68" y="182" width="6" height="10" rx="1" fill="#fff5df"/><circle cx="71" cy="179" r="2" fill="#ffb84d"/><rect x="82" y="206" width="8" height="12" rx="1" fill="#fff"/><rect x="83.5" y="207.5" width="5" height="6" fill="#ff9eb5"/><rect x="66" y="208" width="7" height="10" rx="1" fill="#ffe6a8"/><circle cx="69.5" cy="205" r="2" fill="#ffb84d"/></g>
    <g class="cas-v cas-libros3"><rect x="64" y="174" width="5" height="18" fill="#e0457a"/><rect x="70" y="177" width="5" height="15" fill="#6c8fd6"/><rect x="82" y="182" width="9" height="10" rx="2" fill="#d9a56b"/><path d="M86 182q-5-7-1-11M86 182q5-7 1-11" stroke="#5f9e80" stroke-width="2" fill="none"/><rect x="66" y="202" width="6" height="16" fill="#ffd27a"/><rect x="73" y="200" width="5" height="18" fill="#5f9e80"/></g>

    <rect x="122" y="170" width="38" height="32" fill="#cfe9ff" stroke="#fff" stroke-width="3"/>
    <rect class="cas-nd" x="123" y="171" width="36" height="30" fill="#233368" opacity=".85"/>
    <path d="M141 170v32M122 186h38" stroke="#fff" stroke-width="2"/>

    <!-- Butaca -->
    <path d="M122 242v-24q0-10 10-10h24q10 0 10 10v24Z" style="fill:var(--butaca)" stroke="rgba(0,0,0,.14)"/>
    <rect x="116" y="224" width="11" height="18" rx="5.5" style="fill:var(--butaca)"/>
    <rect x="161" y="224" width="11" height="18" rx="5.5" style="fill:var(--butaca)"/>
    <!-- Compañero del sillón -->
    <g class="cas-v cas-pel0"><circle cx="144" cy="212" r="8.5" fill="#e8c9a0"/><circle cx="137" cy="204" r="3.3" fill="#e8c9a0"/><circle cx="151" cy="204" r="3.3" fill="#e8c9a0"/><circle cx="141" cy="210" r="1.2" fill="#3a1f14"/><circle cx="147" cy="210" r="1.2" fill="#3a1f14"/><ellipse cx="144" cy="214" rx="3" ry="2" fill="#c9a077"/><rect x="136" y="219" width="16" height="12" rx="6" fill="#e8c9a0"/></g>
    <g class="cas-v cas-pel1"><circle cx="144" cy="214" r="8" fill="#fff6f8"/><ellipse cx="140" cy="202" rx="2.4" ry="7" fill="#fff6f8"/><ellipse cx="148" cy="202" rx="2.4" ry="7" fill="#fff6f8"/><ellipse cx="140" cy="202" rx="1.2" ry="4.5" fill="#ffb6c8"/><ellipse cx="148" cy="202" rx="1.2" ry="4.5" fill="#ffb6c8"/><circle cx="141" cy="213" r="1.1" fill="#3a1f14"/><circle cx="147" cy="213" r="1.1" fill="#3a1f14"/><circle cx="144" cy="216" r="1.3" fill="#ff7aa0"/><rect x="137" y="221" width="14" height="11" rx="5" fill="#fff6f8"/></g>
    <path class="cas-v cas-pel2" d="M144 229C132 222 132 213 137 213C140 213 144 216 144 218C144 216 148 213 151 213C156 213 156 222 144 229Z" fill="#ff7aa0"/>
    <!-- Hobby en rincón -->
    <g class="cas-v cas-hobby0"><line x1="108" y1="212" x2="104" y2="226" stroke="#8a5a36" stroke-width="2.4"/><ellipse cx="104" cy="233" rx="6.5" ry="9" fill="#d98c4a" stroke="#9e5d28" stroke-width="1.2"/><circle cx="104" cy="232" r="2.2" fill="#4f2910"/></g>
    <g class="cas-v cas-hobby1"><rect x="100" y="228" width="15" height="14" rx="2" fill="#9c6a43"/><rect x="101" y="224" width="13" height="5" rx="1" fill="#f7e9d4"/><circle cx="107.5" cy="224" r="3" fill="#232328"/></g>
    <g class="cas-v cas-hobby2"><ellipse cx="107" cy="237" rx="8" ry="6" fill="#d9a56b"/><circle cx="104" cy="233" r="3" fill="#ff9eb5"/><circle cx="109" cy="232" r="3" fill="#ffd27a"/></g>

    <!-- Estructura exterior de la casita -->
    <path d="M52 154H308V354H52Z" fill="none" stroke="var(--borde)" stroke-width="9" stroke-linejoin="round"/>
    <path d="M182 156V352M54 254H306" stroke="var(--borde)" stroke-width="6"/>

    <!-- Jardín frontal -->
    <path d="M0 354Q90 346 180 352T360 350V392H0Z" fill="#b4dba2"/>
    <g class="cas-v cas-jardin0"><path d="M300 364v-10M314 366v-12M326 364v-8" stroke="#5f9e80" stroke-width="1.5"/><circle cx="300" cy="352" r="3.8" fill="#ff7aa0"/><circle cx="314" cy="352" r="3.8" fill="#ffd27a"/><circle cx="326" cy="353" r="3.8" fill="#ff7aa0"/></g>
    <g class="cas-v cas-jardin1"><rect x="309" y="348" width="5" height="11" fill="#7d5233"/><polygon points="311.5,314 298,350 325,350" fill="#3a7c58"/><circle cx="308" cy="332" r="2" fill="#ffd27a"/><circle cx="315" cy="340" r="2" fill="#ff7aa0"/><circle cx="305" cy="344" r="2" fill="#7fb2ff"/><circle cx="311.5" cy="313" r="2.8" fill="#ffe685"/></g>
    <g class="cas-v cas-jardin2"><rect x="296" y="344" width="28" height="4" rx="1" fill="#d9a56b"/><rect x="298" y="336" width="24" height="7" rx="1.5" fill="#e6b883"/><line x1="300" y1="348" x2="300" y2="356" stroke="#8a6a4a" stroke-width="2"/><line x1="320" y1="348" x2="320" y2="356" stroke="#8a6a4a" stroke-width="2"/></g>

    <!-- Mascotas -->
    <g class="cas-v cas-masc0" transform="translate(30 355)"><ellipse cx="0" cy="-8" rx="12" ry="7" fill="#e8c28a"/><circle cx="11" cy="-15" r="6" fill="#e8c28a"/><path d="M14 -21q6 4 3 9" fill="#b9854b"/><circle cx="13" cy="-16" r="1" fill="#3a1f14"/><rect x="-9" y="-3" width="4" height="7" fill="#d9a56b"/><rect x="5" y="-3" width="4" height="7" fill="#d9a56b"/><path d="M-12 -10q-8 -6 -6 -12" stroke="#d9a56b" stroke-width="3" fill="none"/></g>
    <g class="cas-v cas-masc1" transform="translate(30 355)"><ellipse cx="0" cy="-8" rx="11" ry="7" fill="#c9c9d2"/><circle cx="10" cy="-15" r="6" fill="#c9c9d2"/><path d="M5 -19l2 -6 4 4ZM12 -20l4 -5 1 7Z" fill="#c9c9d2"/><circle cx="12" cy="-16" r="1" fill="#3a1f14"/><path d="M-11 -9q-9 0 -8 -10" stroke="#c9c9d2" stroke-width="3" fill="none"/><rect x="-8" y="-3" width="4" height="7" fill="#b3b3be"/><rect x="4" y="-3" width="4" height="7" fill="#b3b3be"/></g>
    <g class="cas-v cas-masc2" transform="translate(30 355)"><ellipse cx="0" cy="-7" rx="10" ry="7" fill="#fff5f8"/><circle cx="9" cy="-14" r="5.5" fill="#fff5f8"/><ellipse cx="7" cy="-22" rx="2" ry="5.5" fill="#fff5f8"/><ellipse cx="11" cy="-22" rx="2" ry="5.5" fill="#fff5f8"/><circle cx="11" cy="-15" r="1" fill="#3a1f14"/><circle cx="-10" cy="-8" r="3" fill="#fff"/></g>
    <g class="cas-v cas-masc3">
      <g transform="translate(22 356)"><ellipse cx="0" cy="-8" rx="11" ry="6.5" fill="#e8c28a"/><circle cx="10" cy="-14" r="5.5" fill="#e8c28a"/><path d="M13 -19q5 3 2 8" fill="#b9854b"/><circle cx="12" cy="-15" r="1" fill="#3a1f14"/><rect x="-8" y="-3" width="3.5" height="6.5" fill="#d9a56b"/><rect x="4" y="-3" width="3.5" height="6.5" fill="#d9a56b"/><path d="M-11 -9q-7 -5 -5 -10" stroke="#d9a56b" stroke-width="2.5" fill="none"/></g>
      <g transform="translate(39 369) scale(.85)"><ellipse cx="0" cy="-8" rx="10" ry="6.5" fill="#c9c9d2"/><circle cx="9" cy="-14" r="5.5" fill="#c9c9d2"/><path d="M4 -18l2 -5 4 4ZM11 -19l3.5 -4.5 1 6.5Z" fill="#c9c9d2"/><circle cx="11" cy="-15" r="1" fill="#3a1f14"/><path d="M-10 -8q-8 0 -7 -9" stroke="#c9c9d2" stroke-width="2.5" fill="none"/></g>
    </g>

    <!-- Luces navideñas del techo -->
    <g class="cas-v cas-luces0">${lightsFor(0)}</g>
    <g class="cas-v cas-luces1">${lightsFor(1)}</g>
    <g class="cas-v cas-luces2">${lightsFor(2)}</g>

    <!-- Buzón -->
    <rect x="336" y="330" width="4" height="26" fill="#8a6a4a"/>
    <rect x="328" y="321" width="22" height="13" rx="4" style="fill:var(--buzon)" stroke="rgba(0,0,0,.12)"/>
    <path d="M339 331C334 328 334 324 336 324C338 324 339 325 339 326C339 325 340 324 342 324C344 324 344 328 339 331Z" fill="#fff"/>

    <!-- Atardecer / Noche overlay + luces cálidas -->
    <rect class="cas-sn" width="360" height="392" fill="#e87a6e" fill-opacity=".14" pointer-events="none"/>
    <rect class="cas-nd" width="360" height="392" fill="#0a0e2a" fill-opacity=".42" pointer-events="none"/>
    <g class="cas-nd" pointer-events="none">
      <circle cx="166" cy="292" r="38" fill="url(#cgl)"/>
      <circle cx="222" cy="286" r="36" fill="url(#cgl)"/>
      <circle cx="279" cy="290" r="24" fill="url(#cgl)" opacity=".75"/>
      <circle cx="141" cy="186" r="24" fill="url(#cgl)" opacity=".7"/>
      <circle cx="242" cy="196" r="46" fill="#a5d8ff" opacity=".26"/>
      <circle cx="68" cy="322" r="18" fill="url(#cgl)" opacity=".68"/>
      <circle cx="311" cy="336" r="22" fill="url(#cgl)" opacity=".45"/>
    </g>

    <!-- Clima cielo -->
    <g class="cas-v cas-clima1" pointer-events="none">${snow}</g>
    <g class="cas-v cas-clima2" pointer-events="none">${fireflies}</g>

    <!-- Zonas tocables de los cuartos -->
    <rect class="cas-hl" data-t="1" x="56" y="256" width="124" height="92" rx="4"/>
    <rect class="cas-hl" data-t="2" x="184" y="256" width="120" height="92" rx="4"/>
    <rect class="cas-hl" data-t="3" x="184" y="158" width="120" height="92" rx="4"/>
    <rect class="cas-hl" data-t="4" x="56" y="158" width="124" height="92" rx="4"/>
    <rect class="cas-v cas-photo-hit" data-photo-hit x="90" y="267" width="42" height="33" rx="2" fill="transparent" style="cursor:pointer"/>
  </svg>`;
}

export function mountCasa(host: HTMLElement, options: CasaOptions = {}): () => void {
  const nombre = options.nombre?.trim() || 'Ana';
  const firma = options.firma?.trim() || 'Ricardo';
  const fotos = (options.fotos ?? DEFAULT_FOTOS).filter(safePhoto);
  const activeFotos = fotos.length ? fotos : DEFAULT_FOTOS;
  const timers = new Set<number>();
  const sel: Record<string, number> = {};
  const photoURIs: Record<number, string> = {};
  let tab = 0;
  let finishing = false;
  let saving = false;

  TABS.forEach((group) => group.k.forEach((f) => { sel[f.id] = 0; }));

  // Restore saved state if present
  const saved = options.saved && typeof options.saved === 'object' ? (options.saved as Partial<CasaSavedData>) : null;
  if (saved?.selections && typeof saved.selections === 'object') {
    TABS.forEach((group) => group.k.forEach((f) => {
      const v = Number(saved.selections?.[f.id]);
      if (Number.isInteger(v) && v >= 0 && v < f.o.length) sel[f.id] = v;
    }));
  }

  const tabButtons = TABS.map((f, i) => `<button type="button" data-i="${i}">${f.t}</button>`).join('');
  const presetButtons = PRESETS.map((p, i) => `<button type="button" class="cas-preset" data-preset="${i}">${p.label}</button>`).join('');

  host.innerHTML = `
    <div class="cas-wrap">
      <div class="cas-edit">
        <p class="cas-sub">Elige cada detalle de nuestra casita: los colores, las luces, la mascota, la foto de la sala y el cielo. Toca cualquier cuarto o usa las pestañas. ♡</p>
      </div>
      <div class="cas-esc">
        ${buildSvg(activeFotos)}
        <div class="cas-dn" role="group" aria-label="Momento del día">
          <button type="button" class="on" data-n="0">☀️ Día</button>
          <button type="button" data-n="1">🌅 Tarde</button>
          <button type="button" data-n="2">🌙 Noche</button>
        </div>
        <span class="cas-hint-pill">Toca un cuarto o el cuadro</span>
      </div>
      <div class="cas-edit">
        <div class="cas-quick">
          ${presetButtons}
          <button type="button" class="cas-preset" data-random>🎲 Sorpréndeme</button>
        </div>
        <div class="cas-tabs" role="tablist">${tabButtons}</div>
        <div class="cas-pan"></div>
        <div class="cas-actions">
          <button class="cas-b pri cas-ok" type="button">Así quedó, ¡me gusta! ♡</button>
        </div>
      </div>
      <div class="cas-fin" hidden>
        <div class="cas-tit">Nuestra casita</div>
        <input class="cas-nm" maxlength="36" aria-label="Nombre de la casa">
        <div class="cas-recap" aria-label="Resumen de tu diseño"></div>
        <div class="cas-wish-box">
          <label for="cas-wish">¿Qué más te sueñas en nuestra casita?</label>
          <textarea id="cas-wish" class="cas-wish" maxlength="400" placeholder="Ej: Quiero tomar café contigo en la mañana y ver pelis abrazados..."></textarea>
        </div>
        <p class="cas-msg">Gracias por diseñarla, mi amor. Cuando tengamos nuestra casita, voy a acordarme de esta. Te amo.<br>— ${firma}</p>
        <p class="cas-save-status" role="status" aria-live="polite"></p>
        <div class="cas-actions">
          <button class="cas-b pri cas-save" type="button">${options.preview ? 'Probar guardado' : 'Guardar mi casita ♡'}</button>
          <button class="cas-b cas-env" type="button">📲 Enviárselo a ${firma}</button>
          <button class="cas-b cas-img" type="button">⬇️ Guardar imagen</button>
          <button class="cas-b cas-seg" type="button">✎ Seguir editando</button>
        </div>
      </div>
      <dialog class="cas-lb" aria-label="Foto de la sala"><button type="button" class="cas-lb-close" aria-label="Cerrar">×</button><img alt=""><p>Un pedacito de nosotros en la pared de nuestra sala. ♡</p></dialog>
    </div>`;

  const wrap = host.querySelector<HTMLElement>('.cas-wrap')!;
  const svg = wrap.querySelector<SVGSVGElement>('svg')!;
  const pan = wrap.querySelector<HTMLElement>('.cas-pan')!;
  const tabs = wrap.querySelectorAll<HTMLButtonElement>('.cas-tabs button');
  const dn = wrap.querySelectorAll<HTMLButtonElement>('.cas-dn button');
  const eds = wrap.querySelectorAll<HTMLElement>('.cas-edit');
  const fin = wrap.querySelector<HTMLElement>('.cas-fin')!;
  const recap = wrap.querySelector<HTMLElement>('.cas-recap')!;
  const nm = wrap.querySelector<HTMLInputElement>('.cas-nm')!;
  const wish = wrap.querySelector<HTMLTextAreaElement>('.cas-wish')!;
  const saveStatus = wrap.querySelector<HTMLElement>('.cas-save-status')!;
  const saveBtn = wrap.querySelector<HTMLButtonElement>('.cas-save')!;
  const hls = svg.querySelectorAll<SVGRectElement>('.cas-hl');
  const lb = wrap.querySelector<HTMLDialogElement>('.cas-lb')!;

  nm.value = saved?.houseName?.trim() || `Casa de ${nombre} y ${firma}`;
  wish.value = saved?.wish?.trim() || '';

  // Pre-cache photos as data URIs so PNG export embeds the chosen photo reliably
  activeFotos.forEach((src, idx) => {
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = im.naturalWidth;
        c.height = im.naturalHeight;
        c.getContext('2d')!.drawImage(im, 0, 0);
        photoURIs[idx] = c.toDataURL('image/jpeg', 0.85);
      } catch {}
    };
    im.src = src;
  });

  function applyField(field: FieldDef, optionIndex: number) {
    const op = field.o[optionIndex];
    if (!op) return;
    if (field.css && op[1]) svg.style.setProperty(field.css, op[1]);
    if (field.css2 && op[2]) svg.style.setProperty(field.css2, op[2]);
    if (!field.css) svg.setAttribute(`data-${field.id}`, String(optionIndex));
    sel[field.id] = optionIndex;
    if (field.id === 'hora') {
      dn.forEach((b) => b.classList.toggle('on', Number(b.dataset.n) === optionIndex));
    }
  }

  function applyAll() {
    TABS.forEach((g) => g.k.forEach((f) => applyField(f, sel[f.id] ?? 0)));
  }

  function sparkle(roomTab: number) {
    const r = svg.querySelector<SVGRectElement>(`.cas-hl[data-t="${roomTab}"]`);
    const b = r ? r.getBBox() : { x: 80, y: 180, width: 200, height: 140 };
    const x = b.x + b.width / 2;
    const y = b.y + b.height / 2;
    const NS = 'http://www.w3.org/2000/svg';
    for (let k = 0; k < 8; k++) {
      const t = document.createElementNS(NS, 'text');
      t.textContent = k % 2 ? '✦' : '♥';
      t.setAttribute('x', String(x + (Math.random() - 0.5) * b.width * 0.7));
      t.setAttribute('y', String(y + (Math.random() - 0.5) * b.height * 0.5));
      t.setAttribute('fill', k % 2 ? '#ffe9a8' : '#ff9eb5');
      t.setAttribute('font-size', String(10 + Math.random() * 7));
      svg.appendChild(t);
      if (t.animate) {
        t.animate(
          [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(0,-22px)', opacity: 0 }],
          { duration: 950 + Math.random() * 450, easing: 'ease-out' }
        );
      }
      const id = window.setTimeout(() => t.remove(), 1500);
      timers.add(id);
    }
  }

  function renderPanel() {
    pan.innerHTML = TABS[tab].k.map((f, fi) => `
      <div class="cas-fil" style="animation-delay:${(fi * 0.05).toFixed(2)}s">
        <small>${f.n}</small>
        <div class="cas-ch">
          ${f.o.map((op, oi) => `<button type="button" class="${sel[f.id] === oi ? 'on' : ''}" data-f="${f.id}" data-o="${oi}">${op[1] ? `<i style="background:${op[1]}"></i>` : ''}${op[0]}</button>`).join('')}
        </div>
      </div>`).join('');

    tabs.forEach((b, i) => b.classList.toggle('on', i === tab));
    hls.forEach((r) => r.classList.toggle('on', Number(r.dataset.t) === tab && !finishing));

    pan.querySelectorAll<HTMLButtonElement>('button[data-f]').forEach((b) => {
      b.onclick = () => {
        const fid = b.dataset.f!;
        const oi = Number(b.dataset.o);
        const field = TABS[tab].k.find((x) => x.id === fid);
        if (!field) return;
        applyField(field, oi);
        sparkle(tab);
        renderPanel();
        try { navigator.vibrate?.(10); } catch {}
      };
    });
  }

  function setHora(n: number) {
    const horaField = TABS[5].k[0];
    applyField(horaField, n);
    if (tab === 5) renderPanel();
  }

  function floatHearts() {
    const r = svg.getBoundingClientRect();
    for (let k = 0; k < 22; k++) {
      const e = document.createElement('i');
      e.className = 'cas-h';
      e.textContent = '♥';
      e.style.left = `${r.left + Math.random() * r.width}px`;
      e.style.top = `${r.top + r.height * (0.4 + Math.random() * 0.5)}px`;
      e.style.fontSize = `${12 + Math.random() * 16}px`;
      document.body.appendChild(e);
      if (e.animate) {
        e.animate(
          [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${-140 - Math.random() * 120}px)`, opacity: 0 }],
          { duration: 1500 + Math.random() * 900, delay: k * 45, easing: 'ease-out', fill: 'backwards' }
        );
      }
      const id = window.setTimeout(() => e.remove(), 3100);
      timers.add(id);
    }
  }

  function renderRecap() {
    const picks = [
      TABS[0].k[0].o[sel.fachada][0],
      TABS[0].k[5].o[sel.masc][0],
      TABS[1].k[1].o[sel.sofa][0],
      TABS[2].k[3].o[sel.flores][0],
      TABS[3].k[1].o[sel.pantalla][0],
      TABS[5].k[0].o[sel.hora][0],
    ];
    recap.innerHTML = picks.map((p) => `<span>${p}</span>`).join('');
  }

  async function persistDesign() {
    if (saving) return;
    if (options.preview || !options.save) {
      saveStatus.textContent = 'Vista de prueba · lista para guardar en la página real ♡';
      options.onComplete?.();
      return;
    }
    saving = true;
    saveBtn.disabled = true;
    saveStatus.textContent = 'Guardando tu casita…';
    try {
      await options.save({
        houseName: nm.value.trim() || `Casa de ${nombre} y ${firma}`,
        wish: wish.value.trim(),
        selections: { ...sel },
      });
      saveStatus.textContent = `Guardada ♡ ${firma} podrá ver cómo la diseñaste.`;
      options.onComplete?.();
    } catch (err) {
      saveStatus.textContent = (err as Error).message || 'No se pudo guardar ahora mismo.';
    } finally {
      saving = false;
      saveBtn.disabled = false;
    }
  }

  tabs.forEach((b) => {
    b.onclick = () => {
      tab = Number(b.dataset.i);
      renderPanel();
    };
  });

  hls.forEach((r) => {
    r.onclick = () => {
      if (finishing) return;
      tab = Number(r.dataset.t);
      renderPanel();
      sparkle(tab);
    };
  });

  // Photo lightbox on clicking framed photo in the SVG
  const photoHit = svg.querySelector<SVGRectElement>('[data-photo-hit]');
  if (photoHit) {
    photoHit.onclick = (event) => {
      event.stopPropagation();
      const idx = sel.cuadro ?? 0;
      const src = activeFotos[idx];
      if (!src) return;
      lb.querySelector('img')!.src = src;
      lb.showModal();
    };
  }
  lb.querySelector('.cas-lb-close')!.addEventListener('click', () => lb.close());
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });

  dn.forEach((b) => {
    b.onclick = () => setHora(Number(b.dataset.n));
  });

  wrap.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((b) => {
    b.onclick = () => {
      const preset = PRESETS[Number(b.dataset.preset)];
      if (!preset) return;
      Object.entries(preset.apply).forEach(([k, v]) => { sel[k] = v; });
      applyAll();
      renderPanel();
      sparkle(tab);
    };
  });

  wrap.querySelector<HTMLButtonElement>('[data-random]')!.onclick = () => {
    TABS.forEach((g) => g.k.forEach((f) => {
      sel[f.id] = Math.floor(Math.random() * f.o.length);
    }));
    applyAll();
    renderPanel();
    sparkle(tab);
  };

  wrap.querySelector<HTMLButtonElement>('.cas-ok')!.onclick = () => {
    finishing = true;
    eds.forEach((e) => { e.hidden = true; });
    fin.hidden = false;
    hls.forEach((r) => r.classList.remove('on'));
    renderRecap();
    timers.add(window.setTimeout(() => setHora(2), 400));
    timers.add(window.setTimeout(floatHearts, 700));
    try { navigator.vibrate?.([20, 40, 20]); } catch {}
    void persistDesign();
  };

  wrap.querySelector<HTMLButtonElement>('.cas-seg')!.onclick = () => {
    finishing = false;
    fin.hidden = true;
    eds.forEach((e) => { e.hidden = false; });
    setHora(0);
    renderPanel();
  };

  saveBtn.onclick = () => void persistDesign();

  function buildSummaryText(): string {
    const lines = [`Así diseñé nuestra casita rosada ♥`, `(${nm.value.trim() || `Casa de ${nombre} y ${firma}`})`, ''];
    TABS.forEach((g) => {
      lines.push(g.t);
      g.k.forEach((f) => {
        const cleanVal = f.o[sel[f.id]][0].replace(/^[^\wÁÉÍÓÚÑáéíóúñ]+\s*/, '');
        lines.push(`• ${f.n}: ${cleanVal}`);
      });
      lines.push('');
    });
    if (wish.value.trim()) lines.push(`Lo que más sueño: "${wish.value.trim()}"`, '');
    return `${lines.join('\n')}— ${nombre}`;
  }

  wrap.querySelector<HTMLButtonElement>('.cas-env')!.onclick = () => {
    const text = buildSummaryText();
    if (navigator.share) {
      navigator.share({ text }).catch(() => {
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      });
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    }
  };

  wrap.querySelector<HTMLButtonElement>('.cas-img')!.onclick = () => {
    const sv = svg.cloneNode(true) as SVGSVGElement;
    sv.setAttribute('width', '720');
    sv.setAttribute('height', '784');
    sv.querySelectorAll('.cas-hl').forEach((x) => x.remove());
    sv.querySelectorAll<SVGImageElement>('image').forEach((imgNode) => {
      const parent = imgNode.parentElement;
      const idx = Number(parent?.getAttribute('data-photo-idx') ?? -1);
      if (photoURIs[idx]) imgNode.setAttribute('href', photoURIs[idx]);
    });

    const img = new Image();
    img.onload = () => {
      const W = 1080;
      const H = 1580;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d')!;
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#3a142d');
      bg.addColorStop(1, '#162b26');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      g.textAlign = 'center';
      g.fillStyle = '#f4d58d';
      g.font = 'italic 600 68px "Playfair Display", Georgia, serif';
      g.fillText(nm.value.trim() || `Casa de ${nombre} y ${firma}`, W / 2, 128);

      g.drawImage(img, 36, 175, W - 72, 1100);

      g.fillStyle = '#fff6e8';
      g.font = 'italic 500 38px "Playfair Display", Georgia, serif';
      g.fillText(`Diseñada por ${nombre} ♥ ${firma}`, W / 2, 1365);

      if (wish.value.trim()) {
        g.fillStyle = '#f4d58d';
        g.font = 'italic 400 28px Georgia, serif';
        const snippet = wish.value.trim().slice(0, 62) + (wish.value.trim().length > 62 ? '…' : '');
        g.fillText(`“${snippet}”`, W / 2, 1435);
      }

      c.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'nuestra-casita-rosada.png';
        a.click();
        timers.add(window.setTimeout(() => URL.revokeObjectURL(url), 1500));
      });
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(sv))}`;
  };

  applyAll();
  renderPanel();

  return () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
  };
}

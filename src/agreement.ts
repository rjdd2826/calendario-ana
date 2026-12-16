import './agreement.css';

type AgreementOptions = {
  nombre: string;
  firma: string;
  firmaImagen: string;
  foto: string;
  anio: number;
  encuentros: number[];
  clausulas: string[];
  preview: boolean;
  saved?: unknown;
  save: (value: unknown) => Promise<void>;
  onComplete: () => void;
};

type SavedSignature = { signature?: string; signedAt?: string };

const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!));

function nextMeetingDays(year: number, dates: number[]): number | null {
  const today = new Date();
  for (const day of dates) {
    const meeting = new Date(year, 11, day);
    if (meeting.toDateString() === today.toDateString()) return 0;
    if (meeting > today) return Math.ceil((meeting.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86_400_000);
  }
  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

export function mountAgreement(host: HTMLElement, options: AgreementOptions): () => void {
  const clauses = options.clausulas.filter(Boolean).slice(0, 12);
  const safeSaved = options.saved && typeof options.saved === 'object' ? options.saved as SavedSignature : {};
  const savedSignature = typeof safeSaved.signature === 'string' && safeSaved.signature.startsWith('data:image/png;base64,') ? safeSaved.signature : '';
  let signed = Boolean(savedSignature);
  let busy = false;
  let inkLength = 0;
  let drawing = false;
  let previous: { x: number; y: number; clientX: number; clientY: number } | null = null;
  let destroyed = false;
  const timers: number[] = [];

  host.innerHTML = `<section class="agreement-wrap" aria-label="Acuerdo de amor">
    <div class="agreement-heading"><span class="agreement-heading-spark">✦　♡　✦</span><h2>Un acuerdo entre los dos</h2><p>Léelo con calma. Si estás de acuerdo, firma con tu dedo. ♡</p></div>
    <article class="agreement-paper">
      <img class="agreement-photo" src="${esc(options.foto)}" alt="Un recuerdo de Ana y Ricardo" loading="lazy">
      <div class="agreement-title">Acuerdo de amor</div>
      <div class="agreement-names">entre <b>${esc(options.nombre)}</b> y <b>${esc(options.firma)}</b></div>
      <ol class="agreement-clauses">${clauses.map((clause, index) => `<li style="--clause-delay:${(index % 3) * 115}ms"><i>${index + 1}</i><p>${esc(clause)}</p></li>`).join('')}</ol>
      <div class="agreement-date">Hoy, <span data-agreement-date></span></div>
      <div class="agreement-signatures">
        <div class="agreement-signer agreement-signer-ricardo"><div class="agreement-mark"><img class="agreement-ricardo-signature" src="${esc(options.firmaImagen)}" alt="Firma de ${esc(options.firma)}"></div><div class="agreement-sign-line"></div><small>${esc(options.firma)}</small></div>
        <div class="agreement-signer agreement-signer-ana"><div class="agreement-pad"><canvas class="agreement-signature-canvas" width="900" height="260" aria-label="Escribe tu firma en este espacio"></canvas><span class="agreement-placeholder">Firma aquí con el dedo ✍️</span><span class="agreement-pad-signed" aria-hidden="true">✓</span></div><div class="agreement-sign-line"></div><small>${esc(options.nombre)}</small></div>
        <div class="agreement-seal" aria-hidden="true"><span>${esc(options.nombre.charAt(0))}♡${esc(options.firma.charAt(0))}</span><small data-seal-date></small></div>
      </div>
      <div class="agreement-actions"><button class="agreement-button agreement-clear" type="button" ${signed ? 'disabled' : ''}>Borrar trazo</button><button class="agreement-button agreement-sign" type="button" disabled>${signed ? 'Firmado con amor ♡' : 'Firmar con amor'}</button></div>
      <p class="agreement-status" role="status" aria-live="polite">${signed ? 'Este acuerdo ya quedó firmado. Puedes volver a verlo cuando quieras. ♡' : options.preview ? 'Vista previa: puedes probar la firma; no se guardará en el calendario.' : 'Tu firma se guarda para que este acuerdo quede aquí cuando vuelvas.'}</p>
    </article>
    <section class="agreement-finale" ${signed ? '' : 'hidden'}>
      <div class="agreement-finale-glow" aria-hidden="true">♡</div>
      <p class="agreement-finale-kicker">NUESTRO ACUERDO, FIRMADO</p>
      <p>Quedó firmado, mi amor. Yo siempre cumplo lo que firmo.</p>
      <p class="agreement-reunion" data-reunion></p>
      <p>Te amo.<br><span>— ${esc(options.firma)}</span></p>
      <div class="agreement-actions agreement-finale-actions"><button class="agreement-button agreement-share" type="button">♡ Enviárselo a ${esc(options.nombre)}</button><button class="agreement-button agreement-download" type="button">↓ Guardar imagen</button></div>
    </section>
    <div class="agreement-burst" aria-hidden="true"></div>
  </section>`;

  let revealObserver: IntersectionObserver | undefined;
  const revealTargets = host.querySelectorAll<HTMLElement>('.agreement-clauses li, .agreement-signatures');
  if ('IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        revealObserver?.unobserve(entry.target);
      }
    }, { threshold: 0.22, rootMargin: '0px 0px -5% 0px' });
    revealTargets.forEach(target => revealObserver!.observe(target));
  } else {
    revealTargets.forEach(target => target.classList.add('is-visible'));
  }

  const wrap = host.querySelector<HTMLElement>('.agreement-wrap')!;
  const canvas = host.querySelector<HTMLCanvasElement>('.agreement-signature-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const placeholder = host.querySelector<HTMLElement>('.agreement-placeholder')!;
  const signButton = host.querySelector<HTMLButtonElement>('.agreement-sign')!;
  const clearButton = host.querySelector<HTMLButtonElement>('.agreement-clear')!;
  const status = host.querySelector<HTMLElement>('.agreement-status')!;
  const finale = host.querySelector<HTMLElement>('.agreement-finale')!;
  const burst = host.querySelector<HTMLElement>('.agreement-burst')!;
  const now = new Date();
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const dateText = `${now.getDate()} de ${months[now.getMonth()]} de ${now.getFullYear()}`;
  const dateShort = `${String(now.getDate()).padStart(2, '0')}·${String(now.getMonth() + 1).padStart(2, '0')}·${String(now.getFullYear()).slice(-2)}`;
  host.querySelector<HTMLElement>('[data-agreement-date]')!.textContent = dateText;
  host.querySelector<HTMLElement>('[data-seal-date]')!.textContent = dateShort;

  if (savedSignature) {
    const image = new Image();
    image.onload = () => { if (!destroyed) { ctx.drawImage(image, 0, 0, canvas.width, canvas.height); placeholder.hidden = true; host.querySelector('.agreement-pad')?.classList.add('is-signed'); } };
    image.src = savedSignature;
    host.querySelector<HTMLElement>('[data-reunion]')!.textContent = reunionText(options.anio, options.encuentros);
    options.onComplete();
  }

  function point(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height, clientX: event.clientX, clientY: event.clientY };
  }
  ctx.strokeStyle = '#1d3a8a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  canvas.addEventListener('pointerdown', event => {
    if (signed || busy) return;
    event.preventDefault();
    drawing = true;
    canvas.setPointerCapture(event.pointerId);
    previous = point(event);
    ctx.beginPath(); ctx.moveTo(previous.x, previous.y); ctx.lineTo(previous.x + .1, previous.y + .1); ctx.stroke();
    placeholder.hidden = true;
  });
  canvas.addEventListener('pointermove', event => {
    if (!drawing || !previous) return;
    const next = point(event);
    ctx.beginPath(); ctx.moveTo(previous.x, previous.y); ctx.quadraticCurveTo(previous.x, previous.y, (previous.x + next.x) / 2, (previous.y + next.y) / 2); ctx.stroke();
    inkLength += Math.hypot(next.clientX - previous.clientX, next.clientY - previous.clientY);
    previous = next;
    signButton.disabled = inkLength < 28;
  });
  const endStroke = () => { drawing = false; previous = null; };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  clearButton.addEventListener('click', () => {
    if (signed || busy) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height); inkLength = 0; signButton.disabled = true; placeholder.hidden = false;
  });

  async function complete() {
    if (signed || busy || signButton.disabled) return;
    busy = true; signButton.disabled = true; clearButton.disabled = true; status.textContent = 'Guardando tu firma con mucho cariño…';
    const value = { signature: canvas.toDataURL('image/png'), signedAt: new Date().toISOString() };
    try {
      if (!options.preview) await options.save(value);
      signed = true;
      signButton.textContent = 'Firmado con amor ♡';
      host.querySelector('.agreement-pad')?.classList.add('is-signed');
      status.textContent = options.preview ? 'Así se verá cuando firmes. La prueba no se guarda en el calendario. ♡' : 'Tu firma quedó guardada. Este acuerdo estará aquí cuando vuelvas. ♡';
      finale.hidden = false;
      host.querySelector<HTMLElement>('[data-reunion]')!.textContent = reunionText(options.anio, options.encuentros);
      host.querySelector<HTMLButtonElement>('.agreement-share')!.disabled = false;
      host.querySelector<HTMLButtonElement>('.agreement-download')!.disabled = false;
      wrap.classList.add('agreement-complete');
      burst.innerHTML = Array.from({ length: 22 }, (_, index) => `<i style="--heart-index:${index};--heart-x:${Math.round(Math.random() * 100)}%;--heart-drift:${Math.round((Math.random() - .5) * 140)}px">${index % 3 === 0 ? '✦' : '♡'}</i>`).join('');
      try { navigator.vibrate?.([35, 55, 35]); } catch { /* vibration is optional */ }
      timers.push(window.setTimeout(() => { if (!destroyed) options.onComplete(); }, 700));
    } catch (error) {
      signButton.disabled = false; clearButton.disabled = false;
      status.textContent = error instanceof Error ? `No pude guardar la firma: ${error.message}` : 'No pude guardar la firma. Inténtalo otra vez.';
    } finally { busy = false; }
  }
  signButton.addEventListener('click', () => { void complete(); });

  async function makeImage(): Promise<Blob> {
    const margin = 54, width = 1080, inner = width - margin * 2, clauseLines: string[][] = [];
    const c = document.createElement('canvas'), g = c.getContext('2d')!;
    g.font = '500 36px Georgia, serif';
    for (const clause of clauses) {
      const words = clause.split(/\s+/), lines: string[] = []; let line = '';
      for (const word of words) { const candidate = line ? `${line} ${word}` : word; if (line && g.measureText(candidate).width > inner - 115) { lines.push(line); line = word; } else line = candidate; }
      if (line) lines.push(line); clauseLines.push(lines);
    }
    const clauseHeight = clauseLines.reduce((sum, lines) => sum + Math.max(1, lines.length) * 48 + 28, 0);
    const height = margin * 2 + 560 + clauseHeight + 550;
    c.width = width; c.height = height;
    const paper = g.createLinearGradient(0, 0, 0, height); paper.addColorStop(0, '#fdf4e1'); paper.addColorStop(1, '#f4e4c4');
    g.fillStyle = '#172e28'; g.fillRect(0, 0, width, height); g.fillStyle = paper; g.fillRect(margin, margin, inner, height - margin * 2);
    g.strokeStyle = '#c9953c'; g.lineWidth = 5; g.strokeRect(margin + 20, margin + 20, inner - 40, height - margin * 2 - 40); g.lineWidth = 2; g.strokeRect(margin + 33, margin + 33, inner - 66, height - margin * 2 - 66);
    const [photo, monogram] = await Promise.all([loadImage(options.foto).catch(() => null), loadImage(options.firmaImagen).catch(() => null)]);
    let y = 155;
    if (photo) { g.save(); g.beginPath(); g.arc(width / 2, y, 62, 0, Math.PI * 2); g.clip(); const scale = Math.max(124 / photo.width, 124 / photo.height); g.drawImage(photo, width / 2 - photo.width * scale / 2, y - photo.height * scale / 2, photo.width * scale, photo.height * scale); g.restore(); g.strokeStyle = '#c9953c'; g.lineWidth = 5; g.beginPath(); g.arc(width / 2, y, 62, 0, Math.PI * 2); g.stroke(); y += 125; }
    g.textAlign = 'center'; g.fillStyle = '#ad7927'; g.font = '600 72px Georgia, serif'; g.fillText('Acuerdo de amor', width / 2, y); y += 56;
    g.fillStyle = '#7a5a3a'; g.font = '32px Arial, sans-serif'; g.fillText(`entre ${options.nombre} y ${options.firma}`, width / 2, y); y += 82;
    for (let index = 0; index < clauseLines.length; index++) {
      g.fillStyle = '#d6336c'; g.beginPath(); g.arc(margin + 60, y - 13, 22, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.font = '700 24px Arial, sans-serif'; g.textAlign = 'center'; g.fillText(String(index + 1), margin + 60, y - 5);
      g.textAlign = 'left'; g.fillStyle = '#3a2418'; g.font = '500 36px Georgia, serif'; clauseLines[index].forEach((line, lineIndex) => g.fillText(line, margin + 105, y + lineIndex * 48));
      y += clauseLines[index].length * 48 + 28;
    }
    y += 38; g.textAlign = 'center'; g.fillStyle = '#7a5a3a'; g.font = '28px Arial, sans-serif'; g.fillText(`Firmado el ${dateText}`, width / 2, y); y += 46;
    const signWidth = 340, signHeight = 140, leftX = margin + 95, rightX = width - margin - 95 - signWidth, signY = y;
    if (monogram) g.drawImage(monogram, leftX, signY, signWidth, signHeight);
    g.drawImage(canvas, rightX, signY, signWidth, signHeight);
    g.strokeStyle = '#705947'; g.lineWidth = 2; g.beginPath(); g.moveTo(leftX, signY + signHeight); g.lineTo(leftX + signWidth, signY + signHeight); g.moveTo(rightX, signY + signHeight); g.lineTo(rightX + signWidth, signY + signHeight); g.stroke();
    g.fillStyle = '#7a5a3a'; g.font = '22px Arial, sans-serif'; g.fillText(options.firma.toUpperCase(), leftX + signWidth / 2, signY + signHeight + 34); g.fillText(options.nombre.toUpperCase(), rightX + signWidth / 2, signY + signHeight + 34);
    g.fillStyle = '#b8244f'; g.beginPath(); g.arc(width / 2, signY + signHeight + 112, 45, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffe3ea'; g.font = '700 23px Georgia, serif'; g.fillText(`${options.nombre.charAt(0)}♡${options.firma.charAt(0)}`, width / 2, signY + signHeight + 120);
    return new Promise((resolve, reject) => c.toBlob(blob => blob ? resolve(blob) : reject(new Error('No pude crear la imagen firmada.')), 'image/png'));
  }
  const download = async () => {
    try { const blob = await makeImage(), url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = 'nuestro-acuerdo-de-amor.png'; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1500); }
    catch (error) { status.textContent = error instanceof Error ? error.message : 'No pude crear la imagen.'; }
  };
  host.querySelector<HTMLButtonElement>('.agreement-download')?.addEventListener('click', () => { void download(); });
  host.querySelector<HTMLButtonElement>('.agreement-share')?.addEventListener('click', async () => {
    const message = `Firmé nuestro acuerdo de amor ♡\n— ${options.nombre}`;
    try {
      const blob = await makeImage(), file = new File([blob], 'nuestro-acuerdo-de-amor.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] }) && navigator.share) { await navigator.share({ files: [file], text: message }); return; }
      const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = file.name; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    } catch { /* user may dismiss the native share sheet */ }
  });
  host.querySelector<HTMLButtonElement>('.agreement-share')!.disabled = !signed;
  host.querySelector<HTMLButtonElement>('.agreement-download')!.disabled = !signed;

  if (signed) { signButton.textContent = 'Firmado con amor ♡'; host.querySelector('.agreement-pad')?.classList.add('is-signed'); host.querySelector<HTMLButtonElement>('.agreement-share')!.disabled = false; host.querySelector<HTMLButtonElement>('.agreement-download')!.disabled = false; }
  return () => { destroyed = true; revealObserver?.disconnect(); timers.forEach(window.clearTimeout); };
}

function reunionText(year: number, dates: number[]): string {
  const days = nextMeetingDays(year, dates);
  if (days === null) return 'Pronto nos volvemos a ver, mi amor.';
  if (days === 0) return '¡Hoy nos vemos, mi amor!';
  const next = dates.find(day => new Date(year, 11, day) >= new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
  return `Faltan ${days} ${days === 1 ? 'día' : 'días'} para vernos el ${next} de diciembre.`;
}

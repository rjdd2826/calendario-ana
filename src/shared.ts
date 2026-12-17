export const BLOCK_TYPES = [
  "title", "subtitle", "text", "letter", "image", "gallery", "album", "audio", "video",
  "link", "music", "button", "divider", "quote", "voucher", "poll", "question",
  "multi", "quiz", "truth", "rating", "imageVote", "reaction", "message", "wish",
  "hidden", "reasons", "drawing", "countdown", "scratch", "puzzle", "constellation",
  "garden", "envelope", "universe", "memory", "hug", "polaroids", "roulette",
  "kisses", "player", "book", "hiddenHearts", "capsule", "mission", "vela", "boleto", "snowglobe", "carta", "casa", "acuerdo", "pelicula", "experiencia",
] as const;

export type BlockType = typeof BLOCK_TYPES[number];
export type Block = { id: string; type: BlockType; data: Record<string, unknown> };
export type Gift = {
  day: number;
  internalName: string;
  title: string;
  unlockDate: string;
  cover: string;
  coverMediaId?: string;
  background?: "paper" | "forest" | "midnight";
  palette: string;
  wrap: string;
  animation: string;
  effects: string;
  finalMessage: string;
  blocks: Block[];
};

export const BLOCK_LABELS: Record<BlockType, string> = {
  mission: "Misión navideña y cupón",
  title: "Título", subtitle: "Subtítulo", text: "Texto enriquecido", letter: "Carta romántica",
  image: "Imagen", gallery: "Galería", album: "Álbum", audio: "Nota de voz", video: "Video corto",
  link: "Enlace", music: "Dedicatoria musical", button: "Botón", divider: "Separador", quote: "Cita",
  voucher: "Vale romántico", poll: "Encuesta", question: "Pregunta abierta", multi: "Selección múltiple",
  quiz: "Cuestionario", truth: "Verdadero o falso", rating: "Escala", imageVote: "Votación de imágenes",
  reaction: "Reacción", message: "Mensaje de vuelta", wish: "Deseo", hidden: "Mensaje oculto",
  reasons: "Razones", drawing: "Dibujo o firma", countdown: "Cuenta regresiva interna",
  scratch: "Raspa y descubre", puzzle: "Rompecabezas", constellation: "Constelación",
  garden: "Jardín", envelope: "Sobre secreto", universe: "Pequeño universo", vela: "Velita encendida", boleto: "Boleto al reencuentro",
  memory: "Juego de memoria", hug: "Abrazo virtual", polaroids: "Polaroids",
  roulette: "Ruleta", kisses: "Máquina de besitos", player: "Reproductor de voz",
  book: "Libro de nuestra historia", hiddenHearts: "Encuentra corazones", capsule: "Cápsula del tiempo", snowglobe: "Globo de nieve",
  carta: "Carta interactiva con recuerdos", casa: "Diseña nuestra casita rosada", acuerdo: "Acuerdo de amor para firmar",
  pelicula: "Película de nosotros", experiencia: "Experiencia interactiva (días 18 a 24)",
};

export const DEFAULT_BLOCK_DATA: Record<BlockType, Record<string, unknown>> = {
  mission: { imageSource: "/images/dia-03-love.jpg", editable: true },
  title: { text: "Un título para esta sorpresa" }, subtitle: { text: "Un detalle para ti" },
  text: { text: "Escribe aquí. Puedes usar **negrita** y *cursiva*." },
  letter: { salutation: "Mi amor,", text: "Escribe aquí tu carta...", signature: "Con amor, Ricardo" },
  image: { mediaId: "", caption: "" }, gallery: { mediaIds: [], captions: [] },
  album: { mediaIds: [], captions: [], title: "Un álbum de los dos" },
  audio: { mediaId: "", title: "Una nota para escucharte" },
  video: { mediaId: "", title: "Un momento para guardar" },
  link: { label: "Abrir enlace", url: "https://" },
  music: { title: "Una canción para ti", note: "Escúchala cuando quieras", url: "https://" },
  button: { label: "Toca aquí", reveal: "Esto es solo para ti." },
  divider: { symbol: "✦" }, quote: { text: "Una frase nuestra", by: "" },
  voucher: { title: "Vale por un abrazo", detail: "Sin fecha de vencimiento" },
  poll: { question: "¿Qué te gustaría elegir?", options: ["Opción uno", "Opción dos"], editable: true },
  question: { question: "¿Qué te gustaría contarme?", placeholder: "Escribe aquí...", editable: true },
  multi: { question: "Elige tus favoritos", options: ["Primero", "Segundo", "Tercero"], editable: true },
  quiz: { question: "Una pregunta para ti", options: ["Uno", "Dos", "Tres"], editable: true },
  truth: { question: "Una afirmación para pensar", options: ["Verdadero", "Falso"], editable: true },
  rating: { question: "¿Qué tanto te gustó?", max: 5, editable: true },
  imageVote: { question: "¿Cuál prefieres?", mediaIds: [], editable: true },
  reaction: { label: "Te mando un corazón", editable: true },
  message: { question: "Déjame un mensajito", editable: true },
  wish: { question: "Un deseo para el próximo año", editable: true },
  hidden: { cover: "Toca para descubrir", text: "Una sorpresa para ti" },
  reasons: { items: ["Tu risa", "Tu forma de querer", "Lo bien que se siente hablar contigo"] },
  drawing: { prompt: "Dibuja o firma algo para guardar", editable: true },
  countdown: { target: "2026-12-24T00:00:00-05:00", label: "Falta poquito" },
  scratch: { cover: "Raspa con el dedo", reveal: "Siempre pienso en ti" },
  puzzle: { mediaId: "", pieces: 9, fallback: "Un pequeño rompecabezas para ti" },
  constellation: { items: ["Te pienso", "Te elijo", "Te abrazo", "Te quiero"], finalTitle: "Una canción que me llevó a ti", videoSource: "", videoTitle: "Una canción para ti", videoCaption: "Dale play cuando estés tranquila ♡", finalNote: "Cada lucecita guarda algo bonito de nosotros. ♡" },
  garden: { items: ["Tu ternura", "Tu risa", "Tu paciencia", "Tu manera de ser"] },
  envelope: { salutation: "Mi amor,", text: "Una carta escondida para ti.", signature: "Ricardo" },
  universe: { items: ["Un planeta para tus sueños", "Otro para tus sonrisas", "Uno para nosotros"] },
  memory: { pairs: ["♡", "✦", "☾", "❀", "♪", "☕"] },
  hug: { text: "Te abrazo fuerte, aunque estemos lejos." },
  polaroids: { mediaIds: [], captions: ["Un recuerdo que quiero guardar"] },
  roulette: { items: ["Un abrazo", "Una carta", "Una canción", "Un beso"] },
  kisses: { text: "Uno más para ti" },
  player: { mediaId: "", title: "Escucha esto cuando quieras" },
  book: { pages: ["Un capítulo de nuestra historia", "Lo que me gusta de estar contigo", "Lo que sueño para nosotros"] },
  hiddenHearts: { items: ["Aquí estoy", "Te pienso", "Te quiero"] },
  capsule: { question: "¿Qué deseo quieres guardar para nuestro futuro?", editable: true },
  vela: { nombre: "Ana", firma: "Ricardo", lineas: ["Enciendo esta velita pensando en ti."], deseos: ["Que nunca se apague tu sonrisa."], photos: [], captions: [], positions: [] },
  boleto: { nombre: "Ana", firma: "Ricardo", encuentro: "2026-12-19", incluye: ["Un abrazo largo, de esos que no se sueltan hasta que tú digas.", "Un plan bonito que tú elijas para compartir juntos.", "Un ratito sin afán para hablar, reírnos y estar cerquita."], coupon: "Con este boleto tienes un cupón para pedirme un plan o un detalle que te haga ilusión cuando nos veamos el 19. Tú eliges y yo lo preparo con todo mi cariño. TE AMO, Ana. ♡" },
  snowglobe: { nombre: "Ana", firma: "Ricardo", reunion: "2026-12-19", intro: "Agita el globito, mi amor. Cada vez que se mueva la nieve sale uno de esos planes que me hace ilusión hacer contigo. ♡", planes: ["Volver a verte el 19 y darte ese abrazo que te debo.", "Ir por algo rico y hablar de cualquier bobada.", "Tomarnos fotos para acordarnos de ese día.", "Reírnos juntos por cualquier bobada.", "Quedarme contigo un ratico más, aunque ya se haya acabado el plan.", "Seguir haciendo recuerdos así, poquito a poquito."], finalNote: "Lo que más quiero ahora es verte el 19, abrazarte mucho y pasar ese ratico contigo. Ya te extraño, pero saber que falta poquito me tiene feliz. Te amo demasiado, mi niña. ♡" },
  carta: { nombre: "Ana", firma: "Ricardo", anio: 2026, encuentros: [5, 19], fotos: ["/images/day-13/foto-1.jpg", "/images/day-13/foto-2.jpg", "/images/day-13/foto-3.jpg", "/images/day-13/foto-4.jpg"], carta: ["Mi vida hermosa:", "Hoy quise escribirte una carta de verdad, hablándote como te hablo todos los días.", "Ya viste los números, pero lo que no sale ahí es lo que siento cada vez que me escribes. Contigo hablar se volvió mi parte favorita del día.", "Estar lejos de ti es lo más difícil que me ha tocado. Cada vez que cuelgo una llamada se siente la distancia, y cada vez que te veo me cuesta soltarte. Pero también me enseñó que te elijo a ti, todos los días, aunque estemos lejos.", "Me dedicaste una canción y me quedé pensando en lo que me querías decir. Te lo digo con toda sinceridad: yo pienso exactamente lo mismo. Algún día me quiero casar contigo.", "Quiero la casita rosada que me dijiste. Quiero llegar y que estés tú. Quiero que todos mis diciembres sean contigo.", "Gracias por quererme como me quieres, por tu paciencia, por esperarme y por creer en nosotros. No te prometo que todo sea perfecto, pero sí te prometo que voy a estar, siempre.", "Faltan pocos días para verte otra vez, y ya los estoy contando.", "Te amo, Ana. Más de lo que logro decirte.", "P. D.: duerme con Dios y la Virgen, como me dices tú casi todas las noches."], notaChat: "Estas cifras salen únicamente del chat que conservamos, del 5 de noviembre al 12 de diciembre de 2026. Después de una pelea borré el chat anterior y empezamos uno nuevo, así que aquí no aparecen los mensajes que hemos intercambiado desde entonces. ♡" },
  casa: { nombre: "Ana", firma: "Ricardo", fotos: ["/images/day-14/foto-1.jpg", "/images/day-14/foto-2.jpg", "/images/day-14/foto-3.jpg", "/images/day-14/foto-4.jpg"], editable: true },
  acuerdo: { nombre: "Ana", firma: "Ricardo", firmaImagen: "/images/day-16/monograma-ricardo.png", foto: "/images/day-16/foto.jpg", anio: 2026, encuentros: [19], clausulas: ["Nos vamos a decir «te amo» todos los días. Ya lo hacemos casi 50 veces al día, así que esta es fácil.", "Nos vamos a contar todo, lo bonito y lo difícil, y no nos vamos a dormir enojados.", "Aunque estemos lejos, nos vamos a cuidar: comer bien, descansar y avisarnos cuando lleguemos a casa.", "Cada vez que nos veamos, el primer abrazo es largo y ninguno lo suelta primero.", "Si uno de los dos está triste, el otro deja lo que esté haciendo y le contesta.", "Nos vamos a esforzar por vivir cerca algún día, en nuestra casita rosada.", "Todas las noches que podamos, nos despedimos con un «duerme con Dios y la Virgen» y un «que sueñes bonito».", "Algún día, cuando sea el momento, nos vamos a casar. Esta cláusula no tiene fecha de vencimiento."] },
  experiencia: { kind: "besitos", nombre: "Ana", firma: "Ricardo", mensajes: ["Un besito para ti ♡"] },
  pelicula: { nombre: "Ana", firma: "Ricardo", dia: 19, fotos: ["/images/day-17/foto-1.jpg", "/images/day-17/foto-2.jpg", "/images/day-17/foto-3.jpg", "/images/day-17/foto-4.jpg"] },
};

export function newBlock(type: BlockType): Block {
  return { id: crypto.randomUUID(), type, data: structuredClone(DEFAULT_BLOCK_DATA[type]) };
}

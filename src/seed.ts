import type { Block, BlockType, Gift } from "./shared";

type SeedBlock = [BlockType, Record<string, unknown>];
const gift = (day: number, internalName: string, title: string, cover: string, wrap: string, blocks: SeedBlock[], finalMessage = "Gracias por abrir este pedacito de mí."): Gift => ({
  day, internalName, title, unlockDate: `2026-12-${String(day).padStart(2, "0")}`,
  cover, palette: ["wine", "pine", "rose", "gold"][day % 4], wrap,
  animation: day === 24 ? "finale" : wrap === "envelope" ? "fold" : "ribbon",
  effects: "gentle", finalMessage,
  blocks: blocks.map(([type, data], i): Block => ({ id: `d${day}-b${i + 1}`, type, data })),
});

export const initialGifts: Gift[] = [
  gift(1, "Bienvenida", "24 días cerquita de ti", "heart", "envelope", [
    ["title", { text: "Feliz primer día de diciembre, mi princesa ♡" }],
    ["text", { text: "Holaaa, mi amor, mi niña hermosa. Preparé este rinconcito pensando en ti. Antes de abrir la primera sorpresa, ponte cómoda y dale play: hoy quería empezar diciembre hablándote cerquita." }],
    ["audio", { title: "Un mensajito de tu novio, solo para ti", source: "/audio/dia-01-bienvenida.mp3", caption: "Dale play cuando tengas un ratito tranquilo. Te mando un beso mientras me escuchas ♡" }],
    ["divider", { symbol: "❄  ♡  ✦  ♡  ❄" }],
    ["envelope", { salutation: "Mi niña hermosa,", text: "Me encantaría estar a tu ladito, despertarme contigo, abrazarte, darte muchos besitos y compartir hasta las cosas más pequeñas del día. Como la distancia todavía no nos deja, quise encontrar otra forma de hacerte sentir cerquita.\n\nDurante estos 24 días vas a tener algo bonito que esperar: sorpresitas cursis, otras para reírnos y algunas que ojalá te lleguen a ese corazoncito tan lindo. Disfruto imaginar tu carita cuando descubres lo que preparé y pensar que dices: «qué loco está mi novio».\n\nMe da rabia no poder atravesar la pantalla para abrazarte, pero me hace feliz que nos tengamos. Ojalá algún diciembre abramos un calendario así acostaditos juntos, sin extrañarnos ni contar los días. Mientras tanto, déjame acompañarte por aquí.\n\nTodo lo que encuentres lo hice pensando en ti, con muchísimo amor y con ganas de hacerte feliz. Y nada de trampitas para abrir los regalos antes de tiempo, ¿oíste? Te mando muchísimos besitos.", signature: "Te amo demasiado, mi vida.\nTu novio ♡" }],
    ["reasons", { items: ["Porque tu sonrisa me alegra hasta desde lejos", "Porque me encanta hacerte sorpresitas", "Porque contigo hasta lo cotidiano se siente especial", "Porque eres mi niña hermosa", "Porque te amo con todo mi corazón"] }],
    ["hidden", { cover: "Psst… toca aquí antes de irte", text: "Te amo demasiado, mi vida. Feliz primer día de diciembre. Ya quiero que descubras la sorpresa de mañana ♡" }],
  ], "Bienvenida a nuestros 24 días de sorpresitas. Te amo, mi princesa ♡"),
  gift(2, "Razones", "Cosas que me gustan de ti", "heart", "box", [
    ["text", { text: "Toca cada corazón. Son cosas sencillas, pero de esas que se quedan conmigo." }],
    ["reasons", { items: ["Tu forma de reír", "La calma que me da hablar contigo", "Cómo haces especial un día cualquiera", "Tu manera de querer", "Que me dejas ser yo", "Que eres tú"] }],
  ]),
  gift(3, "Música", "Una canción en pausa", "note", "box", [
    ["music", { title: "Esa canción que quiero dedicarte", note: "Todavía puedo escoger la canción exacta desde el panel. Por ahora, piensa en la que pondríamos para acompañar una tarde tranquila.", url: "" }],
    ["question", { question: "Si hoy tuvieras que ponerle una canción a tu día, ¿cuál sería?", placeholder: "Me la puedes dejar aquí...", editable: true }],
  ]),
  gift(4, "Carta previa al encuentro", "Antes de mañana", "moon", "envelope", [
    ["letter", { salutation: "Mi amor,", text: "Mañana podremos estar cerca de verdad. Hoy quiero que descanses y sepas que me hace ilusión verte. No necesito un plan perfecto; me basta con compartir ese rato contigo.", signature: "Ricardo" }],
  ]),
  gift(5, "Primer encuentro", "Hoy el abrazo sí llega", "ribbon", "box", [
    ["text", { text: "Hoy por fin nos vemos. Guardé este regalo para que lo abras cuando quieras, antes o después de encontrarnos." }],
    ["voucher", { title: "Vale por un abrazo sin afán", detail: "Para usarlo hoy, tantas veces como quieras." }],
    ["polaroids", { mediaIds: [], captions: ["Aquí podrás guardar una foto de hoy cuando la tengamos."] }],
  ], "Ojalá podamos guardar este día con una sonrisa."),
  gift(6, "Recuerdos", "Un álbum por llenar juntos", "camera", "box", [
    ["album", { title: "Nuestros recuerdos", mediaIds: [], captions: [] }],
    ["text", { text: "No voy a inventar una foto que todavía no he puesto aquí. Este espacio queda listo para nuestros recuerdos de verdad." }],
  ]),
  gift(7, "Juego de memoria", "Encuentra las parejas", "spark", "box", [
    ["text", { text: "Un juego pequeño para pasar un rato bonito, sin horarios ni conexión compartida." }],
    ["memory", { pairs: ["♡", "✦", "☾", "❀", "♪", "☕"] }],
  ]),
  gift(8, "Jardín", "Un jardín para ti", "flower", "box", [
    ["garden", { items: ["Tu risa", "Tu curiosidad", "Tu ternura", "Lo bonito de hablar contigo", "Tu forma de cuidar"] }],
  ]),
  gift(9, "Abrazo", "Un abrazo que puedes llevar contigo", "heart", "box", [
    ["hug", { text: "Cierra un momento los ojos. Si estuviera ahí, te abrazaría así de fuerte." }],
  ]),
  gift(10, "Preguntas", "Unas preguntas para conocernos más", "moon", "box", [
    ["poll", { question: "¿Qué plan tranquilo te gustaría compartir conmigo?", options: ["Cocinar algo rico", "Caminar sin afán", "Escuchar música", "Mirar el cielo"], editable: true }],
    ["question", { question: "¿Qué cosa pequeña te ha hecho sonreír últimamente?", placeholder: "Cuéntamela si te nace...", editable: true }],
  ]),
  gift(11, "Nota de voz", "Una voz para cuando la necesites", "note", "box", [
    ["audio", { mediaId: "", title: "Una nota de voz especial" }],
    ["letter", { salutation: "Mientras llega el audio,", text: "Te dejo escrito algo que también quisiera decirte: estoy aquí, incluso en los días en que la distancia pesa un poco más.", signature: "Ricardo" }],
  ]),
  gift(12, "Constelación", "Bajo el mismo cielo", "star", "box", [
    ["constellation", { items: ["Te pienso", "Te admiro", "Te acompaño", "Te extraño", "Te elijo", "Te quiero"] }],
  ]),
  gift(13, "Cápsula de deseos", "Algo que queremos guardar", "moon", "box", [
    ["capsule", { question: "¿Qué deseo te gustaría dejar aquí para que lo leamos en otro momento?", editable: true }],
  ]),
  gift(14, "Raspa y descubre", "Una frase escondida", "spark", "box", [
    ["scratch", { cover: "Desliza el dedo para descubrir", reveal: "Me gusta la vida contigo en ella." }],
  ]),
  gift(15, "Cartas para estados de ánimo", "Abre la que necesites hoy", "letter", "envelope", [
    ["hidden", { cover: "Para un día difícil", text: "No tienes que poder con todo hoy. Respira; estoy contigo." }],
    ["hidden", { cover: "Para un día bonito", text: "Qué bueno que hoy tenga algo de luz. Me encanta imaginarte sonriendo." }],
    ["hidden", { cover: "Para cuando me extrañes", text: "Yo también te extraño. Esta distancia no cambia lo que siento." }],
  ]),
  gift(16, "Antes del segundo encuentro", "Ya falta poquito", "ribbon", "envelope", [
    ["letter", { salutation: "Ana,", text: "Mañana podremos vernos otra vez. Hoy solo quiero dejarte una cosa clara: tengo muchas ganas de estar contigo, sin pantalla y sin prisa.", signature: "Ricardo" }],
  ]),
  gift(17, "Segundo encuentro", "Otra vez cerquita", "heart", "box", [
    ["text", { text: "Hoy volvemos a vernos. Este regalo es para disfrutarlo en persona o abrirlo más tarde, cuando quieras recordarlo." }],
    ["voucher", { title: "Vale por elegir nuestro plan de hoy", detail: "Tú eliges; yo llevo las ganas de estar contigo." }],
    ["image", { mediaId: "", caption: "Aquí podrás poner una foto real de este día." }],
  ]),
  gift(18, "Después del encuentro", "Para después de vernos", "letter", "envelope", [
    ["letter", { salutation: "Mi amor,", text: "No voy a poner palabras en un momento que todavía no hemos vivido. Solo sé que, cuando vuelvas a leer esto, quiero que recuerdes que estar contigo siempre me deja algo bonito por dentro.", signature: "Ricardo" }],
  ]),
  gift(19, "Fecha especial", "Un día para nosotros", "star", "box", [
    ["text", { text: "Hoy quiero detenerme un instante y celebrar que estamos aquí. Cuando elijamos qué recuerdo guardar de esta fecha, este espacio será suyo." }],
    ["polaroids", { mediaIds: [], captions: ["Una foto, una frase o un recuerdo real pueden ir aquí."] }],
  ]),
  gift(20, "Promesas", "Un libro de promesas pequeñas", "book", "box", [
    ["book", { pages: ["Prometo escucharte de verdad, incluso cuando no sepamos qué decir.", "Prometo seguir buscando formas de estar cerquita, también en los días comunes.", "Prometo cuidar lo nuestro sin dejar de cuidar quién eres tú."] }],
  ]),
  gift(21, "Besitos", "Una máquina de besitos", "heart", "box", [
    ["kisses", { text: "Uno más para ti, mi amor." }],
  ]),
  gift(22, "Planes futuros", "Un plan para imaginar juntos", "moon", "box", [
    ["poll", { question: "¿Cuál de estos planes te ilusiona más?", options: ["Una escapada tranquila", "Cocinar juntos", "Una tarde de fotos", "Un día sin agenda"], editable: true }],
    ["question", { question: "¿Qué plan te gustaría agregar tú?", placeholder: "Tu idea va aquí...", editable: true }],
  ]),
  gift(23, "Cuando me extrañes", "Para leer cuando me extrañes", "letter", "envelope", [
    ["letter", { salutation: "Mi niña,", text: "Si hoy me extrañas, yo también estoy pensando en ti. No tienes que hacer nada para merecer cariño: este mensaje ya era tuyo desde antes de abrirlo. Léelo despacio las veces que quieras.", signature: "Ricardo" }],
    ["hug", { text: "Aquí va otro abrazo, por si el primero se quedó corto." }],
  ]),
  gift(24, "Navidad", "Mi Navidad también es contigo", "star", "box", [
    ["text", { text: "Llegamos a la última ventanita. Gracias por hacer espacio para estos pequeños regalos y por dejarme acompañarte de esta manera." }],
    ["constellation", { items: ["Cada carta", "Cada sonrisa", "Cada día", "Cada abrazo", "Todo lo que viene"] }],
    ["envelope", { salutation: "Ana,", text: "Feliz Navidad. Ojalá este calendario te haya hecho sentir un poquito más cerca de mí. Me gusta quererte en las formas grandes y en las pequeñas. Gracias por ser parte de mi diciembre.", signature: "Siempre tuyo, Ricardo" }],
  ], "Feliz Navidad, mi amor. Ojalá vengan muchos diciembres más."),
];

export const initialSettings = {
  recipient: "Ana",
  dedication: "Veinticuatro pequeñas formas de estar cerquita.",
  theme: "paper",
  signoff: "Con amor, Ricardo",
};

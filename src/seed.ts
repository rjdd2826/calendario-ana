import type { Block, BlockType, Gift } from "./shared";

type SeedBlock = [BlockType, Record<string, unknown>];
const gift = (day: number, internalName: string, title: string, cover: string, wrap: string, blocks: SeedBlock[], finalMessage = "Gracias por abrir este pedacito de mí.", background?: Gift["background"]): Gift => ({
  day, internalName, title, unlockDate: `2026-12-${String(day).padStart(2, "0")}`,
  cover, palette: ["wine", "pine", "rose", "gold"][day % 4], wrap, ...(background ? { background } : {}),
  animation: day === 24 ? "finale" : wrap === "envelope" ? "fold" : "ribbon",
  effects: "gentle", finalMessage,
  blocks: blocks.map(([type, data], i): Block => ({ id: `d${day}-b${i + 1}`, type, data })),
});

export const initialGifts: Gift[] = [
  gift(1, "Bienvenida", "24 días cerquita de ti", "heart", "envelope", [
    ["title", { text: "Feliz primer día, mi niña hermosa ♡" }],
    ["text", { text: "Diciembre ya empezó y preparé este rinconcito para sentirnos un poquito más cerca. Ponte cómoda y dale play: mi primer regalito para ti es mi voz." }],
    ["audio", { title: "Un mensajito de tu novio, solo para ti", source: "/audio/dia-01-bienvenida.mp3", caption: "Dale play cuando tengas un ratito tranquilo. Te mando un beso mientras me escuchas ♡" }],
    ["divider", { symbol: "❄  ♡  ✦  ♡  ❄" }],
    ["hug", { text: "Cierra tus ojitos un segundo, mi amor. Te mando un abrazo de esos largos que te debo. Te amo demasiado ♡" }],
    ["hidden", { cover: "Psst… toca aquí antes de irte", text: "Te amo demasiado, mi vida. Feliz primer día de diciembre. Ya quiero que descubras la sorpresa de mañana ♡" }],
  ], "Este primer abrazo viajaba envuelto en mi voz. Te amo, mi princesa ♡"),
  gift(2, "Nuestro primer encuentro", "El día que me terminé de enamorar", "camera", "envelope", [
    ["text", { text: "Guardé un recuerdo de ese día para ti. Toca el sobre y volvamos un momentico a nuestra primera vez juntos. ♡" }],
    ["hidden", { cover: "Abrir nuestro primer recuerdo", imageSource: "/images/dia-02-primera-foto.png", imageAlt: "Ana y Ricardo en su primera foto juntos", imageCaption: "Nuestra primera foto juntos · el día de nuestro primer encuentro", text: "Esta fue nuestra primera foto y el día que por fin nos vimos en persona. Ya me gustabas, pero ese día me terminaste de enamorar: tu hermosura y tu forma de ser me volvieron loco. Me encantas y nunca voy a olvidar ese día. ♡" }],
    ["divider", { symbol: "♡  ✦  ♡" }],
    ["text", { text: "Este corazón guarda palabras de nuestro chat: apodos y frases lindas que nos hemos dicho. Cada una cuenta un pedacito de lo nuestro y de lo que significa amarnos. Te amo demasiado, mi princesa. ♡" }],
    ["image", { source: "/images/dia-02-corazon-frases.png", caption: "Un pedacito de nuestras palabras, guardado en forma de corazón ♡" }],
  ], "Ese día empezó un recuerdo que siempre voy a llevar conmigo. Te amo demasiado, mi vida ♡"),
  gift(3, "Misión del cupón", "Un deseo en tus manos", "star", "box", [
    ["mission", { imageSource: "/images/dia-03-love.jpg", editable: true }],
  ], "Me encanta inventar formas de hacerte sonreír. Te amo demasiado, mi princesa ♡"),
  gift(4, "Nuestra constelación", "Bajo el mismo cielo", "star", "box", [
    ["text", { text: "Hoy vamos a encender unas lucecitas juntos. Toca cada estrella y descubre un pedacito de lo que me hace pensar en ti. Al final, el cielo va a guardar una canción que anoche me llevó derechito a ti. ♡" }],
    ["constellation", {
      items: [
        "Me haces reír hasta en los días más largos.",
        "Me encanta la forma tan bonita en que me hablas.",
        "Guardo con cariño cada cosa linda que me dices.",
        "Admiro tu forma de ser, tan tuya y tan especial.",
        "Hablar contigo hace que la distancia pese menos.",
        "Te extraño, pero también me siento muy afortunado de tenerte.",
        "Me ilusiona todo lo bonito que quiero vivir contigo.",
        "Te elijo y te amo, incluso desde lejos. ♡",
      ],
      finalTitle: "Anoche una canción me llevó a ti",
      videoSource: "https://www.youtube.com/watch?v=mMGZjwvBg5M",
      videoTitle: "Te hacen falta dos · Manuel Turizo",
      videoCaption: "Dale play cuando estés tranquila. Quería compartirla contigo ♡",
      finalNote: "Anoche escuché esta canción y me acordé de ti. Varias cositas de ella me hicieron pensar en cuánto te amo y en todos esos momentos bonitos que sueño compartir contigo: volver a vernos, abrazarte, bailar y reírnos juntos. Mientras sonaba, imaginé esos momentos a tu lado y quise guardarte la canción aquí. Te amo demasiado, mi niña hermosa. ♡",
    }],
  ], "Anoche la escuché y terminé pensando en ti. La música se acaba, pero yo sigo aquí, amándote y soñando con todo lo bonito que vamos a vivir juntos. ♡"),
  gift(5, "Primer encuentro", "Hoy el abrazo sí llega", "ribbon", "box", [
    ["text", { text: "Hoy por fin nos vemos. Guardé este regalo para que lo abras cuando quieras, antes o después de encontrarnos." }],
    ["voucher", { title: "Vale por un abrazo sin afán", detail: "Para usarlo hoy, tantas veces como quieras." }],
    ["polaroids", { mediaIds: [], captions: ["Aquí podrás guardar una foto de hoy cuando la tengamos."] }],
  ], "Ojalá podamos guardar este día con una sonrisa."),
  gift(6, "Fotos de ayer", "Ayer, en fotos", "camera", "box", [
    ["text", { text: "Ayer compartimos un día muy bonito. Sube aquí las fotos que nos tomamos juntos para guardar este recuerdo y volver a verlo cuando queramos. ♡" }],
    ["album", { title: "Nuestro álbum de ayer", mediaIds: [], captions: [] }],
  ], "Ayer terminó, pero aquí nos queda un pedacito para volver a mirarlo cuando queramos. Gracias por hacerlo tan bonito. ♡"),
  gift(7, "Juego de memoria", "Encuentra las parejas", "spark", "box", [
    ["text", { text: "Un juego pequeño para pasar un rato bonito, sin horarios ni conexión compartida." }],
    ["memory", { pairs: ["♡", "✦", "☾", "❀", "♪", "☕"] }],
  ]),
  gift(8, "Velita de diciembre", "Una luz encendida para ti", "flower", "box", [
    ["vela", {
      nombre: "Ana",
      firma: "Ricardo",
      lineas: [
        "Ana, esta noche de velitas enciendo una luz por ti.",
        "Dicen que las velitas se prenden para pedir deseos, y yo ya sé cuál es el mío: pasar la vida contigo.",
        "Quiero hacerte feliz en los días fáciles y también en los difíciles, abrazarte cuando el mundo pese y reírme contigo cuando todo salga mal.",
        "Aunque ahora nos separe la distancia, cada kilómetro me recuerda lo mucho que te amo. Te amo inconmensurablemente, Ana, más de lo que alcanzan a decir las palabras.",
        "Gracias por ser mi calma, mi risa y mi hogar.",
        "Hoy, mañana y en cada diciembre que nos toque: te amo.",
      ],
      deseos: [
        "Que nunca se apague tu sonrisa.",
        "Que cada diciembre lo encendamos juntos, y cada velita sea por algo que ya cumplimos.",
        "Que la distancia se vuelva cada vez más corta.",
        "Que te sientas amada todos los días, incluso en los grises.",
        "Que la vida entera nos alcance para querernos.",
      ],
      photos: ["/images/day-08/foto-1.jpg", "/images/day-08/foto-2.jpg", "/images/day-08/foto-3.jpg", "/images/day-08/foto-4.jpg"],
      captions: ["Mi lugar favorito", "Contigo todo se calma", "Besos sin prisa", "Mil días así"],
      positions: ["50% 40%", "72% 50%", "50% 50%", "50% 50%"],
    }],
  ], "Hoy enciendo esta lucecita por ti, por nosotros y por todos los diciembres bonitos que todavía nos esperan. Te amo demasiado, Ana. ♡", "midnight"),
  gift(9, "Abrazo", "Un abrazo que puedes llevar contigo", "heart", "box", [
    ["hug", { text: "Cierra un momento los ojos. Si estuviera ahí, te abrazaría así de fuerte." }],
  ]),
  gift(10, "Boleto al reencuentro", "Una fecha para volver a abrazarte", "plane", "box", [
    ["boleto", {
      nombre: "Ana",
      firma: "Ricardo",
      encuentro: "2026-12-19",
      incluye: [
        "Un abrazo largo, de esos que no se sueltan hasta que tú digas.",
        "Un plan bonito que tú elijas para disfrutar juntos.",
        "Un ratito sin afán para hablar, reírnos y estar cerquita.",
      ],
      coupon: "Con este boleto tienes un cupón para pedirme un plan o un detalle que te haga ilusión cuando nos veamos el 19. Tú eliges y yo lo preparo con todo mi cariño. TE AMO, Ana. ♡",
    }],
  ], "El 19 aterriza este vuelo y empieza nuestro reencuentro. Con este boleto tienes un cupón para pedirme un plan o un detalle que te haga ilusión cuando nos veamos; tú eliges y yo lo preparo con todo mi cariño. Te amo demasiado, Ana. ♡", "midnight"),
  gift(11, "Cajita musical", "Una melodía que me llevó a ti", "note", "box", [
    ["text", { text: "Anoche escuché esta canción y me acordé de ti. Su sonido de cajita me hizo querer guardarla para ti; también me recordó cuánto te amo y todas las cosas bonitas que quiero vivir a tu lado. ♡" }],
    ["audio", { source: "/audio/dia-11-cajita.mp3", title: "Una cajita de música para ti", caption: "Dale cuerda a la llave dorada y deja que esta melodía te acompañe. ♡", reunion: "2026-12-19" }],
  ], "Ya falta poquito para volver a vernos el 19 de diciembre. Te guardo un abrazo enorme y te amo demasiado, Ana. ♡", "midnight"),
  gift(12, "Nuestra casita de nieve", "Un montón de planes contigo", "snowglobe", "box", [
    ["snowglobe", {
      nombre: "Ana",
      firma: "Ricardo",
      reunion: "2026-12-19",
      intro: "Agita el globito, mi amor. Cada vez que se mueva la nieve sale uno de esos planes que me hace ilusión hacer contigo. ♡",
      planes: [
        "Volver a verte el 19 y darte ese abrazo que te debo.",
        "Ir por algo rico y hablar de cualquier bobada.",
        "Tomarnos fotos para acordarnos de ese día.",
        "Reírnos juntos por cualquier bobada.",
        "Quedarme contigo un ratico más, aunque ya se haya acabado el plan.",
        "Seguir haciendo recuerdos así, poquito a poquito.",
      ],
      finalNote: "Lo que más quiero ahora es verte el 19, abrazarte mucho y pasar ese ratico contigo. Ya te extraño, pero saber que falta poquito me tiene feliz. Te amo demasiado, mi niña. ♡",
    }],
  ], "Lo que más quiero es verte el 19 y disfrutar ese tiempo contigo sin afán. Ya falta poquito para volver a abrazarte. Te amo demasiado, Ana. ♡", "forest"),
  gift(13, "Carta para Ana", "Una carta para ti", "letter", "envelope", [
    ["carta", {
      nombre: "Ana",
      firma: "Ricardo",
      anio: 2026,
      encuentros: [5, 19],
      fotos: ["/images/day-13/foto-1.jpg", "/images/day-13/foto-2.jpg", "/images/day-13/foto-3.jpg", "/images/day-13/foto-4.jpg"],
      carta: [
        "Mi vida hermosa:",
        "Hoy quise escribirte una carta de verdad, hablándote como te hablo todos los días.",
        "Ya viste los números, pero lo que no sale ahí es lo que siento cada vez que me escribes. Contigo hablar se volvió mi parte favorita del día.",
        "Estar lejos de ti es lo más difícil que me ha tocado. Cada vez que cuelgo una llamada se siente la distancia, y cada vez que te veo me cuesta soltarte. Pero también me enseñó que te elijo a ti, todos los días, aunque estemos lejos.",
        "Me dedicaste una canción y me quedé pensando en lo que me querías decir. Te lo digo con toda sinceridad: yo pienso exactamente lo mismo. Algún día me quiero casar contigo.",
        "Quiero la casita rosada que me dijiste. Quiero llegar y que estés tú. Quiero que todos mis diciembres sean contigo.",
        "Gracias por quererme como me quieres, por tu paciencia, por esperarme y por creer en nosotros. No te prometo que todo sea perfecto, pero sí te prometo que voy a estar, siempre.",
        "Faltan pocos días para verte otra vez, y ya los estoy contando.",
        "Te amo, Ana. Más de lo que logro decirte.",
        "P. D.: duerme con Dios y la Virgen, como me dices tú casi todas las noches.",
      ],
      notaChat: "Estas cifras salen únicamente del chat que conservamos, del 5 de noviembre al 12 de diciembre de 2026. Después de una pelea borré el chat anterior y empezamos uno nuevo, así que aquí no aparecen los mensajes que hemos intercambiado desde entonces. ♡",
    }],
  ], "Estos números y recuerdos son solo una parte de todo lo que hemos vivido. Te amo demasiado, mi vida. ♡", "midnight"),
  gift(14, "Nuestra casita rosada", "Diseña nuestra casita rosada", "heart", "box", [
    ["casa", {
      nombre: "Ana",
      firma: "Ricardo",
      fotos: ["/images/day-14/foto-1.jpg", "/images/day-14/foto-2.jpg", "/images/day-14/foto-3.jpg", "/images/day-14/foto-4.jpg"],
      editable: true,
    }],
  ], "Cuando tengamos nuestra casita, voy a acordarme de cada detalle que elegiste hoy. Te amo demasiado, Ana. ♡", "midnight"),
  gift(15, "Cartas para estados de ánimo", "Abre la que necesites hoy", "letter", "envelope", [
    ["hidden", { cover: "Para un día difícil", text: "No tienes que poder con todo hoy. Respira; estoy contigo." }],
    ["hidden", { cover: "Para un día bonito", text: "Qué bueno que hoy tenga algo de luz. Me encanta imaginarte sonriendo." }],
    ["hidden", { cover: "Para cuando me extrañes", text: "Yo también te extraño. Esta distancia no cambia lo que siento." }],
  ]),
  gift(16, "Acuerdo de amor", "Un acuerdo para nosotros", "ribbon", "envelope", [
    ["acuerdo", {
      nombre: "Ana",
      firma: "Ricardo",
      firmaImagen: "/images/day-16/monograma-ricardo.png",
      foto: "/images/day-16/foto.jpg",
      anio: 2026,
      encuentros: [19],
      clausulas: [
        "Nos vamos a decir «te amo» todos los días. Ya lo hacemos casi 50 veces al día, así que esta es fácil.",
        "Nos vamos a contar todo, lo bonito y lo difícil, y no nos vamos a dormir enojados.",
        "Aunque estemos lejos, nos vamos a cuidar: comer bien, descansar y avisarnos cuando lleguemos a casa.",
        "Cada vez que nos veamos, el primer abrazo es largo y ninguno lo suelta primero.",
        "Si uno de los dos está triste, el otro deja lo que esté haciendo y le contesta.",
        "Nos vamos a esforzar por vivir cerca algún día, en nuestra casita rosada.",
        "Todas las noches que podamos, nos despedimos con un «duerme con Dios y la Virgen» y un «que sueñes bonito».",
        "Algún día, cuando sea el momento, nos vamos a casar. Esta cláusula no tiene fecha de vencimiento.",
      ],
    }],
  ], "Gracias por firmar conmigo este sueño, mi amor. Cada promesa la hago pensando en ti, en nosotros y en todo lo bonito que quiero vivir a tu lado. Te amo demasiado. ♡", "midnight"),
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

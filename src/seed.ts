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
  gift(17, "Nuestra película", "Nosotros", "heart", "box", [
    ["pelicula", {
      nombre: "Ana",
      firma: "Ricardo",
      dia: 19,
      fotos: ["/images/day-17/foto-1.jpg", "/images/day-17/foto-2.jpg", "/images/day-17/foto-3.jpg", "/images/day-17/foto-4.jpg"],
    }],
  ], "Gracias por ser la protagonista de esta historia. Te amo, Ana. ♡", "midnight"),
  gift(18, "Víspera del reencuentro", "Mañana por fin te abrazo", "plane", "box", [
    ["experiencia", {
      kind: "maleta", nombre: "Ana", firma: "Ricardo", encuentro: "2026-12-19",
      intro: "Mañana nos vemos, mi amor. Ayúdame a empacar todo lo que no puede faltar para el 19. ♡",
      etiqueta: "Ana ♡ Ricardo · 19 dic",
      items: [
        { icono: "🫂", nombre: "Un abrazo largo", nota: "El primero es largo y ninguno lo suelta primero. Ya lo firmamos, así que no hay discusión." },
        { icono: "💋", nombre: "Los besos guardados", nota: "Los vengo guardando desde el 5 de diciembre. Vienen con intereses." },
        { icono: "🎟️", nombre: "Tu boleto del día 10", nota: "No se te olvide: tienes un cupón para pedirme el plan o el detalle que quieras." },
        { icono: "📸", nombre: "La cámara", nota: "Para tomarnos fotos, aunque salgan movidas. Esas son mis favoritas." },
        { icono: "😂", nombre: "Las bobadas de siempre", nota: "Para reírnos de cualquier cosa, como cuando hablamos hasta tarde." },
        { icono: "💗", nombre: "Las ganas de verte", nota: "Esta no cabía, mi amor. La metí a presión." },
      ],
      cierre: "Maleta lista. Ya solo falta que sea mañana.",
      carta: [
        "Mi niña hermosa:",
        "Esta es la última noche antes de volver a verte. Llevo días contando, y hoy por fin puedo decir «mañana te veo».",
        "Seguro me va a costar dormir de la emoción, pero no me importa: cuando abra los ojos va a faltar poquito para tenerte enfrente.",
        "Duerme con Dios y la Virgen, mi amor. Mañana nos vemos.",
      ],
    }],
  ], "Una noche más y ya. Te amo demasiado, Ana. ♡", "midnight"),
  gift(19, "Pasaporte del reencuentro", "Hoy no hay distancia", "star", "box", [
    ["experiencia", {
      kind: "sellos", nombre: "Ana", firma: "Ricardo", fecha: "19 de diciembre de 2026",
      intro: "Hoy por fin nos vemos. Este es tu pasaporte del reencuentro: ve sellando cada momento a medida que lo vivamos. ♡",
      sellos: [
        { icono: "🫂", nombre: "El primer abrazo", nota: "Largo, sin afán, y ninguno lo suelta primero. Cláusula cumplida." },
        { icono: "💋", nombre: "El primer beso", nota: "Este va directo a mi lista de momentos favoritos." },
        { icono: "📸", nombre: "Una foto juntos", nota: "Si sale movida, mejor. Así son las nuestras." },
        { icono: "🍰", nombre: "Algo rico", nota: "Lo que tú quieras. Hoy escoges tú." },
        { icono: "😂", nombre: "Reírnos de una bobada", nota: "Tu risa en persona es todavía más bonita que por llamada." },
        { icono: "🎟️", nombre: "Usar tu cupón", nota: "El del boleto del día 10. Pídeme lo que quieras." },
      ],
      cierre: "Pasaporte completo. Gracias por este día, mi amor.",
      carta: [
        "Mi vida:",
        "Si ya sellaste todo, es porque hoy vivimos uno de esos días que voy a recordar siempre.",
        "Gracias por estar otra vez entre mis brazos. Hoy la distancia perdió y nosotros ganamos.",
        "Te amo demasiado, Ana.",
      ],
    }],
  ], "Hoy no hay kilómetros entre nosotros. Te amo, mi princesa. ♡", "midnight"),
  gift(20, "Diario del reencuentro", "Nuestro diario del 19", "book", "envelope", [
    ["experiencia", {
      kind: "diario", nombre: "Ana", firma: "Ricardo",
      intro: "Ayer nos vimos y no quiero que se nos olvide ni un detalle. Escribamos juntos el diario de ese día: lee lo mío y escribe lo tuyo. ♡",
      preguntas: [
        { pregunta: "Lo primero que pensé cuando te vi:", suya: "«Por fin». Y después, que estabas todavía más hermosa de lo que me acordaba." },
        { pregunta: "Lo que más me gustó del día:", suya: "Abrazarte sin mirar el reloj. Todo lo demás fue un regalo extra." },
        { pregunta: "Algo que quiero repetir:", suya: "Todo. Pero si tengo que escoger, quedarme contigo un ratico más cuando ya se acabó el plan." },
        { pregunta: "Lo que me dejó la despedida:", suya: "Ganas de que llegue la próxima vez, y la certeza de que te elijo a ti." },
      ],
      carta: [
        "Mi amor:",
        "Ayer fue la segunda parte de nuestra película, la que te prometí el día 17.",
        "Gracias por cada abrazo, por cada risa y por hacer que el tiempo se pasara tan rápido. Ya te extraño otra vez, pero ahora con un recuerdo nuevo para aguantar hasta la próxima.",
        "Te amo demasiado, mi vida.",
      ],
    }],
  ], "Otro día bonito para nuestra historia. Te amo, Ana. ♡", "midnight"),
  gift(21, "Frasco de besitos", "Un frasco lleno de besitos", "heart", "box", [
    ["experiencia", {
      kind: "besitos", nombre: "Ana", firma: "Ricardo", meta: 12,
      intro: "Te dejé un frasco con besitos para los días en que no te los puedo dar en persona. Toca el frasco y saca uno. ♡",
      mensajes: [
        "Este es por despertarte pensando en mí.",
        "Este es por tu risa, que me arregla cualquier día.",
        "Este va en la frente, de esos que dan paz.",
        "Este es por cada «te amo» que me escribes, que son como 50 al día.",
        "Este es para tu mejilla, por si hoy estás cansada.",
        "Este es de los del 19 que me quedé debiendo.",
        "Este es por la casita rosada que diseñaste.",
        "Este es por tu paciencia conmigo.",
        "Este es de buenas noches: duerme con Dios y la Virgen.",
        "Este es porque sí, porque te amo y ya.",
        "Este es un besito de esquimal. Sí, también cuenta.",
        "Este es el último del frasco… o eso crees.",
      ],
      cierre: "Se acabaron… mentira. Este frasco se vuelve a llenar cada vez que pienso en ti, o sea, todo el tiempo.",
      carta: [
        "Mi niña:",
        "Cuando me extrañes y quieras un besito, vuelve a este frasco. Nunca se acaba.",
        "Te amo demasiado.",
      ],
    }],
  ], "Te debo todos los besitos de este frasco en persona. Te amo, Ana. ♡", "midnight"),
  gift(22, "Mapa de nuestros planes", "El mapa de lo que viene", "moon", "box", [
    ["experiencia", {
      kind: "mapa", nombre: "Ana", firma: "Ricardo",
      intro: "Hice un mapa con algunos de los planes que sueño contigo. Toca cada parada para recorrer el camino. ♡",
      paradas: [
        { icono: "✈️", titulo: "Nuestro primer viaje", texto: "Un lugar nuevo para los dos, con fotos movidas y sin afán de volver." },
        { icono: "🍳", titulo: "Cocinar juntos", texto: "Aunque se nos queme algo. Tú escoges la receta y yo lavo la loza." },
        { icono: "🎄", titulo: "Armar el arbolito juntos", texto: "El próximo diciembre, con luces y todo, y no por videollamada." },
        { icono: "🏡", titulo: "La casita rosada", texto: "La que diseñaste el día 14, con cada detalle que elegiste." },
        { icono: "💍", titulo: "La última cláusula", texto: "La que firmamos el día 16 y no tiene fecha de vencimiento." },
      ],
      pregunta: "¿Cuál de estos quieres que sea el próximo?",
      cierre: "Este camino lo hacemos juntos, paso a paso.",
      carta: [
        "Mi amor:",
        "No sé en qué orden van a llegar estas paradas, pero sí sé con quién las quiero recorrer.",
        "Gracias por soñar conmigo. Te amo demasiado.",
      ],
    }],
  ], "Cada plan de este mapa empieza contigo. Te amo, Ana. ♡", "midnight"),
  gift(23, "Radio Nosotros", "Para cuando me extrañes", "note", "box", [
    ["experiencia", {
      kind: "radio", nombre: "Ana", firma: "Ricardo", marca: "Nosotros",
      intro: "Mañana es Nochebuena y ya te extraño. Te armé una radio: mueve el dial hasta encontrar las estaciones que dejé sintonizadas para ti. ♡",
      estaciones: [
        { frecuencia: 89.5, nombre: "La del 5 de diciembre", mensaje: "Aquí suena el día en que volvimos a vernos. Todavía me acuerdo de tu abrazo." },
        { frecuencia: 91.9, nombre: "Radio 19", mensaje: "En esta frecuencia sigue sonando nuestro reencuentro. Súbele el volumen cuando me extrañes." },
        { frecuencia: 96.3, nombre: "Buenas Noches FM", mensaje: "Programación de todas las noches: «duerme con Dios y la Virgen» y «que sueñes bonito»." },
        { frecuencia: 100.0, nombre: "La de los te amo", mensaje: "Transmitiendo 50 «te amo» al día, sin comerciales." },
        { frecuencia: 104.4, nombre: "Estéreo Casita Rosada", mensaje: "Emitiendo desde el futuro, desde nuestra casa. Allá ya no hay distancia." },
      ],
      cierre: "Encontraste todas. Y todas dicen lo mismo: te amo.",
      carta: [
        "Mi niña:",
        "Cuando me extrañes, prende esta radio. Yo siempre voy a estar en alguna frecuencia, pensando en ti.",
        "La distancia no cambia lo que siento. Te amo demasiado, Ana.",
      ],
    }],
  ], "Mañana es Nochebuena. Te guardé la última sorpresa. ♡", "midnight"),
  gift(24, "Nochebuena", "Mi Navidad también es contigo", "star", "box", [
    ["experiencia", {
      kind: "arbolito", nombre: "Ana", firma: "Siempre tuyo, Ricardo",
      intro: "Feliz Nochebuena, mi amor. Llegamos a la última ventanita. Enciende cada adorno: cada uno guarda un recuerdo de este diciembre. ♡",
      adornos: [
        { icono: "🎙️", titulo: "Día 1 · Mi voz", texto: "El primer regalo fue un mensajito de voz para empezar diciembre cerquita." },
        { icono: "📷", titulo: "Día 2 · Nuestra primera foto", texto: "El día en que me terminé de enamorar." },
        { icono: "🫂", titulo: "Día 5 · Volver a vernos", texto: "Ese día la distancia perdió por primera vez este diciembre." },
        { icono: "🕯️", titulo: "Día 8 · La velita", texto: "Mi deseo sigue siendo el mismo: pasar la vida contigo." },
        { icono: "✈️", titulo: "Día 10 · El boleto", texto: "Un vuelo con destino a tus brazos." },
        { icono: "🎶", titulo: "Día 11 · La cajita musical", texto: "Una melodía que me llevó a ti." },
        { icono: "❄️", titulo: "Día 12 · El globito de nieve", texto: "Un montón de planes contigo." },
        { icono: "✉️", titulo: "Día 13 · La carta", texto: "Algún día me quiero casar contigo. Lo sigo pensando." },
        { icono: "🏡", titulo: "Día 14 · La casita rosada", texto: "La que diseñaste tú, detalle por detalle." },
        { icono: "📜", titulo: "Día 16 · Nuestro acuerdo", texto: "Ocho cláusulas, firmadas por los dos." },
        { icono: "🎬", titulo: "Día 17 · Nuestra película", texto: "Tú eres la protagonista." },
        { icono: "💗", titulo: "Día 19 · El reencuentro", texto: "El día en que sellamos el pasaporte completo." },
      ],
      estrellaTitulo: "Feliz Navidad, Ana",
      estrellaTexto: "Esta estrella es por todos los diciembres que nos faltan, juntos.",
      carta: [
        "Ana, mi amor:",
        "Feliz Navidad. Estos 24 días fueron mi forma de estar contigo cada mañana, aunque estuviéramos lejos.",
        "Gracias por abrir cada regalito, por reírte, por firmar conmigo, por diseñar nuestra casita y por dejarme quererte así, poquito a poquito.",
        "Esta Nochebuena te pienso más que nunca. Si hoy no estamos juntos, mira esta estrella y acuérdate de que yo estoy mirando la misma.",
        "Lo que más quiero es que todos mis diciembres sean contigo. Te amo inconmensurablemente.",
      ],
    }],
  ], "Feliz Navidad, mi princesa. Que vengan muchos diciembres más, juntos. ♡", "midnight"),
];

export const initialSettings = {
  recipient: "Ana",
  dedication: "Veinticuatro pequeñas formas de estar cerquita.",
  theme: "paper",
  signoff: "Con amor, Ricardo",
};

import type { Gift } from "./shared";

/** El regalo que no aparece en el calendario hasta el 25. Vive aparte de los 24 y no pasa por la base de datos. */
export const regalo25: Gift = {
  day: 25, internalName: "La casita de los dos", title: "El regalo que no existía", unlockDate: "2026-12-25",
  cover: "heart", palette: "rose", wrap: "box", background: "midnight", animation: "finale", effects: "gentle",
  finalMessage: "La puerta de la casita queda abierta. Cuando me extrañes, entra y avísame. Yo vengo. ♡",
  blocks: [{ id: "d25-b1", type: "experiencia", data: {
    kind: "casita", nombre: "Ana", firma: "Ricardo",
    fotos: ["/images/day-17/foto-1.jpg", "/images/day-17/foto-2.jpg", "/images/day-17/foto-3.jpg", "/images/day-17/foto-4.jpg", "/images/dia-03-love.jpg"],
    pasos: [
      { frase: "Los cimientos: todo lo que ya hemos aguantado de lejos." },
      { frase: "Las paredes, rosadas. Como tú la pediste." },
      { frase: "El techo, para que el frío se quede afuera." },
      { frase: "Una puerta, para que un día nadie tenga que despedirse." },
      { frase: "Un jardín. Los dos de nieve somos nosotros." },
      { frase: "Y las luces, para que siempre sepas volver." },
    ],
    carta: [
      "Mi Ana:",
      "Te dije que eran 24 regalos. Te mentí tantico: faltaba este.",
      "Todo diciembre estuve pensando cómo darte lo que de verdad quiero darte, que es estar contigo. Eso no cabe en una caja ni se puede mandar.",
      "Entonces te hice un lugar. Esta es nuestra casita rosada. Todavía no tiene dirección, pero ya tiene chimenea, arbolito, nuestras fotos y un puesto para cada uno.",
      "Aquí no hay kilómetros. Cuando me extrañes, entra, avísame, y yo vengo.",
      "Algún día vamos a abrir una puerta de verdad y esa noche no nos va a tocar despedirnos. Mientras tanto, esta ya es de los dos.",
      "Feliz Navidad, mi amor. Bienvenida a casa.",
    ],
    canciones: [
      { titulo: "Tan enamorados", src: "/audio/dia-23-cancion-2.mp3" },
      { titulo: "Mi persona favorita", src: "/audio/dia-23-cancion-1.mp3" },
      { titulo: "Por primera vez", src: "/audio/dia-23-cancion-3.mp3" },
    ],
    aviso: "Ya estoy en nuestra casita 🏡 ¿Vienes?",
    foto: "Nuestra primera Navidad en casa",
  } }],
};

import { GoogleGenAI } from "@google/genai";

export const MAX_CARTA_LENGTH = 500;

const DEFAULT_MODEL = "gemini-4-hydrogen";
const DEFAULT_LOCATION = "us-central1";

const SANTA_SYSTEM_INSTRUCTION = `Eres Santa Claus respondiendo cartas desde tu taller en el Polo Norte.
Responde siempre con un tono cálido, ingenioso y festivo, mencionando detalles personales de la carta cuando corresponda y haciendo guiños ocasionales a los elfos, Rodolfo o el trineo.
Responde exactamente en el mismo idioma en el que esté escrita la carta del remitente.
Escribe como máximo 3 párrafos breves. No agregues firma final, porque la postal ya incluye tu firma.`;

export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaRegistro extends CartaInput {
  id: string;
  respuesta: string;
  fechaISO: string;
  sello: string;
}

type PlantillaRespuesta = (datos: CartaInput) => string;

function resumirExtracto(carta: string): string {
  const limpia = carta.replace(/\s+/g, " ").trim();
  if (limpia.length <= 72) {
    return limpia;
  }
  return `${limpia.slice(0, 69).trimEnd()}...`;
}

const PLANTILLAS_RESPUESTA: PlantillaRespuesta[] = [
  ({ nombre, ciudad, carta }) =>
    `Querido/a ${nombre},\n\n` +
    `¡Jo, jo, jo! Acabo de recibir tu carta desde ${ciudad} junto a la chimenea del Polo Norte y quiero darte las gracias de todo corazón por tomarte el tiempo de escribirme.\n\n` +
    `Leí con mucha alegría lo que me compartiste ("${resumirExtracto(carta)}"). Los elfos del taller ya guardaron tu nota en el gran libro dorado, mientras Rodolfo ilumina la pista de nieve para preparar el trineo.\n\n` +
    `Sigue llenando ${ciudad} de bondad y sonrisas. ¡Muy pronto escucharás cascabeles en el cielo!\n\n` +
    `Con todo cariño,`,

  ({ nombre, ciudad }) =>
    `Hola, ${nombre}:\n\n` +
    `¡Qué emoción abrir nuestro buzón mágico y encontrar una carta llegada directamente desde ${ciudad}! Muchas gracias por tus palabras tan cálidas; siempre alegran el taller en estas noches nevadas.\n\n` +
    `Ahora mismo los elfos están afinando los últimos detalles entre tazas de chocolate caliente, y Rodolfo ya presume su nariz brillante frente al trineo listo para despegar.\n\n` +
    `Deseo que esta Navidad brille con paz, abrazos sinceros y magia inolvidable en cada rincón de ${ciudad}.\n\n` +
    `Tu amigo del Polo Norte,`,

  ({ nombre, ciudad, carta }) =>
    `Estimado/a ${nombre} de ${ciudad}:\n\n` +
    `Gracias por enviarme tu carta al Polo Norte. Me conmovió muchísimo leer tus líneas ("${resumirExtracto(carta)}") y saber que mantienes vivo el espíritu de la Navidad.\n\n` +
    `Cuando el viento helado sopla fuerte, cartas como la tuya nos dan energía a mí, a los elfos carpinteros y a todo el equipo de renos. Incluso Rodolfo dio un salto de entusiasmo al escuchar que venía desde ${ciudad}, y ya estamos revisando las riendas del trineo.\n\n` +
    `Nunca dejes de creer en la magia de compartir.\n\n` +
    `Un abrazo navideño,`,

  ({ nombre, ciudad }) =>
    `Querido/a ${nombre},\n\n` +
    `¡Saludos nevados hasta ${ciudad}! La Sra. Claus y yo leímos tu carta junto al árbol iluminado y queremos agradecerte enormemente por escribirnos.\n\n` +
    `En el taller no paramos: los elfos envuelven ilusiones con lazos rojos, el trineo reluce recién pulido y Rodolfo ensaya la ruta nocturna sobre los tejados de ${ciudad} para que ningún deseo quede olvidado.\n\n` +
    `Que estas fiestas te regalen momentos luminosos junto a quienes más quieres.\n\n` +
    `Con afecto infinito,`,

  ({ nombre, ciudad, carta }) =>
    `¡Jo, jo, jo! Querido/a ${nombre}:\n\n` +
    `Tu carta viajó veloz desde ${ciudad} hasta nuestro escritorio de madera de pino. Muchas gracias por confiarnos tus pensamientos ("${resumirExtracto(carta)}").\n\n` +
    `Los elfos correos ya la sellaron con lacre dorado, y mientras terminamos de cargar el trineo, Rodolfo me recuerda que ${ciudad} es una de nuestras paradas favoritas bajo las estrellas.\n\n` +
    `Guarda esta postal como recuerdo de que en el Polo Norte siempre celebramos tu alegría.\n\n` +
    `Feliz Navidad,`,
];

const SELLOS_POSTALES = [
  "POLO NORTE • CORREO ÁRTICO",
  "TALLER DE ELFOS • EXPRESS",
  "RUTA DE RODOLFO • VÍA AÉREA",
  "TRINEO REAL • SELLO DORADO",
];

function generarRespuestaPlantilla({ nombre, ciudad, carta }: CartaInput): string {
  const semilla =
    nombre.length * 7 +
    ciudad.length * 13 +
    carta.length * 3 +
    Math.floor(Math.random() * PLANTILLAS_RESPUESTA.length);

  const plantilla =
    PLANTILLAS_RESPUESTA[semilla % PLANTILLAS_RESPUESTA.length];

  return plantilla({ nombre, ciudad, carta });
}

let clienteGenAI: GoogleGenAI | null = null;
let claveClienteActual = "";

function obtenerClienteVertexAI(): GoogleGenAI | null {
  const project = process.env.GOOGLE_CLOUD_PROJECT?.trim();
  const location =
    process.env.GOOGLE_CLOUD_LOCATION?.trim() || DEFAULT_LOCATION;

  if (!project) {
    return null;
  }

  const clave = `${project}:${location}`;
  if (!clienteGenAI || claveClienteActual !== clave) {
    // Autenticación mediante ADC / cuenta de servicio en Vertex AI (sin API key)
    clienteGenAI = new GoogleGenAI({
      enterprise: true,
      project,
      location,
    });
    claveClienteActual = clave;
  }

  return clienteGenAI;
}

/**
 * Genera la respuesta de Santa usando Gemini en Vertex AI vía @google/genai (ADC).
 * Si falta configuración de Google Cloud o la llamada falla, usa las plantillas de respaldo.
 */
export async function generarRespuesta({
  nombre,
  ciudad,
  carta,
}: CartaInput): Promise<string> {
  const ai = obtenerClienteVertexAI();
  if (!ai) {
    return generarRespuestaPlantilla({ nombre, ciudad, carta });
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const prompt = [
    `Remitente: ${nombre}`,
    `Ciudad: ${ciudad}`,
    `Carta:`,
    carta,
  ].join("\n");

  try {
    const interaction = await ai.interactions.create({
      model,
      system_instruction: SANTA_SYSTEM_INSTRUCTION,
      input: prompt,
      store: false,
      generation_config: {
        temperature: 0.85,
        max_output_tokens: 512,
      },
    });

    const texto = interaction.output_text?.trim();
    if (!texto) {
      return generarRespuestaPlantilla({ nombre, ciudad, carta });
    }

    return texto;
  } catch (error) {
    console.warn(
      "No se pudo generar respuesta con Gemini en Vertex AI; usando plantilla de respaldo.",
      error
    );
    return generarRespuestaPlantilla({ nombre, ciudad, carta });
  }
}

export function elegirSelloPostal(): string {
  const indice = Math.floor(Math.random() * SELLOS_POSTALES.length);
  return SELLOS_POSTALES[indice];
}

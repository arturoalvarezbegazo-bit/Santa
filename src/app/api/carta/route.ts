import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { guardarCartaFirestore } from "@/lib/firestore";
import {
  elegirSelloPostal,
  generarRespuesta as generarRespuestaFallback,
  MAX_CARTA_LENGTH,
  type CartaRegistro,
} from "@/lib/santa";
import { guardarCarta, obtenerCartasRecientes } from "@/lib/store";

export const dynamic = "force-dynamic";

const GEMINI_MODEL = "gemini-3.8-flash";
const VERTEX_PROJECT_ID =
  process.env.GOOGLE_CLOUD_PROJECT?.trim() || "gdp-event-xkwfeh";
const VERTEX_LOCATION =
  process.env.GOOGLE_CLOUD_LOCATION?.trim() || "global";

const SANTA_SYSTEM_PROMPT = `Eres Papá Noel respondiendo cartas desde tu taller frente al mar en la costa peruana, en pleno verano.
Responde siempre con un tono cálido, ingenioso, criollo y festivo, mencionando detalles personales de la carta cuando corresponda y haciendo guiños ocasionales a tus duendes veraniegos (en BVD y sandalias), a Rodolfo (con lentes de sol) o a tu trineo tuneado (como una mototaxi navideña o un caballito de totora).
Responde siempre en español peruano natural, sin importar el idioma en que te escriban.
Escribe como máximo 2 párrafos breves de dos o tres líneas. No agregues firma final, porque la postal ya incluye tu firma.`;

function leerTexto(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : "";
}

async function generarRespuestaSanta({
  nombre,
  ciudad,
  carta,
}: {
  nombre: string;
  ciudad: string;
  carta: string;
}): Promise<string> {
  try {
    const ai = new GoogleGenAI({
      vertexai: true,
      project: VERTEX_PROJECT_ID,
      location: VERTEX_LOCATION,
    });

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Carta de ${nombre} desde ${ciudad}:\n\n${carta}`,
      config: {
        systemInstruction: SANTA_SYSTEM_PROMPT,
        temperature: 0.85,
        maxOutputTokens: 2048,
      },
    });

    const texto = response.text?.trim();
    if (texto) {
      return texto;
    }
  } catch (error) {
    console.warn(
      "Error al consultar Gemini en Vertex AI; usando plantilla de respaldo:",
      error
    );
  }

  return await Promise.resolve(
    generarRespuestaFallback({ nombre, ciudad, carta })
  );
}

export async function GET() {
  const cartas = obtenerCartasRecientes();

  return NextResponse.json(
    { cartas },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud no es un JSON válido." },
      { status: 400 }
    );
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json(
      { error: "Debes enviar un objeto con nombre, ciudad y carta." },
      { status: 400 }
    );
  }

  const datos = payload as Record<string, unknown>;
  const nombre = leerTexto(datos.nombre);
  const ciudad = leerTexto(datos.ciudad);
  const carta = leerTexto(datos.carta);

  if (!nombre) {
    return NextResponse.json(
      { error: 'El campo "Tu nombre" es obligatorio.' },
      { status: 400 }
    );
  }

  if (!ciudad) {
    return NextResponse.json(
      { error: 'El campo "Tu ciudad" es obligatorio.' },
      { status: 400 }
    );
  }

  if (!carta) {
    return NextResponse.json(
      { error: 'El campo "Tu carta para Santa" no puede estar vacío.' },
      { status: 400 }
    );
  }

  if (carta.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres (actualmente tiene ${carta.length}).`,
      },
      { status: 400 }
    );
  }

  const respuesta = await generarRespuestaSanta({ nombre, ciudad, carta });

  let id = "";
  try {
    id = await guardarCartaFirestore({ nombre, ciudad, carta, respuesta });
  } catch (error) {
    console.error("Error al guardar la carta en Firestore:", error);
  }

  const registro: CartaRegistro = {
    id: id || crypto.randomUUID(),
    nombre,
    ciudad,
    carta,
    respuesta,
    fechaISO: new Date().toISOString(),
    sello: elegirSelloPostal(),
  };

  guardarCarta(registro);

  return NextResponse.json(
    {
      respuesta: registro.respuesta,
      carta: registro,
    },
    { status: 201 }
  );
}

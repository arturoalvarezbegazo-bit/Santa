import { FieldValue, Firestore, Timestamp } from "@google-cloud/firestore";

const COLECCION_CARTAS = "cartas";
const DEFAULT_PROJECT_ID = "gdp-event-xkwfeh";

export interface CartaFirestoreInput {
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
}

export interface CartaPublica {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
}

const globalForFirestore = globalThis as typeof globalThis & {
  __santaFirestore?: Firestore;
  __santaFirestoreProjectId?: string;
};

function obtenerFirestore(): Firestore {
  const projectId =
    process.env.GOOGLE_CLOUD_PROJECT?.trim() || DEFAULT_PROJECT_ID;

  if (
    !globalForFirestore.__santaFirestore ||
    globalForFirestore.__santaFirestoreProjectId !== projectId
  ) {
    // Autenticación automática mediante ADC / cuenta de servicio (sin API keys ni JSON)
    globalForFirestore.__santaFirestore = new Firestore({ projectId });
    globalForFirestore.__santaFirestoreProjectId = projectId;
  }

  return globalForFirestore.__santaFirestore;
}

function serializarCreatedAt(valor: unknown): string {
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (valor instanceof Date) {
    return valor.toISOString();
  }
  if (typeof valor === "string") {
    return valor;
  }
  return new Date().toISOString();
}

/**
 * Guarda una carta y la respuesta de Santa en la colección `cartas` de Firestore.
 */
export async function guardarCartaFirestore(
  datos: CartaFirestoreInput
): Promise<string> {
  const db = obtenerFirestore();
  const nivelEspirituNavideno = Math.floor(Math.random() * 10) + 1;

  const docRef = await db.collection(COLECCION_CARTAS).add({
    nombre: datos.nombre,
    ciudad: datos.ciudad,
    carta: datos.carta,
    respuesta: datos.respuesta,
    Nivel_espiritu_navideno: nivelEspirituNavideno,
    createdAt: FieldValue.serverTimestamp(),
  });

  return docRef.id;
}

/**
 * Obtiene las cartas más recientes ordenadas por `createdAt` descendente.
 * Devuelve únicamente `id`, `nombre`, `ciudad`, `respuesta` y `createdAt`.
 */
export async function obtenerCartasRecientesFirestore(
  limite = 20
): Promise<CartaPublica[]> {
  const db = obtenerFirestore();
  const snapshot = await db
    .collection(COLECCION_CARTAS)
    .orderBy("createdAt", "desc")
    .limit(limite)
    .select("nombre", "ciudad", "respuesta", "createdAt")
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt: serializarCreatedAt(data.createdAt),
    };
  });
}

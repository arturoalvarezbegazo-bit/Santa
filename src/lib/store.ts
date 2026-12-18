import type { CartaRegistro } from "./santa";

const MAX_CARTAS_EN_MEMORIA = 50;

const globalStore = globalThis as typeof globalThis & {
  __santaCartas?: CartaRegistro[];
};

function getBuffer(): CartaRegistro[] {
  if (!globalStore.__santaCartas) {
    globalStore.__santaCartas = [];
  }
  return globalStore.__santaCartas;
}

/** Agrega una carta al inicio del historial en memoria del servidor. */
export function guardarCarta(registro: CartaRegistro): void {
  const buffer = getBuffer();
  buffer.unshift(registro);
  if (buffer.length > MAX_CARTAS_EN_MEMORIA) {
    buffer.length = MAX_CARTAS_EN_MEMORIA;
  }
}

/** Devuelve las cartas recientes almacenadas en memoria (de más nueva a más antigua). */
export function obtenerCartasRecientes(): CartaRegistro[] {
  return [...getBuffer()];
}

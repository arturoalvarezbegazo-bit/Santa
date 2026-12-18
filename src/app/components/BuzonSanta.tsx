"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MAX_CARTA_LENGTH, type CartaRegistro } from "@/lib/santa";

type PestanaActiva = "postal" | "recientes";

interface CartaApiPublica {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
}

interface CartaVista {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  fechaISO: string;
  sello: string;
  carta?: string;
}

interface SugerenciaChip {
  etiqueta: string;
  texto: string;
}

const SUGERENCIAS_RAPIDAS: SugerenciaChip[] = [
  {
    etiqueta: "Agradecer el año",
    texto:
      "Querido Santa, quiero darte las gracias por un año lleno de aprendizajes, salud y momentos bonitos junto a las personas que amo.",
  },
  {
    etiqueta: "Deseo para mi familia",
    texto:
      "Esta Navidad te pido mucha paz, unión y alegría para mi familia y amigos. Que nunca nos falte una mesa cálida y motivos para sonreír.",
  },
  {
    etiqueta: "Saludar a Rodolfo y elfos",
    texto:
      "Espero que tú, la Sra. Claus, Rodolfo y todos los elfos del taller estén muy bien. ¡Les dejo galletas y leche listas para Nochebuena!",
  },
  {
    etiqueta: "Un sueño especial",
    texto:
      "Este año me esforcé mucho por ser amable y ayudar a los demás. Me encantaría recibir una sorpresa especial bajo el árbol.",
  },
];

function formatearFecha(fechaISO: string): string {
  const fecha = new Date(fechaISO);
  if (Number.isNaN(fecha.getTime())) {
    return "Polo Norte";
  }

  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(fecha);
}

export default function BuzonSanta() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [pestana, setPestana] = useState<PestanaActiva>("postal");
  const [enviando, setEnviando] = useState(false);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [postalActiva, setPostalActiva] = useState<CartaVista | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaVista[]>([]);

  useEffect(() => {
    let cancelado = false;

    async function cargarInicial() {
      try {
        const res = await fetch("/api/cartas", { cache: "no-store" });
        if (!res.ok || cancelado) return;
        const data = (await res.json()) as { cartas?: CartaApiPublica[] };
        if (!cancelado && Array.isArray(data.cartas)) {
          const mapeadas: CartaVista[] = data.cartas.map((item) => ({
            id: item.id,
            nombre: item.nombre,
            ciudad: item.ciudad,
            respuesta: item.respuesta,
            fechaISO: item.createdAt,
            sello: "POLO NORTE • CORREO ÁRTICO",
          }));
          setCartasRecientes(mapeadas);
        }
      } catch {
        // Silencioso al cargar inicial para no bloquear el formulario
      } finally {
        if (!cancelado) {
          setCargandoRecientes(false);
        }
      }
    }

    void cargarInicial();

    return () => {
      cancelado = true;
    };
  }, []);

  function aplicarSugerencia(textoSugerencia: string) {
    setError(null);
    setCarta((actual) => {
      const limpio = actual.trim();
      const esOtraSugerencia = SUGERENCIAS_RAPIDAS.some(
        (s) => s.texto === limpio
      );

      if (!limpio || esOtraSugerencia) {
        return textoSugerencia.slice(0, MAX_CARTA_LENGTH);
      }

      const combinado = `${limpio} ${textoSugerencia}`;
      return combinado.slice(0, MAX_CARTA_LENGTH);
    });
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError(
        "Por favor completa tu nombre, tu ciudad y tu carta antes de enviarla al Polo Norte."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARTA_LENGTH) {
      setError(
        `Tu carta supera el límite de ${MAX_CARTA_LENGTH} caracteres.`
      );
      return;
    }

    setEnviando(true);
    setPestana("postal");

    try {
      const esperaVisual = new Promise((resolve) => setTimeout(resolve, 650));
      const peticion = fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
        }),
      });

      const [res] = await Promise.all([peticion, esperaVisual]);
      const data = (await res.json()) as {
        respuesta?: string;
        carta?: CartaRegistro;
        error?: string;
      };

      const textoRespuesta = data.respuesta ?? data.carta?.respuesta;

      if (!res.ok || !textoRespuesta) {
        setError(
          data.error ?? "No pudimos entregar tu carta. Intenta nuevamente."
        );
        return;
      }

      const nuevaCarta: CartaVista = data.carta
        ? { ...data.carta, respuesta: textoRespuesta }
        : {
            id: crypto.randomUUID(),
            nombre: nombreLimpio,
            ciudad: ciudadLimpia,
            carta: cartaLimpia,
            respuesta: textoRespuesta,
            fechaISO: new Date().toISOString(),
            sello: "POLO NORTE • CORREO ÁRTICO",
          };

      setPostalActiva(nuevaCarta);
      setCartasRecientes((previas) => [nuevaCarta, ...previas].slice(0, 20));
      setCarta("");
    } catch {
      setError(
        "Hubo un problema de conexión con el Polo Norte. Intenta de nuevo."
      );
    } finally {
      setEnviando(false);
    }
  }

  const caracteresRestantes = MAX_CARTA_LENGTH - carta.length;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-start">
      {/* Panel izquierdo: Formulario */}
      <section
        aria-labelledby="titulo-formulario"
        className="lg:col-span-5 rounded-2xl border border-[#C99A3B]/45 bg-[#FCF6E8]/95 p-5 sm:p-7 shadow-[0_16px_38px_-18px_rgba(45,24,12,0.34)]"
      >
        <div className="mb-5 flex items-start justify-between gap-3 border-b border-[#DFC9A3] pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7A141D]">
              Correo Exprés
            </p>
            <h2
              id="titulo-formulario"
              className="mt-1 font-serif text-2xl font-bold text-[#143628]"
            >
              Escribe tu carta
            </h2>
          </div>
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C99A3B]/70 bg-[#F4E7CC] text-lg text-[#7A141D]"
          >
            ✉
          </span>
        </div>

        <form onSubmit={manejarEnvio} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="nombre"
              className="mb-1.5 block text-sm font-semibold text-[#221813]"
            >
              Tu nombre
            </label>
            <input
              id="nombre"
              name="nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Valeria Gómez"
              maxLength={80}
              required
              disabled={enviando}
              className="w-full rounded-xl border border-[#C9B086] bg-[#FFFDF8] px-3.5 py-2.5 text-base text-[#221813] placeholder:text-[#7D6A56] transition focus:border-[#7A141D] focus:outline-none focus:ring-2 focus:ring-[#B6842A]/35 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="ciudad"
              className="mb-1.5 block text-sm font-semibold text-[#221813]"
            >
              Tu ciudad
            </label>
            <input
              id="ciudad"
              name="ciudad"
              type="text"
              value={ciudad}
              onChange={(e) => setCiudad(e.target.value)}
              placeholder="Ej. Guadalajara"
              maxLength={80}
              required
              disabled={enviando}
              className="w-full rounded-xl border border-[#C9B086] bg-[#FFFDF8] px-3.5 py-2.5 text-base text-[#221813] placeholder:text-[#7D6A56] transition focus:border-[#7A141D] focus:outline-none focus:ring-2 focus:ring-[#B6842A]/35 disabled:opacity-60"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="carta"
                className="block text-sm font-semibold text-[#221813]"
              >
                Tu carta para Santa
              </label>
              <span
                className={`text-xs font-semibold tabular-nums ${
                  caracteresRestantes <= 40
                    ? "text-[#7A141D]"
                    : "text-[#5C4B3B]"
                }`}
              >
                {carta.length} / {MAX_CARTA_LENGTH}
              </span>
            </div>

            <textarea
              id="carta"
              name="carta"
              rows={5}
              value={carta}
              onChange={(e) => setCarta(e.target.value)}
              maxLength={MAX_CARTA_LENGTH}
              placeholder="Cuéntale a Santa cómo te fue este año, tus agradecimientos o tus mejores deseos..."
              required
              disabled={enviando}
              className="w-full resize-y rounded-xl border border-[#C9B086] bg-[#FFFDF8] px-3.5 py-2.5 text-base leading-relaxed text-[#221813] placeholder:text-[#7D6A56] transition focus:border-[#7A141D] focus:outline-none focus:ring-2 focus:ring-[#B6842A]/35 disabled:opacity-60"
            />
          </div>

          {/* Chips de sugerencias rápidas */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#5C4B3B]">
              Sugerencias rápidas
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGERENCIAS_RAPIDAS.map((chip) => (
                <button
                  key={chip.etiqueta}
                  type="button"
                  disabled={enviando}
                  onClick={() => aplicarSugerencia(chip.texto)}
                  className="rounded-full border border-[#C99A3B]/65 bg-[#F4E7CC] px-3 py-1.5 text-xs font-semibold text-[#4A2511] transition hover:border-[#7A141D] hover:bg-[#EAD4AA] focus:outline-none focus:ring-2 focus:ring-[#B6842A]/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  + {chip.etiqueta}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#7A141D]/40 bg-[#FBEAEA] px-3.5 py-2.5 text-sm font-medium text-[#6B1018]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C99A3B]/60 bg-[#7A141D] px-5 py-3 text-base font-semibold text-[#FFF8EA] shadow-sm transition hover:bg-[#610E15] focus:outline-none focus:ring-2 focus:ring-[#B6842A] focus:ring-offset-2 focus:ring-offset-[#FCF6E8] disabled:cursor-wait disabled:bg-[#8E3A41]"
          >
            {enviando
              ? "Enviando al Polo Norte..."
              : "Enviar carta al Polo Norte"}
          </button>
        </form>
      </section>

      {/* Panel derecho: Buzón postal navideño */}
      <section
        aria-label="Buzón postal navideño"
        className="lg:col-span-7 rounded-2xl border border-[#C99A3B]/45 bg-[#FCF6E8]/95 p-5 sm:p-7 shadow-[0_16px_38px_-18px_rgba(20,54,40,0.3)]"
      >
        <div className="mb-5 flex flex-col gap-3 border-b border-[#DFC9A3] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#143628]">
              Buzón Postal Navideño
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#221813]">
              {pestana === "postal" ? "Postal de Santa" : "Cartas recientes"}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Vistas del buzón"
            className="inline-flex rounded-xl border border-[#C99A3B]/50 bg-[#EFE2C6] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={pestana === "postal"}
              onClick={() => setPestana("postal")}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                pestana === "postal"
                  ? "bg-[#143628] text-[#FFF8EA] shadow-xs"
                  : "text-[#423226] hover:text-[#221813]"
              }`}
            >
              Postal de Santa
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={pestana === "recientes"}
              onClick={() => setPestana("recientes")}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                pestana === "recientes"
                  ? "bg-[#143628] text-[#FFF8EA] shadow-xs"
                  : "text-[#423226] hover:text-[#221813]"
              }`}
            >
              Cartas recientes ({cartasRecientes.length})
            </button>
          </div>
        </div>

        {pestana === "postal" ? (
          enviando ? (
            <div
              role="status"
              aria-live="polite"
              className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-[#B6842A] bg-[#F6EBD4] px-6 py-12 text-center"
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#D8B25C] bg-[#7A141D] text-2xl text-[#FFF8EA] shadow-sm animate-bounce">
                ❄
              </div>
              <p className="font-serif text-xl font-bold text-[#143628]">
                Los elfos están entregando tu carta...
              </p>
              <p className="mt-2 max-w-sm text-sm text-[#4D3D2F]">
                Rodolfo está preparando la ruta y Santa ya tomó su pluma dorada
                junto a la chimenea.
              </p>
            </div>
          ) : postalActiva ? (
            <article className="borde-sello-postal rounded-lg">
              <div className="borde-navideno-postal">
                <div className="relative overflow-hidden rounded-sm border border-[#B6842A]/65 bg-[#FFFDF6] px-5 pb-5 pt-9 sm:px-7 sm:pb-7 sm:pt-10">
                  {/* Guirnalda de luces de Navidad en el borde superior */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center"
                  >
                    <svg
                      viewBox="0 0 600 32"
                      preserveAspectRatio="none"
                      className="h-7 w-full"
                    >
                      <path
                        d="M0,4 Q75,20 150,6 T300,6 T450,6 T600,4"
                        fill="none"
                        stroke="#143628"
                        strokeWidth="2.5"
                      />
                      {[
                        { cx: 38, cy: 14, color: "#B91C1C", grupo: "a" },
                        { cx: 95, cy: 15, color: "#D97706", grupo: "b" },
                        { cx: 150, cy: 12, color: "#15803D", grupo: "a" },
                        { cx: 208, cy: 15, color: "#F59E0B", grupo: "b" },
                        { cx: 265, cy: 13, color: "#B91C1C", grupo: "a" },
                        { cx: 325, cy: 13, color: "#15803D", grupo: "b" },
                        { cx: 385, cy: 15, color: "#D97706", grupo: "a" },
                        { cx: 445, cy: 12, color: "#B91C1C", grupo: "b" },
                        { cx: 505, cy: 15, color: "#15803D", grupo: "a" },
                        { cx: 562, cy: 13, color: "#F59E0B", grupo: "b" },
                      ].map((luz, idx) => (
                        <g
                          key={idx}
                          style={{ color: luz.color }}
                          className={
                            luz.grupo === "a" ? "luz-navidad-a" : "luz-navidad-b"
                          }
                        >
                          <rect
                            x={luz.cx - 2.5}
                            y={luz.cy - 6}
                            width="5"
                            height="4"
                            rx="1"
                            fill="#143628"
                          />
                          <ellipse
                            cx={luz.cx}
                            cy={luz.cy + 2}
                            rx="5.5"
                            ry="7.5"
                            fill={luz.color}
                          />
                          <circle
                            cx={luz.cx - 1.5}
                            cy={luz.cy}
                            r="1.5"
                            fill="#FFFDF6"
                            opacity="0.7"
                          />
                        </g>
                      ))}
                    </svg>
                  </div>

                  {/* Encabezado de postal real con sello y matasellos */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-[#C9B086] pb-4">
                    <div>
                      <span className="inline-block rounded-full border border-[#B6842A]/60 bg-[#143628] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFF8EA]">
                        Tarjeta Postal • Polo Norte
                      </span>
                      <p className="mt-2.5 text-sm text-[#4D3D2F]">
                        Para:{" "}
                        <strong className="font-semibold text-[#221813]">
                          {postalActiva.nombre}
                        </strong>{" "}
                        <span className="text-[#6B5744]">
                          ({postalActiva.ciudad})
                        </span>
                      </p>
                    </div>

                    {/* Sello postal + matasellos */}
                    <div className="flex items-center gap-3">
                      <div
                        aria-hidden="true"
                        className="hidden sm:flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#7A141D]/65 text-center text-[9px] font-bold uppercase tracking-wider text-[#7A141D]/85 -rotate-12"
                      >
                        <span>Correo</span>
                        <span className="text-[10px]">Ártico</span>
                        <span>★</span>
                      </div>

                      <div className="border-2 border-dotted border-[#7A141D] bg-[#7A141D] p-1 shadow-xs">
                        <div className="border border-[#E6C77A]/70 bg-[#FAF1DC] px-3 py-2 text-right">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#7A141D]">
                            {postalActiva.sello}
                          </p>
                          <p className="mt-0.5 text-[11px] font-semibold text-[#143628]">
                            {formatearFecha(postalActiva.fechaISO)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cuerpo manuscrito de la respuesta de Santa */}
                  <div className="py-5">
                    <p className="whitespace-pre-line font-handwriting text-[23px] sm:text-[26px] leading-[1.42] text-[#221813]">
                      {postalActiva.respuesta}
                    </p>
                    <p className="mt-3 font-handwriting text-[27px] sm:text-[30px] font-bold text-[#7A141D]">
                      Santa Claus, Polo Norte
                    </p>
                  </div>

                  {/* Extracto de la carta enviada (solo disponible en la sesión actual) */}
                  {postalActiva.carta && (
                    <div className="mt-2 rounded-lg border border-[#DFC9A3] bg-[#F7EEDB] p-3.5 text-sm text-[#4A3A2C]">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#143628]">
                        Tu carta enviada:
                      </p>
                      <p className="mt-1 italic leading-relaxed text-[#2C2017]">
                        &ldquo;{postalActiva.carta}&rdquo;
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-[#C99A3B]/65 bg-[#F6EBD4] px-6 py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#C99A3B]/70 bg-[#FFFDF6] text-2xl text-[#7A141D]">
                ★
              </div>
              <h3 className="font-serif text-xl font-bold text-[#143628]">
                Tu postal desde el Polo Norte te espera
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4D3D2F]">
                Completa el formulario de la izquierda con tu nombre, tu ciudad
                y tu mensaje. En cuanto la envíes, Santa te responderá con una
                postal personalizada.
              </p>
            </div>
          )
        ) : (
          /* Pestaña Cartas recientes */
          <div className="space-y-3">
            {cargandoRecientes ? (
              <div className="rounded-xl border border-[#DFC9A3] bg-[#F6EBD4] p-8 text-center text-sm text-[#4D3D2F]">
                Consultando el libro de correspondencia del Polo Norte...
              </div>
            ) : cartasRecientes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#C99A3B]/65 bg-[#F6EBD4] p-8 text-center">
                <p className="font-serif text-lg font-semibold text-[#143628]">
                  El buzón está esperando la primera carta
                </p>
                <p className="mt-1.5 text-sm text-[#4D3D2F]">
                  Cuando envíes una carta al Polo Norte aparecerá aquí para que
                  puedas volver a leer tu postal cuando quieras.
                </p>
              </div>
            ) : (
              <ul className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {cartasRecientes.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-[#DFC9A3] bg-[#FFFDF6] p-4 transition hover:border-[#B6842A]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#221813]">
                          {item.nombre}{" "}
                          <span className="font-normal text-[#5C4B3B]">
                            desde {item.ciudad}
                          </span>
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#6B5744]">
                        {formatearFecha(item.fechaISO)}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#382B21]">
                      &ldquo;{item.carta ?? item.respuesta}&rdquo;
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EDE0C8] pt-2.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#143628]">
                        {item.sello}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPostalActiva(item);
                          setPestana("postal");
                        }}
                        className="text-xs font-semibold text-[#7A141D] underline decoration-[#B6842A]/70 underline-offset-4 hover:text-[#5B0D14]"
                      >
                        Ver postal de Santa
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

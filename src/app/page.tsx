import BuzonSanta from "./components/BuzonSanta";
import NieveSutil from "./components/NieveSutil";

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col overflow-x-hidden">
      <NieveSutil />

      <header className="relative z-10 border-b-2 border-[#C99A3B]/45 bg-[#143628] text-[#FAF3E3] shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-full border border-[#D8B25C]/60 bg-[#7A141D] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFF8EA]">
              Polo Norte • Correo Ártico
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E6C77A]">
              Edición Navideña
            </span>
          </div>

          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#FFF8EA] sm:text-4xl">
            La Correspondencia de Santa
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#EADFC8] sm:text-base">
            Envía tu carta directa al taller del Polo Norte y recibe una postal
            navideña manuscrita desde la chimenea de Santa Claus.
          </p>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <BuzonSanta />
      </main>

      <footer className="relative z-10 border-t border-[#C99A3B]/40 bg-[#EFE2C6]/90 py-4 text-center text-xs font-medium text-[#4A3828]">
        Servicio Postal del Polo Norte • Hecho con espíritu navideño
      </footer>
    </div>
  );
}

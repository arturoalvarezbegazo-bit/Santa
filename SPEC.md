# Especificación Técnica — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web interactiva con temática navideña que permite a cualquier persona escribir y enviar su carta al Polo Norte desde un formulario sencillo y recibir de inmediato una respuesta personalizada en formato de postal navideña, además de consultar las cartas enviadas recientemente.

El proyecto está estructurado desde cero para ejecutarse en contenedor y desplegarse en **Google Cloud Run**, integrando Gemini en Vertex AI mediante el SDK oficial `@google/genai` con respaldo automático a plantillas festivas.

---

## 2. Stack técnico

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, `output: "standalone"`, `cacheComponents: true`)
- **Lenguaje:** TypeScript `^5`
- **UI y Estilos:** React `19.3.1`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), fuentes de Google (`Fraunces`, `Plus Jakarta Sans` y `Caveat` manuscrita vía `next/font/google`)
- **Backend:** Next.js Route Handlers (`src/app/api/carta/route.ts`)
- **IA Generativa:** SDK oficial `@google/genai` (`^3.9.0`) configurado para Vertex AI / Gemini platform mediante ADC (sin API keys), modelo por defecto `gemini-4-hydrogen`
- **Calidad de código:** ESLint (`eslint-config-next`)
- **Contenedor y despliegue:** Docker multi-etapa (`node:22-alpine`), puerto `8080`, `HOSTNAME="0.0.0.0"`, preparado para Google Cloud Run

---

## 3. Funcionalidades

### Formulario de envío
- Ubicado en el panel izquierdo (`src/app/components/BuzonSanta.tsx`).
- Incluye 3 campos obligatorios:
  - **Tu nombre** (máximo 80 caracteres en el input).
  - **Tu ciudad** (máximo 80 caracteres en el input).
  - **Tu carta para Santa** (máximo **500 caracteres** con contador en tiempo real `X / 500`).
- **Sugerencias rápidas (chips):** botones que insertan o complementan textos navideños predefinidos en el área de la carta.
- **Validación:** comprueba tanto en cliente como en servidor (`POST /api/carta`) que los 3 campos no estén vacíos y que la carta no exceda los 500 caracteres.
- **Estado de carga:** al enviar con **"Enviar carta al Polo Norte"**, bloquea el formulario y muestra en el buzón el mensaje `"Los elfos están entregando tu carta..."`.

### Postal de Santa
- Ubicada en la primera pestaña (**"Postal de Santa"**) del buzón postal navideño (panel derecho).
- Presenta un estado inicial de bienvenida antes del primer envío.
- Tras recibir la respuesta de `POST /api/carta`, renderiza una postal con borde perforado tipo sello postal (`.borde-sello-postal`), marco interior dorado, estampilla y matasellos circular `"Correo Ártico"`, destinatario (`nombre` y `ciudad`), el mensaje de Santa en tipografía manuscrita (`Caveat`), la firma **"Santa Claus, Polo Norte"** y un extracto de la carta enviada.

### Ambientación y legibilidad
- **Paleta y papel antiguo:** tonos rojo oscuro (`#7A141D`), verde pino (`#143628`) y dorado (`#B6842A` / `#C99A3B`) sobre fondo de papel de carta antiguo (`#F3E8D2`) con tinta oscura (`#221813`) para mantener alto contraste.
- **Nieve sutil (`src/app/components/NieveSutil.tsx`):** animación CSS en el fondo (`z-0`, `pointer-events: none`) usando `transform: translate3d(...)`, con menor densidad en celular (`hidden sm:block` en parte de los copos) y desactivación automática bajo `prefers-reduced-motion: reduce`.

### Cartas recientes
- Ubicada en la segunda pestaña (**"Cartas recientes"**) del buzón postal navideño.
- Consulta `GET /api/carta` al cargar la página y se actualiza automáticamente al enviar nuevas cartas.
- Muestra el listado de cartas almacenadas en memoria (hasta 50, ordenadas de la más reciente a la más antigua) con nombre, ciudad, fecha, extracto y un botón **"Ver postal de Santa"** para abrir esa postal en la pestaña principal.

---

## 4. Estructura de archivos

```text
d:\Santa\
├── .dockerignore                 # Excluye node_modules, .next, .git, .env*, etc. de Docker
├── .gcloudignore                 # Excluye archivos innecesarios al desplegar con gcloud
├── .gitignore                    # Reglas estándar de Next.js + exclusión de .env*
├── Dockerfile                    # Build multi-etapa para Cloud Run (puerto 8080, 0.0.0.0)
├── SPEC.md                       # Especificación técnica de la aplicación
├── next.config.ts                # Configuración de Next.js con output: "standalone"
├── package.json                  # Dependencias y scripts (dev, build, start, lint)
├── tsconfig.json                 # Configuración de TypeScript y alias @/*
├── public/                       # Recursos estáticos públicos
└── src/
    ├── lib/
    │   ├── santa.ts              # Tipos, MAX_CARTA_LENGTH, plantillas y generarRespuesta()
    │   └── store.ts              # Almacén en memoria del servidor (guardarCarta, obtenerCartasRecientes)
    └── app/
        ├── globals.css           # Tailwind CSS v4, papel antiguo, .borde-sello-postal y @keyframes caer-nieve
        ├── layout.tsx            # Layout raíz (idioma es, fuentes Fraunces, Plus Jakarta Sans y Caveat)
        ├── page.tsx              # Página principal en dos paneles con encabezado verde pino y nieve de fondo
        ├── components/
        │   ├── BuzonSanta.tsx    # Componente cliente con formulario, chips, pestañas y postal manuscrita
        │   └── NieveSutil.tsx    # Animación ligera de nieve cayendo en el fondo
        └── api/
            └── carta/
                └── route.ts      # Route Handlers GET y POST /api/carta
```

---

## 5. Cómo correr en local

1. Instalar dependencias (si aún no están instaladas):
   ```bash
   npm install
   ```
2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
3. Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

Opcionalmente, para probar las respuestas con Gemini en local usando tus credenciales de Google Cloud (ADC):

```bash
gcloud auth application-default login
export GOOGLE_CLOUD_PROJECT="tu-proyecto"
export GOOGLE_CLOUD_LOCATION="us-central1"
export GEMINI_MODEL="gemini-4-hydrogen"
```

*(Si no se configuran estas variables o no hay credenciales ADC en local, la aplicación usa automáticamente las plantillas de respaldo).*

Comandos útiles de verificación:
- Comprobar tipos: `npx tsc --noEmit`
- Ejecutar linter: `npm run lint`
- Generar build de producción: `npm run build`

---

## 6. Cómo desplegar en Cloud Run

La aplicación incluye `output: "standalone"` en `next.config.ts`, un `Dockerfile` multi-etapa que escucha en `0.0.0.0:8080` y archivos `.dockerignore` / `.gcloudignore`.

### Despliegue directo desde el código fuente

```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --port 8080 \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=tu-proyecto,GOOGLE_CLOUD_LOCATION=us-central1,GEMINI_MODEL=gemini-4-hydrogen
```

La cuenta de servicio de ejecución de Cloud Run debe contar con el rol `roles/aiplatform.user` en el proyecto para autenticar contra Vertex AI mediante ADC sin usar API keys.

*(En PowerShell en Windows, si está restringida la ejecución de scripts `.ps1`, usar `gcloud.cmd` o habilitar `RemoteSigned` para el usuario actual).*

---

## 7. Decisiones tomadas

- **Generación de respuestas con Gemini en Vertex AI y respaldo (`src/lib/santa.ts`):** `generarRespuesta({ nombre, ciudad, carta })` utiliza el SDK oficial `@google/genai` (`new GoogleGenAI({ enterprise: true, project, location })` y `ai.interactions.create()`) autenticando por ADC / cuenta de servicio (sin API keys) y leyendo `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION` y `GEMINI_MODEL` (por defecto `gemini-4-hydrogen`). Se configura un `system_instruction` para que Santa responda cálido, ingenioso y festivo, en el mismo idioma de la carta y en máximo 3 párrafos. Si falta configuración o falla la llamada al modelo, se recurre automáticamente a las 5 plantillas en español como respaldo.
- **Almacenamiento en memoria (`src/lib/store.ts`):** las cartas recientes se guardan en un arreglo en memoria del servidor anclado a `globalThis` (con límite de 50 registros). Esto evita configurar una base de datos en esta primera versión, sabiendo que los datos se reinician cuando se reinicia o escala a cero la instancia en Cloud Run.
- **Compatibilidad con `cacheComponents: true` en Next.js 16:** el handler `GET /api/carta` invoca `await connection()` de `next/server` y devuelve `Cache-Control: no-store` para garantizar que la lista de cartas recientes siempre se evalúe en tiempo de ejecución y nunca quede prerenderizada estáticamente.
- **Build `standalone` en Docker multi-etapa:** reduce el tamaño final de la imagen de producción copiando únicamente `.next/standalone`, `.next/static` y `public/` bajo un usuario sin privilegios (`nextjs`).
- **Nieve animada en CSS puro (`src/app/components/NieveSutil.tsx`):** se optó por copos fijos animados únicamente con `transform: translate3d` (sin JavaScript ni `<canvas>`) y densidad reducida en pantallas pequeñas para cuidar la fluidez y la legibilidad en celular.

---

## 8. Pendientes

- **Persistencia permanente de cartas:** sustituir el almacén en memoria (`src/lib/store.ts`) por una base de datos gestionada (por ejemplo, Cloud Firestore, Cloud SQL o Redis) para conservar el historial entre reinicios y múltiples réplicas en Cloud Run.
- **Pruebas automatizadas:** agregar tests unitarios para `generarRespuesta` y pruebas de integración para `/api/carta` y el formulario.
- **Moderación y control de abuso:** incorporar sanitización/moderación de contenido y limitación de tasa (rate limiting) antes de abrir la aplicación a tráfico público masivo.

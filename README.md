# Clara — Analizador inteligente de documentos

Aplicación web en español para extraer texto de archivos PDF y TXT, generar un resumen y responder preguntas basadas en el documento.

## Requisitos

- Node.js 22.9 o posterior.
- Una clave de API de Gemini.
- Conexión a Internet para cargar PDF.js, las fuentes y el servicio de IA.

## Puesta en marcha

1. Copia `.env.example` como `.env`.
2. Añade tu clave en `GEMINI_API_KEY`. Puedes cambiar el modelo con `GEMINI_MODEL`, el modelo de respaldo con `GEMINI_FALLBACK_MODEL` y el puerto con `PORT`.
3. Inicia el servidor:

   ```bash
   npm start
   ```

4. Abre <http://localhost:3000>.

La clave de API se configura únicamente en el servidor; nunca se incluye en el código del navegador. No publiques el archivo `.env`. Si Gemini devuelve un error 503 por saturación, el servidor intenta automáticamente el modelo de respaldo. Si el servicio sigue ocupado, la interfaz muestra un aviso en español y recomienda volver a intentarlo más tarde.

## Publicar con GitHub Pages

GitHub Pages solo publica la parte visual; no ejecuta `server.js`. Para usar la IA, publica el backend como un servicio web de Node.js (por ejemplo, en Render) y configura allí `GEMINI_API_KEY` como variable secreta.

1. En Render, crea un **Web Service** desde este repositorio. Usa `npm install` como comando de compilación y `npm start` como comando de inicio.
2. En las variables de entorno del servicio, añade `GEMINI_API_KEY` y `FRONTEND_ORIGIN`. Para `FRONTEND_ORIGIN`, usa solo el origen de GitHub Pages, por ejemplo `https://usuario.github.io` (sin `/nombre-del-repositorio`).
3. Copia la URL pública del servicio, por ejemplo `https://mi-api.onrender.com`, y pégala en el atributo `content` de `<meta name="api-base-url">` en `index.html`.
4. Publica esos cambios en GitHub. GitHub Pages servirá la interfaz y esta enviará sus solicitudes al backend.

La URL del backend no es secreta; la clave de Gemini sí. No guardes la clave en `index.html`, `app.js` ni en GitHub Pages. Si el backend y la interfaz tienen dominios distintos, `FRONTEND_ORIGIN` debe coincidir exactamente con el origen de GitHub Pages.

En el plan gratuito de Render, el servicio se suspende tras 15 minutos sin actividad. La primera solicitud posterior puede tardar cerca de un minuto mientras el servidor vuelve a iniciarse.

## Uso

1. Selecciona o arrastra un archivo PDF o TXT (máximo 12 MB).
2. Revisa el texto extraído y pulsa **Analizar documento** para obtener un resumen, ideas principales, palabras clave y datos relevantes.
3. Escribe una pregunta sobre el documento y envíala para obtener una respuesta y citas breves cuando estén disponibles.
4. Usa **Limpiar documento** para empezar de nuevo.

Los PDF escaneados que no contienen una capa de texto requieren OCR antes de poder analizarlos. Se admiten documentos de hasta 80 000 caracteres; los archivos mayores deben dividirse.

## Privacidad

La extracción de texto de PDF y TXT ocurre en el navegador. Cuando solicitas un resumen o una respuesta, el texto extraído y la pregunta se envían desde el servidor al proveedor de IA configurado. No se guarda el documento en el servidor. Evita subir información sensible y consulta las condiciones de privacidad del proveedor de IA.

## Tecnologías

- HTML, CSS y JavaScript.
- PDF.js para extraer el texto de los PDF en el navegador.
- Node.js para servir la aplicación y proteger la clave de API.
- Gemini API (`generateContent`) para el resumen y las preguntas.

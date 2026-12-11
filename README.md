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

## Despliegue público con GitHub Pages y Render

GitHub Pages publica la interfaz, pero no ejecuta `server.js`. Render ejecuta el servidor Node.js y se comunica con Gemini. Ambos se necesitan para que el analizador funcione en Internet.

### 1. Publica el proyecto en GitHub

Sube los archivos de la aplicación a la rama `main`. No subas `.env`; el archivo está excluido por `.gitignore`. Puedes subir `.env.example`, que solo contiene nombres de configuración y valores de ejemplo.

### 2. Crea el servicio del servidor en Render

1. En Render, selecciona **New + > Web Service** e importa el repositorio de GitHub.
2. Selecciona la rama `main`. Si los archivos están en la raíz del repositorio, deja **Root Directory** vacío.
3. Configura **Build Command** como `npm install` y **Start Command** como `npm start`.
4. En **Environment**, añade:

   | Variable | Valor |
   | --- | --- |
   | `GEMINI_API_KEY` | Tu clave de Gemini. Añádela como variable privada de Render; no la publiques en GitHub. |
   | `FRONTEND_ORIGIN` | El origen de GitHub Pages, por ejemplo `https://usuario.github.io`, sin la ruta del repositorio ni una barra final. |

   `PORT` lo asigna Render automáticamente. `GEMINI_MODEL` y `GEMINI_FALLBACK_MODEL` son opcionales; el servidor tiene valores predeterminados.
5. Guarda y espera a que el servicio muestre **Live**. Copia su URL pública, por ejemplo `https://mi-api.onrender.com`.

### 3. Conecta la página con el servidor

En `index.html`, configura la URL de Render en el atributo `content` de `meta name="api-base-url"`:

```html
<meta name="api-base-url" content="https://mi-api.onrender.com">
```

No agregues una barra al final. Esta URL no es secreta. Guarda el cambio y súbelo a GitHub; Render y GitHub Pages volverán a desplegar el proyecto.

### 4. Activa GitHub Pages

En el repositorio, abre **Settings > Pages**. En **Build and deployment**, elige **Deploy from a branch**, selecciona `main` y la carpeta `/(root)`, y guarda. Cuando termine la publicación, abre la URL que muestra GitHub, normalmente `https://usuario.github.io/nombre-del-repositorio/`.

Prueba la aplicación desde esa dirección: carga un PDF o TXT y pulsa **Analizar documento**. `FRONTEND_ORIGIN` debe coincidir con el origen del sitio exactamente; en un sitio de proyecto, es `https://usuario.github.io`, no incluye `/nombre-del-repositorio`.

### Problemas habituales al publicar

- **`.env not found` en los logs de Render:** es normal. En producción, Render toma la clave de sus variables de entorno; no necesita el archivo `.env`.
- **Error de origen o CORS:** revisa que `FRONTEND_ORIGIN` sea exactamente el origen del sitio (protocolo y dominio, sin ruta ni barra final).
- **El servicio no inicia:** confirma que el comando de inicio sea `npm start`, no `npm install`.
- **Primera solicitud lenta:** el servicio gratuito de Render se suspende después de 15 minutos sin actividad. Al volver a recibir una solicitud puede tardar cerca de un minuto en iniciar.
- **Gemini muestra saturación:** puede estar ocupado por alta demanda. El servidor intenta el modelo alternativo; si sigue sin estar disponible, la página muestra un aviso para volver a intentar más tarde.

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

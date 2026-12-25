# Publicar

## 1. La web, sola

Con el repositorio en GitHub y Pages encendido (Settings > Pages > Source: GitHub Actions), cada cambio en `main`
que pasa las pruebas se publica en `https://diegofranciscog.github.io/doce/`. Funciona todo menos lo que necesita
el servidor: buscar en YouTube desde la app y crear enlaces para compartir.

En esa dirección el video se analiza con un solo hilo, porque GitHub Pages no permite las cabeceras que piden varios.

## 2. El servidor y la web juntos, en Cloudflare

Es gratis y no pide tarjeta. Hace falta una cuenta propia.

1. En el panel de Cloudflare, **Storage & databases > D1**, crear una base llamada `doce` y copiar su identificador.
2. En **My profile > API tokens**, crear un token con la plantilla *Edit Cloudflare Workers* y sumarle el permiso
   *D1: Edit*.
3. En GitHub, **Settings > Secrets and variables > Actions**:
   - secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`;
   - variable `D1_ID` con el identificador de la base.
4. En la pestaña **Actions**, lanzar *Publicar el servidor*.
5. Crear la variable `API_URL` con la dirección que quedó, por ejemplo `https://doce.usuario.workers.dev`. La usan la
   copia de GitHub Pages y las apps.

Para que la búsqueda de otras cámaras funcione dentro de la app:

1. En [Google Cloud](https://console.cloud.google.com/apis/library/youtube.googleapis.com) activar *YouTube Data API v3*
   y crear una clave limitada a esa API.
2. `cd apps/api && npx wrangler secret put YOUTUBE_KEY`

Sin la clave, la app abre la búsqueda en la página de YouTube.

## 3. Las apps

En **Actions > App para Android y iPhone** se compilan las dos. Al terminar quedan para descargar:

| Archivo | Para qué |
|---|---|
| `app-release.apk` | Instalar y probar en un Android |
| `app-release.aab` | Subir a Google Play, después de firmarlo |
| pantallas de iPhone y iPad | Las capturas de la ficha de App Store |

La firma es de quien publica y no está en el repositorio. Lo que pide cada tienda está en [tiendas.md](tiendas.md).

## Si algo se apaga

GitHub detiene las tareas programadas de un repositorio que pasa 60 días sin cambios. Se encienden otra vez con un
clic en la pestaña Actions. Mientras tanto la app sigue con la última lista que tenía y muestra su fecha.

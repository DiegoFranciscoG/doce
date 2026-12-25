# doce

¿Estaba bien pitada? Abre el video de la jugada, contesta lo que viste y compáralo con el reglamento.

[![CI](https://github.com/DiegoFranciscoG/doce/actions/workflows/ci.yml/badge.svg)](https://github.com/DiegoFranciscoG/doce/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-7.1-3178C6)
![Expo](https://img.shields.io/badge/Expo-58-1B1F23)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB)
![ONNX Runtime](https://img.shields.io/badge/ONNX_Runtime-1.31-005CED)
![Hono](https://img.shields.io/badge/Hono-5-E36002)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers_y_D1-F38020)
![Licencia](https://img.shields.io/badge/licencia-MIT-blue)

**Demo:** [diegofranciscog.github.io/doce](https://diegofranciscog.github.io/doce/). No pide cuenta. Abre un video de tu teléfono, pega un enlace o cuenta la jugada sin video.

> El video se analiza en tu aparato y no se sube. doce no es una decisión oficial, no lo respalda ninguna liga y puede equivocarse.

![Portada: una mesa de futbolín vista desde el área, con jugadores de madera en sus barras y la pelota en el punto penal](docs/img/inicio.webp)

![Calificar una jugada: a la izquierda cada pregunta es una barra con un jugador que se mueve a la respuesta, a la derecha la decisión con diez cuentas rojas](docs/img/jugada.webp)

![Los fallos del panel oficial, con el voto de cada jugada](docs/img/fallos.webp)

![Las mismas pantallas en un teléfono](docs/img/telefono.webp)

Las capturas salen del mismo código de la app, dibujadas en una computadora. Las jugadas de la lista son reales.

## Problema que resuelve

- Después de cada partido se discute si era penal con un video repetido y casi nunca con el reglamento delante.
- Los propios árbitros aciertan la gravedad de una falta el 60 % de las veces cuando la miran en video, según un
  [estudio con ellos](https://arxiv.org/abs/2407.12483).
- La Premier League publica los votos de un panel que revisa sus jugadas. En las 15 primeras jornadas de 2026-27
  encontró 42 decisiones equivocadas entre 328. Están en documentos sueltos, en inglés.
- Un programa que decide solo mirando el video falla demasiado. El mejor sistema publicado en 2025 llega a 56 % de
  acierto balanceado. Aquí se midió y tampoco alcanza.

doce junta las tres partes: mira el video, pregunta lo que no alcanza a ver y aplica la regla. Fuentes y supuestos
en [docs/investigacion.md](docs/investigacion.md).

## Funcionalidades

**Mirar la jugada**
- Abre un video del teléfono o de la computadora y propone hasta tres momentos del choque.
- Marca los cuerpos de los dos jugadores y la pelota, cuadro por cuadro.
- Acepta enlaces de YouTube, TikTok, Instagram, Facebook y X, y los muestra con el reproductor de cada red.
- También funciona sin video, para una jugada que viste en la cancha.

**Aplicar el reglamento**
- Dice si era penal, tiro libre, amarilla, roja o siga el juego, con la regla que lo sostiene.
- Pregunta solo lo que puede cambiar la decisión. Con el lugar, el tipo de jugada y unas dos respuestas más suele bastar.
- Explica qué dato la cambiaría.
- Usa el criterio de España o de Inglaterra donde sus instrucciones difieren, y el general en las demás.

**Juzgar lo que se pitó**
- Compara con lo que cobró el árbitro y da un nivel del 1 al 10: bien pitada, interpretable o error claro.
- Muestra jugadas parecidas que ya votó el panel oficial, con el enlace a su documento.

**Otras cámaras**
- Busca videos de la misma jugada en YouTube con el partido, la fecha y el tipo de falta.
- Compara los colores de la ropa para no mezclar dos partidos, y junta lo que se ve en cada toma.

**Datos que se actualizan solos**
- 33 competiciones y 761 equipos con sus partidos. Una tarea diaria los vuelve a leer y muestra la fecha de cada lista.
- Si la fuente falla o llega incompleta, se queda la última lista buena.

## Qué tan bien acierta

| Qué se midió | Resultado |
|---|---|
| Reglamento, contra las 117 situaciones del manual español | 117 |
| Reglamento, contra 314 jugadas del panel de la Premier League, con los hechos leídos de cada fallo | 312 |
| Encontrar el momento del choque entre tres opciones, en 14 videos | 12 |
| Decidir falta o no falta solo con el video, sin preguntar | 1 de 5 jugadas |

La última fila es la razón de las preguntas. Cómo se midió, qué prueba y qué no: [docs/precision.md](docs/precision.md).

## Arquitectura

```mermaid
flowchart LR
    subgraph aparato["Tu teléfono o tu navegador"]
        video["Tu video"]
        vision["vision<br/>detector y posturas en ONNX"]
        preguntas["Lo que respondes"]
        laws["laws<br/>Reglas 12 y 14"]
        fallo["Decisión, regla<br/>y nivel de 1 a 10"]
        video --> vision --> laws
        preguntas --> laws --> fallo
    end
    subgraph servidor["Cloudflare Workers, gratis"]
        api["api<br/>Hono y OpenAPI"]
        d1[("D1<br/>enlaces y búsquedas")]
        api --- d1
    end
    panel["rulings<br/>328 fallos oficiales"] --> laws
    openfootball["openfootball<br/>dominio público"] -- "cada madrugada" --> datos["Rama datos"]
    datos --> aparato
    datos --> api
    youtube["YouTube Data API"] <-- "equipos y fecha" --> api
    api <-- "enlaces y otras cámaras" --> aparato
```

| Carpeta | Qué contiene |
|---|---|
| [`packages/laws/`](packages/laws) | El reglamento como programa. Recibe hechos con su probabilidad y devuelve la decisión, la regla y lo que la cambiaría |
| [`packages/vision/`](packages/vision) | Detector, posturas, seguimiento de personas, búsqueda del choque y comparación de tomas |
| [`packages/rulings/`](packages/rulings) | Los fallos del panel, las probabilidades de partida y la medición |
| [`packages/competitions/`](packages/competitions) | Lector de openfootball y publicación diaria |
| [`packages/angles/`](packages/angles) | Qué permite cada red, cómo se busca y cómo se limpia un enlace |
| [`apps/api/`](apps/api) | Servidor: nueve rutas y tres tablas |
| [`apps/mobile/`](apps/mobile) | La web, la app de Android y la de iPhone, del mismo código |
| [`lab/`](lab) | Preparación de los modelos, medición con SoccerNet y dibujo del futbolín |

## Stack y por qué

| Tecnología | Por qué |
|---|---|
| TypeScript 7 en todo | El reglamento se escribe y se prueba una vez, y corre igual en el servidor, la web y los teléfonos |
| Expo 58 y React Native 0.88 | Una sola interfaz para tres plataformas. La web sale como páginas estáticas |
| ONNX Runtime | El mismo modelo en WebAssembly, Android y iPhone. Analizar en el aparato evita subir videos y pagar servidores |
| RF-DETR Nano a 8 bits | Licencia Apache 2.0. Detector y posturas suman 98 MB |
| Kotlin y Swift | Un módulo propio saca los cuadros del video con el decodificador del teléfono |
| Hono con Zod y OpenAPI | Las rutas, su validación y su documento salen de una sola definición |
| Cloudflare Workers y D1 | Cabe en el plan gratuito, porque el video nunca llega al servidor |
| Mitsuba 3 | El futbolín se modeló y se dibujó para este proyecto, sin fotos ajenas |

## Modelo de datos

Tablas, hechos y archivos en [docs/modelo-datos.md](docs/modelo-datos.md), con diagramas y reglas.

## Ejecutar en local

Los modelos no están en el repositorio. Se arman una vez con Python 3.13:

```bash
python3.13 -m venv .venv && . .venv/bin/activate
pip install -r lab/models/requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu
python lab/models/build.py
```

### Con Docker

```bash
docker compose up --build        # el servidor en http://localhost:8787/v1/health
```

### Sin Docker

Necesitas Node 22.18 o superior.

```bash
npm ci
npm run build        # la web
npm run dev          # el servidor y la web juntos en http://localhost:8787
```

### Las apps

Con el SDK de Android o una Mac con Xcode 26:

```bash
cd apps/mobile
EXPO_PUBLIC_API=http://TU-DIRECCION:8787 npx expo run:android     # o run:ios
```

No funciona con Expo Go, porque la app lleva un módulo propio.

## Variables de entorno

| Variable | Para qué | Obligatoria |
|---|---|---|
| `YOUTUBE_KEY` | Clave gratuita para buscar otras cámaras. Sin ella se abre la búsqueda en YouTube | No |
| `WEB_ORIGINS` | Otras páginas que pueden llamar al servidor, separadas por espacios. No admite `*` | No |
| `EXPO_PUBLIC_API` | Dirección del servidor, para los teléfonos y para una web que vive en otra dirección. `none` apaga lo que lo necesita | En los teléfonos |
| `EXPO_PUBLIC_SITE` | Dirección pública de la web, para los enlaces compartidos | No |
| `WEB_BASE` | Carpeta de la web dentro del dominio, por ejemplo `/doce` | No |

Plantilla en [`.env.example`](.env.example).

## API

Documento completo en [docs/openapi.json](docs/openapi.json) y ejemplos para probar en [docs/ejemplos.http](docs/ejemplos.http).

| Ruta | Qué hace |
|---|---|
| `POST /v1/verdicts` | Aplica el reglamento a unos hechos |
| `GET /v1/competitions` y `/v1/competitions/{id}` | Competiciones, equipos y partidos, con su fuente y su fecha |
| `GET /v1/angles` | Otros videos que pueden mostrar la jugada |
| `POST /v1/shares` | Guarda una jugada para compartirla durante 90 días |
| `GET` y `DELETE /v1/shares/{id}` | La lee o la borra con su clave |
| `POST /v1/shares/{id}/report` | Reporta el video, que desaparece en ese momento |

## Tests y cobertura

```bash
npm test                 # las 227 pruebas
npm run coverage         # falla por debajo de 80 % de líneas o 70 % de ramas
npm run typecheck
npm run check:web -w @doce/mobile   # abre cada página publicada y juega una jugada
```

Las pruebas del servidor corren sobre una base D1 real en local. Las del reglamento lo comparan con cada situación
del manual y cada fallo del panel. Lo que no cubren: el módulo nativo de video y un teléfono real.

## Despliegue

La web se publica sola en GitHub Pages cuando `main` pasa las pruebas. El servidor se publica a mano en Cloudflare y
las apps se compilan en GitHub. Pasos en [docs/publicar.md](docs/publicar.md) y lista de las tiendas en
[docs/tiendas.md](docs/tiendas.md).

## Seguridad

El video nunca sale del aparato y no hay cuentas. Modelo de amenazas y cómo reportar un problema en
[SECURITY.md](SECURITY.md).

## Límites

- El video solo no alcanza para decidir. La respuesta depende de lo que la persona conteste.
- No juzga fueras de juego y todavía no detecta goles.
- Los cuerpos se marcan en un archivo tuyo. De un enlace solo se ve el reproductor, porque las redes no permiten
  leer su video.
- YouTube es la única red que deja buscar gratis desde un programa.
- Los fallos del panel se cargan a mano cuando sale una jornada nueva.
- En GitHub Pages el análisis usa un solo hilo y puede tardar un minuto.

## Licencia

[MIT](LICENSE). Los modelos, los datos y las letras tienen la suya en [docs/licencias.md](docs/licencias.md).

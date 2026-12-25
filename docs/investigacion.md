# Investigación

Qué se consultó antes de construir doce y qué se tomó de cada fuente. Consultas del 24 y 25 de diciembre de 2026.

## El problema

| # | Fuente | Qué se tomó |
|---|---|---|
| 1 | [Panel de jugadas clave de la Premier League](https://www.premierleague.com/en/news/4243568), jornadas 1 a 15 de 2026-27 ([ejemplo](https://www.premierleague.com/en/news/4725955)) | Cinco personas votan cada jugada: tres exjugadores o exentrenadores, alguien de la liga y alguien de los árbitros. De 328 jugadas sin contar fueras de juego, consideraron mal pitadas 42. En muchas ni ellos se ponen de acuerdo |
| 2 | [Held y otros, SoccerNet-MVFoul y estudio con árbitros](https://arxiv.org/abs/2407.12483), 2024 | Los árbitros aciertan la gravedad de una falta el 60 % de las veces mirando video. Un programa que prometa más debe explicar cómo |
| 3 | [Mejor sistema del reto 2025](https://arxiv.org/abs/2508.19182) | 56,07 % de acierto balanceado con modelos grandes. Confirmó que decidir solo con el video no alcanza y que había que preguntar |

## El reglamento

| # | Fuente | Qué se tomó |
|---|---|---|
| 4 | [Reglas de Juego 2026/27, IFAB, Regla 12](https://www.theifab.com/laws/latest/fouls-and-misconduct/) y [Regla 14](https://www.theifab.com/laws/latest/the-penalty-kick/) | Imprudente, temeraria y fuerza excesiva; mano; ocasión manifiesta de gol; penal. FIFA, UEFA y todas las ligas usan este texto |
| 5 | [Manual de criterios de la federación española 2026/27](https://www.card.rfef.es/manual/) | 117 situaciones con su decisión y la escala del VAR de 1 a 10. Su reproducción pide permiso, así que solo se enlaza y se resume |
| 6 | [Guía de competición de la Premier League 2026/27](https://resources.premierleague.pulselive.com/premierleague/document/2026/08/19/84747a4b-b2bd-45a3-90ce-20ec2ef68b61/Premier-League-and-Pro-Ref-Competition-Guidance-Handbook-2026-27.pdf), páginas 70 a 77 | Umbral de contacto, agarres y mano tras un desvío. Es la única diferencia que cambia una decisión frente a España |

## Los datos que se actualizan

| # | Fuente | Qué se tomó |
|---|---|---|
| 7 | [openfootball](https://github.com/openfootball), dominio público | Competiciones, equipos, partidos y resultados. Se lee cada día |

## Las redes

| # | Fuente | Qué permite |
|---|---|---|
| 8 | [YouTube Data API](https://developers.google.com/youtube/v3/determine_quota_cost) y [sus políticas](https://developers.google.com/youtube/terms/developer-policies) | 100 búsquedas gratis al día y mostrar su reproductor. Prohíbe descargar o separar el video |
| 9 | [TikTok, investigación](https://developers.tiktok.com/docs/en/research-api-faq) | Reproductor con el enlace. Buscar es solo para investigadores aprobados |
| 10 | [X, precios de su API](https://docs.x.com/x-api/getting-started/pricing) | Ver con el enlace. Buscar cuesta por publicación leída |
| 11 | [Instagram, búsqueda por etiqueta](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/hashtag-search) | Ver con el enlace. Buscar es solo para cuentas de empresa revisadas |
| 12 | [Facebook, videos incrustados](https://developers.facebook.com/docs/graph-api/reference/oembed-video/) | Ver con el enlace si es público. No hay buscador de videos |

Por eso la app marca los cuerpos solo en un archivo que la persona ya tiene. Con un enlace muestra el
reproductor de la red y pregunta.

## La tecnología

| # | Fuente | Qué se tomó |
|---|---|---|
| 13 | [RF-DETR](https://github.com/roboflow/rf-detr), Apache 2.0 | Detector de personas y pelota, y modelo de posturas. Se descartó YOLO por su licencia AGPL |
| 14 | [ONNX Runtime](https://onnxruntime.ai/), MIT | El mismo modelo en navegador, Android y iPhone |
| 15 | [Límites de Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits/) y [de D1](https://developers.cloudflare.com/d1/platform/limits/) | El servidor cabe en el plan gratuito porque el video nunca llega a él |

## Qué existe y qué aporta doce

Hay sistemas de investigación que clasifican faltas, y ligas que publican sus revisiones. Lo que agrega doce:

1. **Separa lo que pasó de lo que manda el reglamento.** Lo primero se mira con la persona. Lo segundo se calcula y
   se puede discutir hecho por hecho.
2. **Dice con qué dato cambiaría la decisión**, en vez de dar solo un veredicto.
3. **Muestra jugadas parecidas que ya juzgó un panel oficial**, con sus votos.
4. **No sube el video a ningún lado.**

## Supuestos y límites

- Los hechos de cada fallo oficial se pasaron a mano desde su texto. Pudo haber errores de lectura.
- Las probabilidades de partida salen de la Premier League. Otra liga puede tener otra costumbre.
- Los factores con que el video mueve esas probabilidades son juicio propio, no están aprendidos de datos.
- openfootball lo mantienen voluntarios: algunos resultados llegan con semanas de retraso, y la app muestra la fecha.
- Los fallos del panel se cargan a mano cuando la liga publica una jornada. No tienen un índice que un programa
  pueda leer.

# Qué tan bien acierta

Las cifras salen de scripts del repositorio y se pueden repetir. Última medición: 25 de diciembre de 2026.

## 1. El reglamento, con los hechos claros

| Contra qué | Coincide | Cómo se repite |
|---|---|---|
| 117 situaciones del [manual de criterios de la federación española 2026/27](https://www.card.rfef.es/manual/) | 117 de 117 | `npx vitest run --project @doce/laws` |
| 314 jugadas del panel oficial de la Premier League, jornadas 1 a 15 de 2026-27 | 312 de 314 | `npm run measure -w @doce/rulings` |
| De ellas, las que el panel consideró mal pitadas | encuentra 41 de 42 | igual |
| Las jornadas 1, 2, 4 y 5, cargadas cuando el reglamento ya estaba terminado | 80 de 80, y 9 de 9 errores | prueba en `packages/rulings/test` |

**Qué prueba y qué no.** Los hechos de cada jugada (hubo contacto, fue temeraria, el brazo estaba pegado) se
pasaron a mano desde el texto de cada fallo, sabiendo el resultado. Prueba que el programa aplica bien el
reglamento a unos hechos. No prueba que vea esos hechos en un video. Las 14 jugadas en que el panel no explicó
nada, o la decisión fue por otra causa, no se cuentan. Los fueras de juego tampoco: la app no los juzga.

## 2. Las preguntas

Se simuló a una persona que vio la jugada igual que el panel. Las probabilidades de partida nunca incluyen la
jornada que se pregunta.

| Respuestas además del lugar y el tipo de jugada | Coincide con el panel |
|---|---|
| Ninguna | 179 de 314 |
| Hasta 1 | 262 |
| Hasta 2 | 292 |
| Hasta 3 | 305 |
| Hasta 4 (2,3 en promedio) | 312 |

Una persona real puede ver mal o responder con el corazón. Eso no está medido.

## 3. El video

Se midió con las cinco jugadas de muestra que publica [SoccerNet-MVFoul](https://github.com/SoccerNet/sn-mvfoul):
14 videos cortos de 398 por 224 píxeles, calificados por árbitros. **Son muy pocas para dar un porcentaje.**

| Qué | Resultado |
|---|---|
| El momento del choque aparece a medio segundo o menos en la primera opción | 11 de 14 videos |
| Aparece en alguna de las tres opciones | 13 de 14 |
| Lo mismo, ajustando sin ver la jugada que se mide | 4 y **12** de 14. La app y el README usan esta cifra |
| Videos donde no se alcanzan a leer los cuerpos | 5 de 14, todos de cámara lejana |
| Falta o no falta, sin preguntar nada | acierta 1 de 5 |

Por eso la app no decide sola: propone el momento, dibuja los cuerpos y pregunta.

### Otras cámaras

Para no mezclar dos partidos compara los colores de la ropa. En los mismos 14 videos:

| Parejas | Las da por iguales | No está segura | Las descarta |
|---|---|---|---|
| 13 de la misma jugada | 1 | 12 | 0 |
| 78 de jugadas distintas | 0 | 28 | 50 |

Nunca confundió dos partidos, pero casi siempre pide que lo confirme la persona.

## 4. Cuánto aciertan las personas

En el [estudio de SoccerNet con árbitros](https://arxiv.org/abs/2407.12483) (tabla 2), los árbitros acertaron la
gravedad de la falta el 60 % de las veces, los jugadores el 58 % y su programa el 51 %. El acuerdo entre árbitros
fue débil: kappa de 0,213. El [mejor sistema de 2025](https://arxiv.org/abs/2508.19182) llegó a 56,07 % de acierto
balanceado, que es otra medida: no se puede comparar directamente con las anteriores.

## 5. Velocidad

| Dónde | Mirar un cuadro | Leer los cuerpos de un cuadro |
|---|---|---|
| Navegador, un solo hilo | 0,78 s | 2,6 s |

Medido en una computadora de servidor. Un clip de cinco segundos pide unos 40 cuadros de lo primero y 11 de lo
segundo: cerca de un minuto con un hilo y menos con cuatro. Los varios hilos necesitan las cabeceras de
`apps/mobile/public/_headers`, que Cloudflare aplica y GitHub Pages no.

## Lo que falta comprobar

- **La medición grande.** SoccerNet-MVFoul tiene 301 jugadas de prueba para quien firma su acuerdo. El flujo
  [`medir.yml`](../.github/workflows/medir.yml) las usa cuando existe el secreto `SOCCERNET_KEY` y solo escribe
  el total. La clave es la contraseña que envían por correo o un token de lectura de Hugging Face de la cuenta
  aprobada. Los videos no se guardan ni se publican: el acuerdo es para investigación sin fines comerciales, y
  la app no contiene nada de ese conjunto.
- **La velocidad en teléfonos** de gama media.
- **Los goles.** La app busca cruces entre rivales y caídas. Todavía no detecta goles.

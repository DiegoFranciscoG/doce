# Lista para las tiendas

Reglas leídas el 25 de diciembre de 2026 en las páginas de Apple y de Google. Antes de enviar hay que volver a
leerlas: cambian varias veces al año.

**Sí** significa que ya está en el código. **Tuyo** es un paso que solo puede dar quien publica: cuentas, pagos,
contratos, declaraciones y el envío.

## App Store

| Regla | Qué pide | Estado |
|---|---|---|
| [1.2 Contenido de usuarios](https://developer.apple.com/app-store/review/guidelines/#user-generated-content) | Filtrar, reportar, actuar a tiempo y dar un contacto | **Sí.** Un enlace compartido solo lleva respuestas de listas cerradas y videos de cinco redes conocidas. Quien lo abre puede reportarlo y el video desaparece en ese momento. No hay perfiles ni mensajes, así que no hay a quién bloquear |
| 2.1 App terminada | Sin textos de relleno ni funciones a medias | **Sí** en el código. Falta probarla en un iPhone real |
| 2.3 Ficha fiel | Nombre de 30 letras como máximo, capturas de la app en uso, sin marcas ajenas en el nombre ni en las palabras clave | **Sí.** Los textos de abajo no nombran ligas ni clubes |
| 2.5.1 y 2.5.2 | Solo funciones públicas del sistema y nada de código descargado | **Sí.** Los modelos viajan dentro de la app |
| 4.2 Más que una página web | Funciones propias del aparato | **Sí.** El video se lee y se analiza en el teléfono, sin conexión |
| 5.1.1 Privacidad | Política visible en la app y en la ficha, pedir lo mínimo | **Sí.** `/privacidad`. El video llega por el selector del sistema y la app no pide permiso a la galería |
| 5.1.2 Uso de datos | No compartir sin avisar | **Sí.** No hay cuentas, anuncios ni seguimiento |
| 5.2.1 Marcas ajenas | Permiso para usar marcas de otros | **Sí.** No hay escudos, logotipos ni fotos de partidos. Los nombres de equipos solo dicen qué partido es. **Es el punto que un revisor podría preguntar**; la nota de abajo lo explica |
| 5.2.2 Servicios de otros | Usarlos como permiten sus condiciones | **Sí.** Reproductores oficiales y la API de YouTube |
| 5.2.3 Descargar videos | Prohibido guardar o convertir videos de YouTube y otras redes | **Sí.** La app no descarga nada. Marca los cuerpos solo en un archivo que la persona ya tiene |
| [Xcode y SDK](https://developer.apple.com/news/upcoming-requirements/) | Compilada con el SDK de iOS 26 o posterior | **Sí** en el flujo `movil.yml`. Falta verlo correr |
| Manifiesto de privacidad | Declarar datos y motivos | **Sí**, en `app.json` |
| Cifrado | Declarar si usa cifrado propio | **Sí.** Solo HTTPS del sistema: `usesNonExemptEncryption: false` |
| Clasificación por edad | Responder el cuestionario nuevo | **Tuyo.** Respuestas sugeridas abajo |
| Estado de comerciante en la Unión Europea | Declarar si vendes | **Tuyo.** Si no cobras y no es un negocio, suele ser que no |
| Cuenta | 99 USD al año | **Tuyo** |

## Google Play

| Regla | Qué pide | Estado |
|---|---|---|
| [Contenido de usuarios](https://support.google.com/googleplay/android-developer/answer/9876937) | Aceptar condiciones antes de crear, reportar dentro de la app, moderar | **Sí.** El botón de crear el enlace dice qué se acepta y enlaza `/condiciones`. Reportar y borrar están en la app |
| [Versión de Android](https://support.google.com/googleplay/android-developer/answer/11926878) | Apuntar a Android 16 (API 36) | **Sí** |
| [Marcas y derechos de autor](https://support.google.com/googleplay/android-developer/answer/9888072) | Nada de escudos ni logotipos de equipos | **Sí** |
| [Fotos y videos](https://support.google.com/googleplay/android-developer/answer/14115180) | Usar el selector del sistema si el acceso es ocasional | **Sí.** No pide `READ_MEDIA_VIDEO`. El flujo falla si aparece ese permiso |
| [Seguridad de los datos](https://support.google.com/googleplay/android-developer/answer/10787469) | Llenar el formulario y enlazar la política | **Tuyo.** Respuestas sugeridas abajo |
| [Gráficos de la ficha](https://support.google.com/googleplay/android-developer/answer/9866151) | Icono de 512, portada de 1024 × 500 y de 2 a 8 capturas | **Sí** el icono y la portada, en [`docs/tiendas/`](tiendas). Las capturas salen de un teléfono real |
| [Prueba cerrada](https://support.google.com/googleplay/android-developer/answer/14151465) | En cuentas personales creadas después del 13 de noviembre de 2023: 12 personas durante 14 días seguidos | **Tuyo** |
| Clasificación de contenido y público | Cuestionarios | **Tuyo.** Público sugerido: 13 años o más |
| Cuenta | 25 USD, una sola vez | **Tuyo** |

## Permisos

Ninguno que la persona tenga que aceptar. En Android solo `INTERNET` y los que agrega la plantilla para saber si hay red.
En iPhone el selector de videos no pide acceso a la galería. Los textos de galería y cámara existen porque Apple
revisa que estén si una biblioteca los menciona, y dicen la verdad: la app abre solo el video elegido y no graba.

## Textos de la ficha

**Nombre** (26 de 30): doce: ¿estuvo bien pitada?

**Subtítulo de App Store** (28 de 30): Penal, falta o siga el juego

**Descripción corta de Google Play** (75 de 80): Mira la jugada, responde lo que viste y compara con el reglamento de fútbol

**Palabras clave de App Store**: reglamento,arbitro,penal,falta,roja,mano,futbol,var,jugada,tarjeta

**Descripción**

> ¿Era penal? Abre el video de la jugada o pega su enlace. doce busca el momento del choque, marca los cuerpos y te
> pregunta solo lo que no alcanza a ver. Después aplica las Reglas de Juego y te dice qué correspondía, con la regla
> que lo sostiene y el dato que cambiaría la decisión.
>
> Si además marcas lo que cobró el árbitro, te dice si estuvo bien, si era interpretable o si fue un error claro, en
> una escala del 1 al 10.
>
> Compara con más de 300 jugadas que ya revisó un panel oficial y mira cómo votó cada una.
>
> El video no sale de tu teléfono. No hay cuentas ni anuncios.
>
> Es una lectura del reglamento, no una decisión oficial. Puede equivocarse, y el video solo casi nunca alcanza: por
> eso pregunta.

**Página de soporte**: https://github.com/DiegoFranciscoG/doce/issues
**Política de privacidad**: la dirección pública de la web, más `/privacidad`

## Nota para quien revisa

Se pega en inglés en las notas de revisión de Apple:

> No account is needed. To test: open the app, tap "No tengo el video, solo quiero calificarla" and answer the questions, or pick any
> football video from the library. All video analysis runs on the device; nothing is uploaded. Social network videos
> are shown with each network's official embedded player and are never downloaded. Team and competition names come
> from a public domain dataset (github.com/openfootball) and are used only to identify a match. The app contains no
> crests, logos or match footage, and is not affiliated with any league, club or federation.

## Respuestas sugeridas a los formularios

Son declaraciones tuyas: léelas y cámbialas si algo no es así cuando publiques.

| Pregunta | Respuesta y motivo |
|---|---|
| Google: ¿recopila datos? | Sí: *Otro contenido generado por usuarios*, opcional, para que la app funcione, no compartido. Son las respuestas de un enlace que la persona decide crear |
| Google: ¿se cifra en tránsito? | Sí |
| Google: ¿se puede pedir que se borre? | Sí, con el botón o en la página de soporte |
| Google: fotos y videos | No. Lo que se procesa solo en el aparato no cuenta como recopilar |
| Apple: datos recopilados | *Other User Content*, no vinculado a la identidad, sin seguimiento |
| Anuncios | No |
| Apuestas | No. Las condiciones dicen que no sirve para apostar |
| Contenido de usuarios | Sí, limitado a respuestas cerradas y enlaces a videos públicos |
| Web sin restricciones | No. Solo reproductores de cinco redes |

## Antes de enviar

1. Lanzar *App para Android y iPhone* en Actions y descargar los archivos.
2. Probar el APK en un Android y la app en un iPhone: abrir un video propio, pegar un enlace de cada red, crear,
   abrir, reportar y borrar un enlace, y repetir en modo avión.
3. Tener el servidor en línea (paso 2 de [publicar.md](publicar.md)). Sin él, compartir queda apagado, y conviene
   enviar la app completa.
4. Sacar al menos cuatro capturas de Android de 1080 × 1920.
5. Firmar el paquete de Android y el de iPhone con tus cuentas y subirlos.

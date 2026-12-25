# Política de seguridad

## Reportar una vulnerabilidad
No abras un issue público. Escríbeme por GitHub (perfil DiegoFranciscoG) con los pasos para reproducir el
problema. Respondo en un máximo de 7 días.

## Qué datos toca
- **El video** se abre y se analiza en el aparato de la persona. Ningún servidor lo recibe.
- **Un enlace compartido** guarda respuestas de listas cerradas, el partido y la dirección pública del video.
  No guarda quién lo creó. Se borra a los 90 días.
- **La búsqueda de otras cámaras** envía dos equipos, una fecha y el tipo de jugada.

## Modelo de amenazas

| Riesgo | Cómo se reduce |
|---|---|
| Alguien usa los enlaces para publicar texto o señalar a una persona | No hay campos de texto libre. Los equipos tienen que estar en la lista de esa competición y los enlaces se reescriben a la dirección simple del video |
| El video de un enlace muestra algo que no debe | Quien lo abre lo reporta y desaparece en ese momento, sin esperar una revisión |
| Adivinan un enlace o lo borran sin permiso | Identificador de 8 letras al azar y clave de borrado de 24, guardada solo como hash SHA-256 |
| Gastan la cuota gratuita de YouTube | 30 peticiones por minuto y por dirección, respuestas guardadas un día y un tope diario que se cuenta dentro de la misma sentencia SQL |
| Se filtra la clave de YouTube | Vive como secreto del servidor. Nunca llega a la app ni al registro de errores |
| Otra página usa el servidor desde un navegador | Solo responden los orígenes escritos en `WEB_ORIGINS`, sin `*` |
| Un archivo de video dañado | Lo abre el decodificador del navegador o del teléfono, y si falla la app sigue con las preguntas |
| Cambian los modelos por el camino | Los pesos originales se comprueban por SHA-256 antes de exportarlos, y viajan con la app |

## Lo que no cubre
- Los reproductores de YouTube, TikTok, Instagram, Facebook y X tienen sus propias reglas y sus propias cookies.
- El límite de peticiones usa la dirección de internet durante un minuto. No detiene a quien use muchas.

## Prácticas aplicadas
- Secretos solo por variables de entorno. gitleaks, Trivy y `npm audit` antes de publicar.
- Imagen de Docker con versión fija, usuario sin privilegios y sin capacidades extra.
- Flujos de GitHub con permisos mínimos y versiones fijas.
- La app no pide permisos: el video llega por el selector del sistema.
- Los videos de SoccerNet, si se mide con ellos, viven en la carpeta temporal del corredor y no aparecen en el registro.

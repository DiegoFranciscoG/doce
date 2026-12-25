# Modelo de datos

## Lo que guarda el servidor

Tres tablas en D1 (SQLite). Ninguna tiene datos de personas. Están en
[`0001_start.sql`](../apps/api/migrations/0001_start.sql).

```mermaid
erDiagram
    shares {
        text id PK "8 letras al azar"
        text facts "JSON, listas cerradas"
        text call "JSON: qué cobró"
        text guidance "ifab, premier o rfef"
        text competition "id de la competición"
        text home "equipo de esa lista"
        text away "equipo de esa lista"
        text played_on "AAAA-MM-DD"
        int minute "0 a 130"
        text links "JSON, hasta 6 videos públicos"
        text delete_hash "SHA-256 de la clave"
        int created_at "milisegundos"
        int expires_at "90 días después"
    }
    searches {
        text words PK "palabras y fecha"
        text result "JSON de YouTube"
        int fetched_at "vale un día"
    }
    quota {
        text day PK "hora del Pacífico"
        int used "tope de 95"
    }
```

| Dato | Restricción | Regla o motivo |
|---|---|---|
| `shares.facts` | cada valor sale de una lista cerrada | Sin texto libre no hay nada que moderar en las respuestas |
| `shares.home`, `shares.away` | en la lista de esa competición | Que nadie escriba otra cosa donde van los nombres |
| `shares.links` | YouTube, TikTok, Instagram, Facebook o X | Se reescriben sin los parámetros que dicen quién compartió. Un reporte los vacía |
| `shares.expires_at` | 90 días | Una tarea diaria borra lo vencido |
| `searches.fetched_at` | un día | YouTube permite conservar sus datos hasta 30 días |
| `quota.used` | 95 por día | YouTube regala 100 búsquedas y cuenta el día en hora del Pacífico |

## Los hechos de una jugada

Lo que el reglamento necesita saber. Cada hecho puede ser una respuesta o una probabilidad repartida entre sus
valores. Están en [`facts.ts`](../packages/laws/src/facts.ts).

```mermaid
flowchart LR
    panel["328 fallos oficiales<br/>probabilidades de partida"] --> hechos
    video["Lo que se lee en el video"] --> hechos
    persona["Lo que responde la persona"] --> hechos
    hechos["Hechos con su probabilidad"] --> reglamento["Reglas 12 y 14<br/>e instrucciones de la liga"]
    reglamento --> decision["Decisión con su probabilidad"]
    cobrado["Lo que cobró el árbitro"] --> nivel
    decision --> nivel["Nivel de 1 a 10<br/>bien, interpretable o error claro"]
```

La respuesta de la persona siempre pesa más que el video, y el video más que las probabilidades de partida.

## Los archivos de datos

| Archivo | Qué es | Quién lo escribe |
|---|---|---|
| `packages/competitions/data/` | 33 competiciones, 761 equipos y sus partidos | La tarea diaria, desde [openfootball](https://github.com/openfootball) |
| `packages/rulings/data/premier-2026-27.psv` | Una línea por jugada revisada por el panel | A mano, desde los documentos de la liga |
| `packages/rulings/data/rulings.json` | Lo mismo, con las probabilidades y los aciertos calculados | `npm run build:data -w @doce/rulings` |

Columnas del `.psv`: jornada, local, visitante, minuto, qué cobró, tipo, quién la hizo, a quién, votos a favor y en
contra, si el VAR lo cambió, votos después del VAR, hechos y motivo.

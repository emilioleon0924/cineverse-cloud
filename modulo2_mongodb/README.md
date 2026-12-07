# Módulo 2 — MongoDB y MQL

Base de datos `cineverse_db` con tres colecciones pobladas con datos de prueba.

## Entregables

- [x] `01_datos.js`: `users` (10), `media_catalog` (10) y `playback_sessions` (29)
- [x] Justificación de embebido frente a referencia (abajo)
- [x] `02_crud.js`: consulta con `$elemMatch` y actualización con `$push` + `$each` + `$slice`
- [x] `03_agregaciones.js`: top 5 por minutos reproducidos (`$lookup`) y conteo + promedio por género (`$unwind`)
- [x] `04_indices.js`: índice compuesto y `explain('executionStats')` de COLLSCAN a IXSCAN
- [x] Evidencias en [`../evidencias/`](../evidencias/) (`m2_01` a `m2_04`)

## Cómo ejecutar

Desde la raíz del repo, con MongoDB arriba (`./run.sh up`):

```bash
./run.sh m2
```

O cada script por separado:

```bash
docker exec cineverse-mongo mongosh --quiet cineverse_db /scripts/01_datos.js
docker exec cineverse-mongo mongosh --quiet cineverse_db /scripts/02_crud.js
docker exec cineverse-mongo mongosh --quiet cineverse_db /scripts/03_agregaciones.js
docker exec cineverse-mongo mongosh --quiet cineverse_db /scripts/04_indices.js
```

`01_datos.js` borra y vuelve a crear las colecciones, así que el módulo se puede ejecutar las veces que sea necesario con el mismo resultado.

## Modelo de datos

```
users                     media_catalog                      playback_sessions
─────────────             ──────────────────────────         ──────────────────────
_id: "U1"      ◄────┐     _id: "M1"           ◄────┐         _id: "S01"
name, email         │     title, year, genres[]    │         user_id: "U1"   ───┘ (referencia)
country, plan       │     critic_score             │         media_id: "M6"  ───┘ (referencia)
signup_date         │     duration_min             │         country
preferences {       │     distributor              │         started_at
  audio_languages[] │     director { ... }   (embebido)        minutes_watched
  favorite_genres[] │     cast [ {...} ]     (embebido)        device, completed
}                   │     tech_specs {       (embebido)
recent_searches[]   │       video { resolution, codec }
  (máx. 5)          │       audio [ {language, format} ]
                    │     }
```

- `users`: U1–U6 son los usuarios del grafo de Neo4j; U7–U10 completan los 10 documentos.
- `media_catalog`: las 10 películas del XML del Módulo 1, con los mismos `_id`. Tiene la misma forma que el JSON que genera la consulta FLWOR (`modulo1_xml/salida/ingesta_media_catalog.json`).
- `playback_sessions`: 29 sesiones entre el 28 de octubre y el 30 de noviembre de 2026. Son coherentes con el grafo: Carlos nunca vio «Odisea Interestelar» y Ana nunca vio «Horizonte Cero», que son las películas que Neo4j les recomienda.

## Justificación: embebido frente a referencia

| Dato | Decisión | Motivo |
|---|---|---|
| Reparto, director y especificaciones técnicas en `media_catalog` | **Embebido** | Se leen siempre junto con la película: la ficha se arma con **una sola lectura**, sin los JOIN que hacían lenta la base relacional. Son datos acotados (pocos actores y pistas por película) y casi no cambian después de publicarse, así que el documento no crece sin control. |
| Usuario y película en `playback_sessions` | **Referencia** (`user_id`, `media_id`) | Las sesiones crecen sin límite: cada reproducción genera un documento. Embeberlas en `users` o en `media_catalog` haría crecer esos documentos hasta el límite de 16 MB. Además, la telemetría se consulta por su cuenta (por usuario, por fecha, por película) y solo ocasionalmente se une con el catálogo con `$lookup`. |
| Preferencias y búsquedas recientes en `users` | **Embebido y acotado** | Pertenecen a un solo usuario y se leen con su perfil. `recent_searches` se limita a 5 con `$slice`, así que el arreglo nunca crece sin control. |
| `country` repetido en `playback_sessions` | **Duplicado a propósito** | Evita un `$lookup` a `users` para filtrar o agrupar por país, y es la base de la shard key zonal `{ country: 1, user_id: 'hashed' }` que se propone en el Módulo 4. |

**Regla aplicada:** se embebe lo que se lee junto y está acotado; se referencia lo que crece sin límite o se consulta por separado.

## Operaciones CRUD avanzadas (`02_crud.js`)

### 1. Consulta con `$elemMatch`

```js
db.media_catalog.find(
  { 'tech_specs.audio': { $elemMatch: { language: 'es-MX', format: 'Dolby Atmos' } } },
  { title: 1, 'tech_specs.audio': 1 }
)
```

**Resultado (3):** Odisea Interestelar, La Ultima Frecuencia y El Ultimo Guardian.

`$elemMatch` exige que **una misma pista** cumpla las dos condiciones. Sin él, con condiciones sueltas (`'tech_specs.audio.language': 'es-MX'` y `'tech_specs.audio.format': 'Dolby Atmos'`), MongoDB devuelve 4: también aparece «Ecos del Abismo», que tiene es-MX en 5.1 y Dolby Atmos solo en la pista en-US. Eso no es lo que busca alguien que quiere escuchar la película en español con Atmos.

### 2. Actualización con `$push` + `$each` + `$slice`

```js
db.users.updateOne(
  { _id: 'U1' },
  { $push: { recent_searches: { $each: ['sombras ciberneticas', 'kenji morita'], $slice: -5 } } }
)
```

| | `recent_searches` de Carlos |
|---|---|
| Antes | `odisea`, `ciencia ficcion`, `elena rostova`, `4k hdr` (4) |
| Después | `ciencia ficcion`, `elena rostova`, `4k hdr`, `sombras ciberneticas`, `kenji morita` (5) |

`$each` agrega las dos búsquedas en una sola operación y `$slice: -5` conserva solo los últimos 5 elementos. «odisea», la más antigua, se descartó. Todo ocurre en una sola actualización atómica, sin leer el documento primero.

## Agregaciones (`03_agregaciones.js`)

### 1. Top 5 por minutos reproducidos (`$group` + `$lookup`)

```js
db.playback_sessions.aggregate([
  { $group: { _id: '$media_id', total_minutes: { $sum: '$minutes_watched' }, sessions: { $sum: 1 } } },
  { $sort: { total_minutes: -1 } },
  { $limit: 5 },
  { $lookup: { from: 'media_catalog', localField: '_id', foreignField: '_id', as: 'media' } },
  { $unwind: '$media' },
  { $project: { _id: 0, media_id: '$_id', title: '$media.title', genres: '$media.genres', sessions: 1, total_minutes: 1 } }
])
```

| # | Película | Minutos | Sesiones |
|---|---|---|---|
| 1 | Odisea Interestelar | 606 | 5 |
| 2 | La Ultima Frecuencia | 558 | 6 |
| 3 | El Ultimo Guardian | 408 | 3 |
| 4 | Sombras Ciberneticas | 336 | 3 |
| 5 | Mareas de Plata | 302 | 3 |

Primero se agrupa y se limita a 5, y **después** se hace el `$lookup`. Así la unión solo se ejecuta 5 veces y no una por cada sesión. «La Ultima Frecuencia» tiene más sesiones, pero menos minutos, porque varias se abandonaron a medias.

### 2. Conteo y calificación promedio por género (`$unwind` + `$group`)

```js
db.media_catalog.aggregate([
  { $unwind: '$genres' },
  { $group: { _id: '$genres', titles: { $sum: 1 }, avg_score: { $avg: '$critic_score' }, movies: { $push: '$title' } } },
  { $project: { _id: 0, genre: '$_id', titles: 1, avg_score: { $round: ['$avg_score', 2] }, movies: 1 } },
  { $sort: { titles: -1, avg_score: -1 } }
])
```

| Género | Títulos | Promedio |
|---|---|---|
| Sci-Fi | 5 | 8.00 |
| Drama | 4 | 7.67 |
| Thriller | 3 | 7.30 |
| Aventura | 2 | 8.10 |
| Misterio | 2 | 7.95 |
| Accion | 2 | 7.35 |
| Romance | 1 | 8.30 |

`$unwind` crea una copia del documento por cada género. Por eso una película con dos géneros cuenta en ambos, y la suma de la columna (19) es mayor que las 10 películas.

## Índice compuesto y `explain('executionStats')` (`04_indices.js`)

**Consulta optimizada:** el historial reciente de un usuario, la que se ejecuta al abrir «Seguir viendo».

```js
db.playback_sessions.find({ user_id: 'U1', started_at: { $gte: ISODate('2026-11-01') } })
                    .sort({ started_at: -1 })
```

**Índice creado:**

```js
db.playback_sessions.createIndex({ user_id: 1, started_at: -1 }, { name: 'idx_user_fecha' })
```

| `executionStats` | Antes | Después |
|---|---|---|
| Plan | `SORT` ← `COLLSCAN` | `FETCH` ← `IXSCAN (idx_user_fecha)` |
| nReturned | 3 | 3 |
| totalKeysExamined | 0 | 3 |
| totalDocsExamined | **29** | **3** |

Antes del índice, MongoDB recorre toda la colección (COLLSCAN) y ordena en memoria (SORT). Con el índice compuesto va directo a las entradas de U1 (igualdad en el primer campo), ya ordenadas por fecha descendente en el segundo campo, por lo que también desaparece la etapa SORT. Examina solo los 3 documentos que devuelve.

El orden de los campos sigue la regla **igualdad → orden/rango**: primero `user_id` (igualdad) y después `started_at` (rango y orden). Con 29 documentos el tiempo es 0 ms en ambos casos; la diferencia está en los documentos examinados, que con millones de sesiones pasaría de recorrer la colección completa a leer solo las del usuario.

## Evidencias

| Captura | Contenido |
|---|---|
| ![Carga](../evidencias/m2_01_carga.png) | Carga de las tres colecciones |
| ![CRUD](../evidencias/m2_02_crud.png) | `$elemMatch` y `$push` + `$each` + `$slice` |
| ![Agregaciones](../evidencias/m2_03_agregaciones.png) | Top 5 con `$lookup` y promedio por género con `$unwind` |
| ![Explain](../evidencias/m2_04_explain.png) | COLLSCAN → IXSCAN con `explain('executionStats')` |

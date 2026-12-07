# Módulo 1 — XML, XPath y XQuery

Archivo de sindicación del catálogo (`syndication_feed.xml`) con **10 películas de 4 distribuidoras**, consultado con BaseX.

## Entregables

- [x] `syndication_feed.xml` con ≥ 5 películas de distintas distribuidoras (10 películas, 4 distribuidoras)
- [x] `consultas/xpath1_4k_esmx.xq`: títulos en resolución «4K-HDR» con pista de audio «es-MX»
- [x] `consultas/xpath2_directores_premio.xq`: directores con atributo de premio en películas «Sci-Fi»
- [x] `consultas/flwor_ingesta.xq`: calificación crítica > 7.5, orden descendente por año, salida JSON para MongoDB
- [x] Evidencias en [`../evidencias/`](../evidencias/) (`m1_01` a `m1_04`)

## Cómo ejecutar

Desde la raíz del repo:

```bash
./run.sh m1
```

O cada consulta por separado:

```bash
cd modulo1_xml
basex -i syndication_feed.xml consultas/xpath1_4k_esmx.xq
basex -i syndication_feed.xml consultas/xpath2_directores_premio.xq
basex -i syndication_feed.xml consultas/flwor_ingesta.xq > salida/ingesta_media_catalog.json
```

## Estructura del XML

```
catalogo_sindicacion @fecha
└── distribuidora @nombre @pais
    └── pelicula @id
        ├── titulo, anio, duracion_min, calificacion_critica
        ├── generos/genero (uno o más)
        ├── director @id @premio?           ← premio es opcional
        ├── reparto/actor @id @personaje
        └── especificaciones
            ├── video @resolucion @codec?
            ├── audio @idioma @formato      ← una por pista
            └── subtitulos @idioma          ← solo Andes Media
```

**Esquemas heterogéneos:** cada distribuidora envía campos distintos, como pasa en el caso real del proyecto. Nebula Studios agrega `idioma_original` y `clasificacion`; Pacifico Distribucion agrega `clasificacion` y `sinopsis`; Andes Media agrega `subtitulos` y no informa el `codec`. Las consultas solo dependen de los elementos comunes, así que funcionan con todos.

## Catálogo

| id | Título | Año | Distribuidora | Géneros | Calif. | Resolución | Audio | Director (premio) |
|---|---|---|---|---|---|---|---|---|
| M1 | Odisea Interestelar | 2024 | Aurora Films | Sci-Fi, Aventura | 8.4 | 4K-HDR | es-MX, en-US | Elena Rostova (Hugo) |
| M2 | Sombras Ciberneticas | 2025 | Nebula Studios | Sci-Fi, Thriller | 7.9 | 4K-HDR | en-US, ja-JP | Kenji Morita (—) |
| M3 | Horizonte Cero | 2023 | Aurora Films | Sci-Fi, Drama | 8.1 | 1080p | es-MX, en-US | Elena Rostova (Nebula) |
| M4 | Ecos del Abismo | 2022 | Pacifico Distribucion | Thriller, Misterio | 7.2 | 4K-HDR | es-MX, en-US | Tomas Ibarra (Ariel) |
| M5 | Ciudad de Cristal | 2024 | Pacifico Distribucion | Thriller, Drama | 6.8 | 1080p | es-MX | Lucia Varela (—) |
| M6 | La Ultima Frecuencia | 2025 | Aurora Films | Sci-Fi, Misterio | 8.7 | 4K-HDR | es-MX, pt-BR | Tomas Ibarra (Saturn) |
| M7 | Raices del Desierto | 2021 | Andes Media | Drama | 7.5 | 4K-SDR | es-ES | Martin Quiroga (Goya) |
| M8 | El Ultimo Guardian | 2023 | Andes Media | Accion, Aventura | 7.8 | 4K-HDR | es-MX, en-US | Sebastian Rengifo (—) |
| M9 | Neon Tokio | 2026 | Nebula Studios | Sci-Fi, Accion | 6.9 | 4K-HDR | ja-JP, en-US | Kenji Morita (Annie) |
| M10 | Mareas de Plata | 2020 | Pacifico Distribucion | Drama, Romance | 8.3 | 1080p | es-MX | Lucia Varela (Ariel) |

Los `id` (M1–M10, P1–P20) son los mismos que se usan en MongoDB y en Neo4j. Las películas M1–M6 son las del grafo de la Práctica 06.

## Consultas y resultados

### XPath 1 — Títulos 4K-HDR con audio es-MX

```xquery
//pelicula[especificaciones/video/@resolucion = '4K-HDR'
           and especificaciones/audio/@idioma = 'es-MX']/titulo
```

**Resultado (4):** Odisea Interestelar, La Ultima Frecuencia, Ecos del Abismo, El Ultimo Guardian.

El predicado combina dos condiciones con `and`. Como una película puede tener varias pistas `audio`, la comparación `= 'es-MX'` se cumple si **alguna** pista es es-MX. Quedan fuera, por ejemplo, Sombras Ciberneticas y Neon Tokio (4K-HDR sin es-MX), Horizonte Cero (1080p) y Raices del Desierto (4K-SDR con audio es-ES; sus subtítulos es-MX no cuentan como pista de audio).

![XPath 1](../evidencias/m1_01_xpath1.png)

### XPath 2 — Directores con premio en películas Sci-Fi

```xquery
//pelicula[generos/genero = 'Sci-Fi']/director[@premio]
```

**Resultado (4):** Elena Rostova (Hugo y Nebula), Tomas Ibarra (Saturn) y Kenji Morita (Annie).

El primer predicado filtra las películas que tienen «Sci-Fi» entre sus géneros y el segundo, `[@premio]`, conserva solo los directores que tienen ese atributo. Sombras Ciberneticas es Sci-Fi, pero su director no tiene premio, así que no aparece. Elena Rostova aparece dos veces porque dirigió dos películas Sci-Fi con premios distintos.

![XPath 2](../evidencias/m1_02_xpath2.png)

### XQuery FLWOR — Ingesta para MongoDB

```xquery
for $p in //pelicula
let $cal := xs:decimal($p/calificacion_critica)
where $cal > 7.5
order by xs:integer($p/anio) descending, $cal descending
return map { '_id': ..., 'title': ..., ... }
```

**Resultado (6 documentos):** M6 (2025), M2 (2025), M1 (2024), M3 (2023), M8 (2023), M10 (2020).

- `let` convierte la calificación a número con `xs:decimal`. Sin la conversión, la comparación sería entre textos.
- `where` deja fuera a Ecos del Abismo (7.2), Ciudad de Cristal (6.8), Neon Tokio (6.9) y Raices del Desierto: su 7.5 no es **mayor** que 7.5.
- `order by` ordena por año descendente y, si hay empate, por calificación.
- `return` construye objetos JSON (`map` y `array` de XQuery 3.1) con la misma forma que los documentos de `media_catalog`: reparto y especificaciones técnicas embebidos y `_id` igual al `id` del XML. Los campos opcionales (premio, codec, subtítulos) solo se incluyen si existen en el XML.

La salida se guarda en [`salida/ingesta_media_catalog.json`](salida/ingesta_media_catalog.json) y se puede importar directo a MongoDB:

```bash
mongoimport --db cineverse_db --collection media_catalog --jsonArray --file salida/ingesta_media_catalog.json
```

![FLWOR resumen](../evidencias/m1_03_flwor.png)

![FLWOR documento](../evidencias/m1_04_flwor_documento.png)

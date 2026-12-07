# Módulo 3 — Neo4j y Cypher

Grafo de propiedades `cineverse_graph` con 33 nodos y 84 relaciones.

## Entregables

- [x] Modelo de grafo con `(:User)`, `(:Movie)`, `(:Person)` y `(:Genre)`, unidos por `[:FOLLOWS]`, `[:WATCHED]`, `[:RATED {score}]` y `[:DIRECTED]`
- [x] Script DDL/DML reproducible con `CONSTRAINT` y `MERGE`: `cineverse_graph.cypher` (10 usuarios y 10 películas; el mínimo es 6 y 6)
- [x] Consulta 1: recomendación social colaborativa
- [x] Consulta 2: `shortestPath()` entre dos usuarios y entre un usuario y una película
- [x] Captura de `PROFILE`
- [x] Evidencias en [`../evidencias/`](../evidencias/) (`m3_01` a `m3_06b`)

## Cómo ejecutar

Desde la raíz del repo, con Neo4j arriba (`./run.sh up`):

```bash
./run.sh m3
```

O pegando `cineverse_graph.cypher` en Neo4j Browser (http://localhost:7474). El script usa `MERGE` en todo, así que se puede ejecutar varias veces sin duplicar nodos ni relaciones.

## Modelo del grafo

```
                 [:FOLLOWS {since}]
            ┌─────────────────────────┐
            ▼                         │
        (:User) ────────────────── (:User)
        id, name, country
            │
            │ [:WATCHED {times, minutes}]
            │ [:RATED {score}]
            ▼
        (:Movie) ──[:BELONGS_TO]──► (:Genre)
        id, title, year,             name
        critic_score
            ▲
            │ [:DIRECTED]
            │
        (:Person)
        id, name
```

| Elemento | Cantidad | Origen |
|---|---|---|
| `User` | 10 | Colección `users` del Módulo 2 (U1–U10) |
| `Movie` | 10 | XML del Módulo 1 (M1–M10) |
| `Person` | 6 | Directores del XML (P1–P6) |
| `Genre` | 7 | Géneros del XML |
| `FOLLOWS {since}` | 12 | Red social entre usuarios |
| `WATCHED {times, minutes}` | 24 | Resumen de `playback_sessions` por usuario y película |
| `RATED {score}` | 19 | Calificaciones de 1 a 5 |
| `DIRECTED` | 10 | Director de cada película |
| `BELONGS_TO` | 19 | Géneros de cada película |

**Coherencia entre módulos:** las películas, los directores y los usuarios tienen los mismos `id` que en el XML y en MongoDB, y cada `WATCHED` resume las sesiones reales de `playback_sessions`. Por ejemplo, Valeria (U6) tiene 3 sesiones de «La Ultima Frecuencia» en MongoDB, que aquí son `WATCHED {times: 3, minutes: 324}`.

**¿Por qué un grafo?** La recomendación «películas que calificaron bien las personas que sigo» en SQL requiere unir `follows`, `ratings` y `views` con JOIN y una subconsulta `NOT EXISTS`. Cada nivel adicional de amistad agrega más JOIN o una consulta recursiva. En Neo4j las relaciones se guardan como punteros entre nodos, así que la consulta solo recorre los vecinos de Carlos, sin importar el tamaño total de la base.

## Script de carga (`cineverse_graph.cypher`)

**1. DDL: restricciones de unicidad.** Cada restricción crea también un índice, que usa `MERGE` para encontrar los nodos rápido.

```cypher
CREATE CONSTRAINT user_id_unique IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE;
CREATE CONSTRAINT movie_id_unique IF NOT EXISTS FOR (m:Movie) REQUIRE m.id IS UNIQUE;
CREATE CONSTRAINT person_id_unique IF NOT EXISTS FOR (p:Person) REQUIRE p.id IS UNIQUE;
CREATE CONSTRAINT genre_name_unique IF NOT EXISTS FOR (g:Genre) REQUIRE g.name IS UNIQUE;
```

**2. DML: nodos y relaciones con `UNWIND` + `MERGE`.** Los datos van en listas y `UNWIND` las recorre. `MERGE` busca el nodo por su `id` y solo lo crea si no existe. Las propiedades se asignan con `SET`, así que al cambiar un dato y volver a ejecutar se actualiza en lugar de duplicarse.

```cypher
UNWIND [['U1', 'M6', 2, 117], ['U2', 'M1', 2, 222], ...] AS w
MATCH (u:User {id: w[0]}), (m:Movie {id: w[1]})
MERGE (u)-[r:WATCHED]->(m)
SET r.times = w[2], r.minutes = w[3];
```

La captura `m3_01` muestra una segunda ejecución del script: los conteos siguen siendo 33 nodos y 84 relaciones.

## Consulta 1 — Recomendación social colaborativa

Películas calificadas con 4 o más por los usuarios que Carlos sigue y que Carlos todavía no ha visto.

```cypher
MATCH (me:User {id: 'U1'})-[:FOLLOWS]->(amigo:User)-[r:RATED]->(rec:Movie)
WHERE r.score >= 4.0 AND NOT (me)-[:WATCHED]->(rec)
RETURN rec.title AS recomendacion, amigo.name AS recomendado_por, r.score AS calificacion
ORDER BY calificacion DESC, recomendacion;
```

| Recomendación | Recomendada por | Calificación |
|---|---|---|
| Odisea Interestelar | Ana | 5.0 |
| Ecos del Abismo | Sofia | 4.8 |
| Horizonte Cero | Fernanda | 4.8 |

Carlos sigue a Ana, Sofia y Fernanda. Las películas que quedan fuera muestran cómo trabaja cada filtro:
- **El Ultimo Guardian:** Fernanda le dio 4.0, pero Carlos ya la vio (`NOT (me)-[:WATCHED]->(rec)`).
- **Raices del Desierto:** Ana le dio 3.8 (`r.score >= 4.0`).
- **Ciudad de Cristal:** Sofia le dio 3.0.

## Consulta 2 — Camino mínimo con `shortestPath()`

**a) Entre dos usuarios** (grados de separación social, solo por `FOLLOWS`):

```cypher
MATCH (a:User {id: 'U10'}), (b:User {id: 'U5'})
MATCH camino = shortestPath((a)-[:FOLLOWS*]-(b))
RETURN [n IN nodes(camino) | n.name] AS ruta, length(camino) AS grados_separacion;
```

**Resultado:** Gabriel → Andrea → Carlos → Sofia → Diego, **4 grados de separación**.

**b) Entre un usuario y una película** (por cualquier relación):

```cypher
MATCH (u:User {id: 'U1'}), (m:Movie {id: 'M9'})
MATCH camino = shortestPath((u)-[*]-(m))
RETURN [n IN nodes(camino) | coalesce(n.name, n.title)] AS ruta,
       [r IN relationships(camino) | type(r)] AS relaciones,
       length(camino) AS grados_separacion;
```

**Resultado:** Carlos → `FOLLOWS` → Ana → `FOLLOWS` → Mateo → `RATED` → Neon Tokio, **3 grados**.

`shortestPath` hace una búsqueda en anchura y se detiene en el primer camino más corto que encuentra. En (a) se limita a `FOLLOWS` porque se miden grados de separación entre personas. En (b) se permite cualquier relación y cualquier dirección (`-[*]-`), por lo que puede haber otros caminos del mismo largo, por ejemplo a través del género Sci-Fi.

## PROFILE

```cypher
PROFILE
MATCH (me:User {id: 'U1'})-[:FOLLOWS]->(amigo:User)-[r:RATED]->(rec:Movie)
WHERE r.score >= 4.0 AND NOT (me)-[:WATCHED]->(rec)
RETURN rec.title AS recomendacion, amigo.name AS recomendado_por, r.score AS calificacion;
```

El plan se lee de abajo hacia arriba:

| Operador | Qué hace | Filas | DB hits |
|---|---|---|---|
| `NodeUniqueIndexSeek` | Encuentra a Carlos con el índice de `user_id_unique` | 1 | 2 |
| `Expand(All)` + `Filter` | Recorre sus 3 `FOLLOWS` y verifica que sean `User` | 3 | 13 |
| `Expand(All)` | Recorre los `RATED` de esos 3 usuarios | 6 | 24 |
| `AntiSemiApply` + `Expand(Into)` | Descarta las películas que Carlos ya vio (`NOT ... WATCHED`) | 5 | 47 |
| `Filter` | `score >= 4.0` | 3 | 10 |
| `Projection` | Construye las columnas del resultado | 3 | 6 |

**Total: 102 db hits, 984 bytes de memoria, 3 filas.**

Lo importante es el primer operador: `NodeUniqueIndexSeek` usa el índice de la restricción para ir directo a Carlos, en lugar de recorrer todos los `User` (`NodeByLabelScan`). A partir de ahí la consulta solo toca los vecinos de Carlos, y por eso su costo no crece con el tamaño total del grafo.

## Nota sobre el nombre `cineverse_graph`

Neo4j Community Edition solo permite una base de datos de usuario, `neo4j`. Crear una base con otro nombre (`CREATE DATABASE cineverse_graph`) requiere Enterprise Edition o AuraDB. Por eso, en este prototipo **el grafo `cineverse_graph` vive en la base `neo4j`** de la instancia local. En AuraDB, la instancia se puede llamar `cineverse_graph` sin cambiar el script.

## Evidencias

| Captura | Contenido |
|---|---|
| ![Carga](../evidencias/m3_01_carga.png) | Ejecución del script: conteos, recomendación y caminos |
| ![Grafo](../evidencias/m3_02_grafo.png) | Grafo completo en Neo4j Browser |
| ![Recomendación](../evidencias/m3_03_recomendacion.png) | Consulta 1: recomendación social |
| ![Camino usuarios](../evidencias/m3_04_shortestpath_usuarios.png) | Consulta 2a: camino mínimo entre usuarios |
| ![Camino película](../evidencias/m3_05_shortestpath_pelicula.png) | Consulta 2b: camino mínimo usuario–película |
| ![PROFILE diagrama](../evidencias/m3_06_profile.png) | PROFILE: árbol de ejecución y totales |
| ![PROFILE texto](../evidencias/m3_06b_profile_texto.png) | PROFILE: filas y DB hits por operador |

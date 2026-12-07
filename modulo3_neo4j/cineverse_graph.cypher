// =====================================================================
// Módulo 3 · Grafo de propiedades cineverse_graph
// Ejecutar: ./run.sh m3   (o pegar en Neo4j Browser)
//
// Datos coherentes con los otros módulos:
//   - Películas M1-M10 y directores P1-P6: los del XML del Módulo 1.
//   - Usuarios U1-U10: los de la colección users del Módulo 2.
//   - [:WATCHED {times, minutes}]: resumen de playback_sessions por usuario y película.
// Todo usa MERGE: el script se puede ejecutar varias veces sin duplicar nada.
// =====================================================================

// ---------------------------------------------------------------------
// 1. DDL: restricciones de unicidad (cada una crea su índice)
// ---------------------------------------------------------------------
CREATE CONSTRAINT user_id_unique IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE;
CREATE CONSTRAINT movie_id_unique IF NOT EXISTS FOR (m:Movie) REQUIRE m.id IS UNIQUE;
CREATE CONSTRAINT person_id_unique IF NOT EXISTS FOR (p:Person) REQUIRE p.id IS UNIQUE;
CREATE CONSTRAINT genre_name_unique IF NOT EXISTS FOR (g:Genre) REQUIRE g.name IS UNIQUE;

// ---------------------------------------------------------------------
// 2. DML: nodos
// ---------------------------------------------------------------------
UNWIND [
  {id: 'U1', name: 'Carlos', country: 'MX'},   {id: 'U2', name: 'Ana', country: 'MX'},
  {id: 'U3', name: 'Mateo', country: 'CO'},    {id: 'U4', name: 'Sofia', country: 'AR'},
  {id: 'U5', name: 'Diego', country: 'MX'},    {id: 'U6', name: 'Valeria', country: 'CO'},
  {id: 'U7', name: 'Andrea', country: 'MX'},   {id: 'U8', name: 'Bruno', country: 'AR'},
  {id: 'U9', name: 'Fernanda', country: 'CO'}, {id: 'U10', name: 'Gabriel', country: 'MX'}
] AS u
MERGE (n:User {id: u.id})
SET n.name = u.name, n.country = u.country;

UNWIND [
  {id: 'M1',  title: 'Odisea Interestelar',  year: 2024, score: 8.4, genres: ['Sci-Fi', 'Aventura'],   director: 'P1'},
  {id: 'M2',  title: 'Sombras Ciberneticas', year: 2025, score: 7.9, genres: ['Sci-Fi', 'Thriller'],   director: 'P3'},
  {id: 'M3',  title: 'Horizonte Cero',       year: 2023, score: 8.1, genres: ['Sci-Fi', 'Drama'],      director: 'P1'},
  {id: 'M4',  title: 'Ecos del Abismo',      year: 2022, score: 7.2, genres: ['Thriller', 'Misterio'], director: 'P2'},
  {id: 'M5',  title: 'Ciudad de Cristal',    year: 2024, score: 6.8, genres: ['Thriller', 'Drama'],    director: 'P4'},
  {id: 'M6',  title: 'La Ultima Frecuencia', year: 2025, score: 8.7, genres: ['Sci-Fi', 'Misterio'],   director: 'P2'},
  {id: 'M7',  title: 'Raices del Desierto',  year: 2021, score: 7.5, genres: ['Drama'],                director: 'P5'},
  {id: 'M8',  title: 'El Ultimo Guardian',   year: 2023, score: 7.8, genres: ['Accion', 'Aventura'],   director: 'P6'},
  {id: 'M9',  title: 'Neon Tokio',           year: 2026, score: 6.9, genres: ['Sci-Fi', 'Accion'],     director: 'P3'},
  {id: 'M10', title: 'Mareas de Plata',      year: 2020, score: 8.3, genres: ['Drama', 'Romance'],     director: 'P4'}
] AS m
MERGE (n:Movie {id: m.id})
SET n.title = m.title, n.year = m.year, n.critic_score = m.score
WITH n, m
UNWIND m.genres AS genre
MERGE (g:Genre {name: genre})
MERGE (n)-[:BELONGS_TO]->(g);

UNWIND [
  {id: 'P1', name: 'Elena Rostova',     movies: ['M1', 'M3']},
  {id: 'P2', name: 'Tomas Ibarra',      movies: ['M4', 'M6']},
  {id: 'P3', name: 'Kenji Morita',      movies: ['M2', 'M9']},
  {id: 'P4', name: 'Lucia Varela',      movies: ['M5', 'M10']},
  {id: 'P5', name: 'Martin Quiroga',    movies: ['M7']},
  {id: 'P6', name: 'Sebastian Rengifo', movies: ['M8']}
] AS p
MERGE (n:Person {id: p.id})
SET n.name = p.name
WITH n, p
UNWIND p.movies AS mid
MATCH (m:Movie {id: mid})
MERGE (n)-[:DIRECTED]->(m);

// ---------------------------------------------------------------------
// 3. DML: relaciones sociales e interacciones
// ---------------------------------------------------------------------
// [seguidor, seguido, desde]
UNWIND [
  ['U1', 'U2', '2025-01-10'], ['U2', 'U3', '2025-02-15'], ['U1', 'U4', '2025-03-02'],
  ['U4', 'U5', '2025-03-20'], ['U5', 'U6', '2025-04-11'], ['U6', 'U2', '2025-05-08'],
  ['U3', 'U6', '2025-06-01'], ['U1', 'U9', '2025-08-01'], ['U7', 'U1', '2025-06-20'],
  ['U8', 'U3', '2025-07-02'], ['U9', 'U2', '2025-07-30'], ['U10', 'U7', '2025-09-12']
] AS f
MATCH (a:User {id: f[0]}), (b:User {id: f[1]})
MERGE (a)-[r:FOLLOWS]->(b)
SET r.since = date(f[2]);

// [usuario, película, veces vista, minutos totales]  (de playback_sessions)
UNWIND [
  ['U1', 'M6', 2, 117], ['U1', 'M8', 1, 136], ['U1', 'M10', 1, 60],
  ['U2', 'M1', 2, 222], ['U2', 'M7', 1, 112],
  ['U3', 'M2', 1, 133], ['U3', 'M9', 1, 109],
  ['U4', 'M4', 1, 104], ['U4', 'M5', 1, 45],
  ['U5', 'M5', 2, 196], ['U5', 'M2', 1, 70],
  ['U6', 'M6', 3, 324],
  ['U7', 'M1', 1, 142], ['U7', 'M8', 1, 136], ['U7', 'M10', 1, 121],
  ['U8', 'M1', 1, 100], ['U8', 'M2', 1, 133], ['U8', 'M9', 1, 55],
  ['U9', 'M3', 1, 128], ['U9', 'M6', 1, 117], ['U9', 'M8', 1, 136],
  ['U10', 'M10', 1, 121], ['U10', 'M1', 1, 142], ['U10', 'M7', 1, 40]
] AS w
MATCH (u:User {id: w[0]}), (m:Movie {id: w[1]})
MERGE (u)-[r:WATCHED]->(m)
SET r.times = w[2], r.minutes = w[3];

// [usuario, película, calificación de 1 a 5]
UNWIND [
  ['U1', 'M6', 4.0], ['U1', 'M8', 4.5],
  ['U2', 'M1', 5.0], ['U2', 'M7', 3.8],
  ['U3', 'M2', 4.5], ['U3', 'M9', 3.5],
  ['U4', 'M4', 4.8], ['U4', 'M5', 3.0],
  ['U5', 'M5', 4.2], ['U5', 'M2', 3.5],
  ['U6', 'M6', 4.9],
  ['U7', 'M1', 4.6], ['U7', 'M10', 4.4],
  ['U8', 'M2', 4.7], ['U8', 'M9', 2.5],
  ['U9', 'M3', 4.8], ['U9', 'M8', 4.0],
  ['U10', 'M10', 5.0], ['U10', 'M7', 4.3]
] AS r
MATCH (u:User {id: r[0]}), (m:Movie {id: r[1]})
MERGE (u)-[rel:RATED]->(m)
SET rel.score = r[2];

// ---------------------------------------------------------------------
// 4. Verificación de la carga
// ---------------------------------------------------------------------
MATCH (n) RETURN labels(n)[0] AS etiqueta, count(*) AS nodos ORDER BY etiqueta;
MATCH ()-[r]->() RETURN type(r) AS relacion, count(*) AS total ORDER BY relacion;

// ---------------------------------------------------------------------
// 5. Consulta 1: recomendación social colaborativa
//    Películas calificadas con 4 o más por usuarios que Carlos sigue
//    y que Carlos todavía no ha visto.
// ---------------------------------------------------------------------
MATCH (me:User {id: 'U1'})-[:FOLLOWS]->(amigo:User)-[r:RATED]->(rec:Movie)
WHERE r.score >= 4.0 AND NOT (me)-[:WATCHED]->(rec)
RETURN rec.title AS recomendacion, amigo.name AS recomendado_por, r.score AS calificacion
ORDER BY calificacion DESC, recomendacion;

// ---------------------------------------------------------------------
// 6. Consulta 2: camino mínimo con shortestPath()
//    a) Entre dos usuarios, solo por relaciones FOLLOWS (grados de separación social)
// ---------------------------------------------------------------------
MATCH (a:User {id: 'U10'}), (b:User {id: 'U5'})
MATCH camino = shortestPath((a)-[:FOLLOWS*]-(b))
RETURN [n IN nodes(camino) | n.name] AS ruta, length(camino) AS grados_separacion;

//    b) Entre un usuario y una película, por cualquier relación
MATCH (u:User {id: 'U1'}), (m:Movie {id: 'M9'})
MATCH camino = shortestPath((u)-[*]-(m))
RETURN [n IN nodes(camino) | coalesce(n.name, n.title)] AS ruta,
       [r IN relationships(camino) | type(r)] AS relaciones,
       length(camino) AS grados_separacion;

// ---------------------------------------------------------------------
// 7. PROFILE de la recomendación social (capturar el plan como evidencia)
// ---------------------------------------------------------------------
PROFILE
MATCH (me:User {id: 'U1'})-[:FOLLOWS]->(amigo:User)-[r:RATED]->(rec:Movie)
WHERE r.score >= 4.0 AND NOT (me)-[:WATCHED]->(rec)
RETURN rec.title AS recomendacion, amigo.name AS recomendado_por, r.score AS calificacion;

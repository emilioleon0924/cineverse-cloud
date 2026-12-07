// =====================================================================
// Módulo 3 · Grafo de propiedades cineverse_graph
// Base: Práctica 06 (Rpt06). Ajustar títulos e id para que coincidan
// con el XML del Módulo 1 y con media_catalog del Módulo 2.
// =====================================================================

// ---------------------------------------------------------------------
// 1. Restricciones de unicidad (DDL)
// ---------------------------------------------------------------------
CREATE CONSTRAINT user_id_unique IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE;
CREATE CONSTRAINT movie_id_unique IF NOT EXISTS FOR (m:Movie) REQUIRE m.id IS UNIQUE;
CREATE CONSTRAINT person_id_unique IF NOT EXISTS FOR (p:Person) REQUIRE p.id IS UNIQUE;
CREATE CONSTRAINT genre_name_unique IF NOT EXISTS FOR (g:Genre) REQUIRE g.name IS UNIQUE;

// ---------------------------------------------------------------------
// 2. Nodos (DML idempotente): al menos 6 usuarios y 6 películas
// ---------------------------------------------------------------------
MERGE (:User {id: 'U1', name: 'Carlos', country: 'MX'})
MERGE (:User {id: 'U2', name: 'Ana', country: 'MX'})
MERGE (:User {id: 'U3', name: 'Mateo', country: 'CO'})
MERGE (:User {id: 'U4', name: 'Sofia', country: 'AR'})
MERGE (:User {id: 'U5', name: 'Diego', country: 'MX'})
MERGE (:User {id: 'U6', name: 'Valeria', country: 'CO'})
MERGE (:Movie {id: 'M1', title: 'Odisea Interestelar', year: 2024})
MERGE (:Movie {id: 'M2', title: 'Sombras Ciberneticas', year: 2025})
MERGE (:Movie {id: 'M3', title: 'Horizonte Cero', year: 2023})
MERGE (:Movie {id: 'M4', title: 'Ecos del Abismo', year: 2022})
MERGE (:Movie {id: 'M5', title: 'Ciudad de Cristal', year: 2024})
MERGE (:Movie {id: 'M6', title: 'La Ultima Frecuencia', year: 2025})
MERGE (:Person {id: 'P1', name: 'Elena Rostova'})
MERGE (:Person {id: 'P2', name: 'Tomas Ibarra'})
MERGE (:Genre {name: 'Sci-Fi'})
MERGE (:Genre {name: 'Thriller'});

// ---------------------------------------------------------------------
// 3. Relaciones: [:DIRECTED], [:BELONGS_TO], [:FOLLOWS], [:WATCHED], [:RATED {score}]
// ---------------------------------------------------------------------
UNWIND [['P1','M1'], ['P1','M3'], ['P2','M4'], ['P2','M6']] AS d
MATCH (p:Person {id: d[0]}), (m:Movie {id: d[1]})
MERGE (p)-[:DIRECTED]->(m);

UNWIND [['M1','Sci-Fi'], ['M2','Sci-Fi'], ['M3','Sci-Fi'], ['M6','Sci-Fi'],
        ['M4','Thriller'], ['M5','Thriller']] AS b
MATCH (m:Movie {id: b[0]}), (g:Genre {name: b[1]})
MERGE (m)-[:BELONGS_TO]->(g);

UNWIND [['U1','U2','2025-01-10'], ['U2','U3','2025-02-15'], ['U1','U4','2025-03-02'],
        ['U4','U5','2025-03-20'], ['U5','U6','2025-04-11'], ['U6','U2','2025-05-08'],
        ['U3','U6','2025-06-01']] AS f
MATCH (a:User {id: f[0]}), (b:User {id: f[1]})
MERGE (a)-[:FOLLOWS {since: f[2]}]->(b);

// [usuario, película, veces vista, calificación]
UNWIND [['U2','M1',2,5.0], ['U3','M2',1,4.5], ['U4','M4',1,4.8], ['U4','M5',1,3.0],
        ['U5','M5',2,4.2], ['U5','M2',1,3.5], ['U6','M6',3,4.9], ['U1','M6',1,4.0]] AS w
MATCH (u:User {id: w[0]}), (m:Movie {id: w[1]})
MERGE (u)-[:WATCHED {times: w[2]}]->(m)
MERGE (u)-[:RATED {score: w[3]}]->(m);

// ---------------------------------------------------------------------
// 4. Consulta 1: recomendación social colaborativa
// ---------------------------------------------------------------------
MATCH (me:User {id: 'U1'})-[:FOLLOWS]->(amigo:User)-[r:RATED]->(rec:Movie)
WHERE r.score >= 4.0 AND NOT (me)-[:WATCHED]->(rec)
RETURN rec.title AS recomendacion, amigo.name AS recomendado_por, r.score AS calificacion
ORDER BY calificacion DESC;

// ---------------------------------------------------------------------
// 5. Consulta 2: camino mínimo entre dos usuarios (o usuario-película)
// ---------------------------------------------------------------------
MATCH (a:User {id: 'U1'}), (b:User {id: 'U3'})
MATCH camino = shortestPath((a)-[*]-(b))
RETURN camino, length(camino) AS grados_separacion;

// ---------------------------------------------------------------------
// 6. PROFILE de la recomendación (capturar el plan para evidencias)
// ---------------------------------------------------------------------
PROFILE
MATCH (me:User {id: 'U1'})-[:FOLLOWS]->(amigo:User)-[r:RATED]->(rec:Movie)
WHERE r.score >= 4.0 AND NOT (me)-[:WATCHED]->(rec)
RETURN rec.title, r.score;

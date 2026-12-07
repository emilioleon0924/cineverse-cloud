# Módulo 3 — Neo4j y Cypher

Grafo de propiedades `cineverse_graph` con nodos `(:User)`, `(:Movie)`, `(:Person)` y `(:Genre)`.

## Entregables

- [x] Script de carga reproducible con `CONSTRAINT` y `MERGE` (≥ 6 usuarios, ≥ 6 películas): `cineverse_graph.cypher`
- [ ] Ajustar títulos e `id` a los del XML (Módulo 1) y MongoDB (Módulo 2)
- [ ] Consulta 1: recomendación social colaborativa
- [ ] Consulta 2: `shortestPath()` entre dos usuarios o usuario-película
- [ ] Captura de `PROFILE` en `../evidencias/`

## Cómo ejecutar

Desde Neo4j Browser (http://localhost:7474) pegando el archivo, o desde la Terminal:

```bash
docker exec -i cineverse-neo4j cypher-shell -u neo4j -p "$NEO4J_PASSWORD" < cineverse_graph.cypher
```

## Nota sobre el nombre `cineverse_graph`

Neo4j Community solo permite una base de datos de usuario (`neo4j`); `CREATE DATABASE cineverse_graph` requiere Enterprise o AuraDB. Opciones:

1. Usar AuraDB, donde la instancia puede llamarse `cineverse_graph`.
2. Documentar que en Community el grafo `cineverse_graph` vive en la base `neo4j`.

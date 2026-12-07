# Cineverse Cloud — Plataforma Políglota NoSQL

Proyecto integrador de **Bases de Datos No Convencionales**: prototipo de una plataforma de streaming que usa la base de datos adecuada para cada problema.

| Problema | Solución | Módulo |
|---|---|---|
| Metadatos en XML heterogéneo | XPath y XQuery (BaseX) | [modulo1_xml](modulo1_xml/) |
| Ficha de película lenta (muchos JOIN) | Documentos en MongoDB | [modulo2_mongodb](modulo2_mongodb/) |
| Recomendaciones sociales recursivas | Grafo en Neo4j | [modulo3_neo4j](modulo3_neo4j/) |
| Escalabilidad horizontal | Sharding, Replica Set y CAP | [modulo4_cap](modulo4_cap/) |
| Integración de todo | Script en Python | [modulo5_integracion](modulo5_integracion/) |

## Requisitos

| Herramienta | Para qué | Instalación en macOS |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | MongoDB 7 y Neo4j 5 en contenedores | Descargar e instalar; debe estar **abierto** |
| [BaseX](https://basex.org/) | Consultas XPath/XQuery (Módulo 1) | `brew install basex` |
| Python 3.10+ | Script de integración (Módulo 5) | Viene con macOS o `brew install python` |

No hace falta instalar MongoDB ni Neo4j: los levanta Docker.

## Inicio rápido

```bash
# 1. Entrar a la carpeta del proyecto
cd cineverse-cloud

# 2. Primera vez: crea .env y el entorno de Python
./run.sh setup

# 3. Levanta las bases y ejecuta todos los módulos
./run.sh todo
```

`./run.sh todo` hace, en orden: levantar MongoDB y Neo4j, correr las consultas del XML, cargar y consultar MongoDB, cargar y consultar el grafo y ejecutar el script de integración.

Al terminar:

- **Neo4j Browser:** http://localhost:7474 (usuario `neo4j`, contraseña la de `.env`)
- **MongoDB:** `mongodb://localhost:27017`, o abre la consola con `./run.sh mongo`

## Comandos

| Comando | Qué hace |
|---|---|
| `./run.sh setup` | Crea `.env` (copia de `.env.example`) y `.venv` con las dependencias de Python |
| `./run.sh up` | Levanta MongoDB y Neo4j y espera a que respondan |
| `./run.sh m1` | Módulo 1: XPath 1, XPath 2 y XQuery FLWOR con BaseX |
| `./run.sh m2` | Módulo 2: carga de datos, CRUD, agregaciones e índice con `explain()` |
| `./run.sh m3` | Módulo 3: carga del grafo, recomendación, `shortestPath` y `PROFILE` |
| `./run.sh m5 M1` | Módulo 5: integra la película `M1` del XML (puedes poner otro id) |
| `./run.sh todo` | Todo lo anterior en orden |
| `./run.sh mongo` | Abre `mongosh` en `cineverse_db` |
| `./run.sh cypher` | Abre `cypher-shell` en Neo4j |
| `./run.sh down` | Detiene los contenedores (los datos se conservan) |
| `./run.sh reset` | Detiene los contenedores y **borra** los datos (para empezar de cero) |

El Módulo 4 es un documento: [modulo4_cap/analisis_cap.md](modulo4_cap/analisis_cap.md).

## Dónde se trabaja cada módulo

| Módulo | Archivos que hay que completar |
|---|---|
| 1 | `modulo1_xml/syndication_feed.xml` (≥ 5 películas, ≥ 2 distribuidoras) |
| 2 | `modulo2_mongodb/01_datos.js` (≥ 10 documentos por colección) y la justificación en su README |
| 3 | `modulo3_neo4j/cineverse_graph.cypher` (ajustar títulos a los del XML) |
| 4 | `modulo4_cap/analisis_cap.md` |
| 5 | `modulo5_integracion/integracion.py` (los `TODO`) y el guion de la demo |

Cada carpeta tiene un README con la checklist de lo que pide la especificación. Las capturas van en [evidencias](evidencias/).

**Datos compartidos:** todos los módulos usan los mismos `id` (`M1`… para películas, `U1`… para usuarios, `P1`… para personas). Las películas se definen primero en el XML y después se replican en MongoDB y Neo4j.

## Problemas comunes

| Síntoma | Solución |
|---|---|
| `Docker no está corriendo` | Abre Docker Desktop y espera a que diga *Running* |
| `port is already allocated` (7474, 7687 o 27017) | Otro contenedor usa el puerto: `docker ps` y detenlo (por ejemplo `docker stop cineverselab`) |
| Neo4j no acepta la contraseña | Cambiaste `NEO4J_PASSWORD` después de crear el volumen: `./run.sh reset` y `./run.sh up` |
| `permission denied: ./run.sh` | `chmod +x run.sh` |
| `basex: command not found` | `brew install basex` |

## Estado

- [x] Módulo 1 — XML, XPath y XQuery
- [x] Módulo 2 — MongoDB y MQL
- [x] Módulo 3 — Neo4j y Cypher
- [ ] Módulo 4 — Sharding, Replica Set y CAP
- [ ] Módulo 5 — Integración y demostración

## Equipo

| Integrante | Matrícula |
|---|---|
| José Emilio León Cruz | — |
| Rafael Alejandro Beltran Santos | zs23017374 |

Grupo LIS-701 · Bases de Datos No Convencionales

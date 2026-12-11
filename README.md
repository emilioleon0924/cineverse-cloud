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
| Python 3.10+ | Script de integración (Módulo 5) | Verificar con `python3 --version`; instalar con `brew install python` si hace falta |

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

**Importante:** `todo` y `m2` reinicializan las tres colecciones de prueba de MongoDB; úsalos sobre este entorno de demostración.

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

## Entregables y correspondencia con la especificación

| Módulo | Implementación entregada | Evidencia / documentación |
|---|---|---|
| 1 · XML | [XML](modulo1_xml/syndication_feed.xml) con 10 películas y 4 distribuidoras; [2 XPath y 1 FLWOR](modulo1_xml/consultas/); [JSON de ingesta](modulo1_xml/salida/ingesta_media_catalog.json) con 6 películas, calificación > 7.5 y año descendente | [Explicación y capturas m1_01–m1_04](modulo1_xml/README.md) |
| 2 · MongoDB | [Carga](modulo2_mongodb/01_datos.js): 10 usuarios, 10 películas y 29 sesiones; [CRUD](modulo2_mongodb/02_crud.js) con `$elemMatch`, `$push`, `$each`, `$slice`; [2 agregaciones](modulo2_mongodb/03_agregaciones.js) con `$lookup` y `$unwind`; [índice compuesto y explain](modulo2_mongodb/04_indices.js) | [Justificación de embebido/referencia y capturas m2_01–m2_04](modulo2_mongodb/README.md). COLLSCAN → IXSCAN: documentos examinados de 29 a 3 |
| 3 · Neo4j | [DDL/DML y consultas Cypher](modulo3_neo4j/cineverse_graph.cypher): restricciones, `MERGE`, 10 usuarios, 10 películas, recomendación y `shortestPath`; 33 nodos y 84 relaciones | [Modelo y capturas m3_01–m3_06b](modulo3_neo4j/README.md); [salida completa](evidencias/m3_07_ejecucion_completa.txt), incluido `PROFILE`: 3 filas y 102 DB hits |
| 4 · Distribución y CAP | [Análisis técnico final (PDF)](modulo4_cap/analisis_tecnico_cinerverse_cloud.pdf): comparación de shard keys, elección de `{ country: 1, user_id: 'hashed' }`, diagrama de Replica Set de 3 nodos, mayoría, elección automática y matriz AP/BASE frente a CP/ACID | El PDF es el entregable escrito. La especificación no exige desplegar un clúster distribuido |
| 5 · Integración | [Script Python](modulo5_integracion/integracion.py): XML → MongoDB → nodo y relaciones Neo4j → recomendación en consola | [Instrucciones](modulo5_integracion/README.md) y [salida verificada del integrador](evidencias/m5_01_integracion.txt) |

El [índice de evidencias](evidencias/README.md) enlaza las 15 capturas y las salidas de ejecución. La demostración en vivo se realiza durante la presentación final.

**Datos compartidos:** todos los módulos usan los mismos `id` (`M1`… para películas, `U1`… para usuarios, `P1`… para personas). Las películas se definen primero en el XML y después se replican en MongoDB y Neo4j.

## Problemas comunes

| Síntoma | Solución |
|---|---|
| `Docker no está corriendo` | Abre Docker Desktop y espera a que diga *Running* |
| `port is already allocated` (7474, 7687 o 27017) | Otro contenedor usa el puerto: `docker ps` y detenlo (por ejemplo `docker stop cineverselab`) |
| Neo4j no acepta la contraseña | Cambiaste `NEO4J_PASSWORD` después de crear el volumen: `./run.sh reset` y `./run.sh up` |
| `permission denied: ./run.sh` | `chmod +x run.sh` |
| `basex: command not found` | `brew install basex` |

## Demostración final

Desde la raíz, con Docker en ejecución y la preparación inicial terminada:

```bash
./run.sh todo
```

1. Mostrar los dos resultados XPath y el JSON FLWOR filtrado y ordenado.
2. Explicar que reparto y especificaciones se embeben por leerse con la película; las sesiones referencian usuario y película porque crecen de forma independiente. Mostrar CRUD, agregaciones y COLLSCAN → IXSCAN.
3. Abrir Neo4j Browser y mostrar el grafo, las recomendaciones, el camino mínimo y `PROFILE` del [script Cypher](modulo3_neo4j/cineverse_graph.cypher).
4. Explicar en el [análisis CAP](modulo4_cap/analisis_tecnico_cinerverse_cloud.pdf) la shard key, el Replica Set y los compromisos por dominio.
5. Mostrar al final del comando la lectura de M1, su escritura en MongoDB, sus relaciones `DIRECTED` y `BELONGS_TO` en Neo4j y las tres recomendaciones para Carlos. Para repetir solo la integración: `./run.sh m5 M1`.

En Neo4j Community el grafo lógico `cineverse_graph` reside en la base `neo4j`. El despliegue local usa MongoDB y Neo4j individuales; sharding, Replica Set y políticas CAP se presentan como diseño en el módulo 4.

## Estado de entrega

- [x] Módulo 1 — XML, XPath y XQuery
- [x] Módulo 2 — MongoDB y MQL
- [x] Módulo 3 — Neo4j y Cypher
- [x] Módulo 4 — Sharding, Replica Set y CAP
- [x] Módulo 5 — Integración funcional verificada

## Equipo

| Integrante | Matrícula |
|---|---|
| José Emilio León Cruz | — |
| Rafael Alejandro Beltran Santos | zs23017374 |

Grupo LIS-701 · Bases de Datos No Convencionales

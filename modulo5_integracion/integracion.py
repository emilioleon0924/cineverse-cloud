"""
Módulo 5 · Script de integración end-to-end de Cineverse Cloud.

Flujo:
  1. Lee una película del XML del Módulo 1.
  2. La inserta (upsert) en MongoDB, colección media_catalog.
  3. Crea su nodo y su relación en Neo4j.
  4. Ejecuta la recomendación social e imprime el resultado.

Uso:
  .venv/bin/python modulo5_integracion/integracion.py [ID_PELICULA]
"""
import os
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from dotenv import load_dotenv
from neo4j import GraphDatabase
from neo4j.exceptions import Neo4jError, ServiceUnavailable, AuthError
from pymongo import MongoClient
from pymongo.errors import PyMongoError

RAIZ = Path(__file__).resolve().parent.parent
load_dotenv(RAIZ / ".env")
XML_PATH = RAIZ / "modulo1_xml" / "syndication_feed.xml"


def leer_pelicula(movie_id):
    """Devuelve un dict con los datos de la película del XML."""
    raiz = ET.parse(XML_PATH).getroot()
    for dist in raiz.findall("distribuidora"):
        for p in dist.findall("pelicula"):
            if p.get("id") == movie_id:
                director = p.find("director")
                video = p.find("especificaciones/video")
                tech_specs = {
                    "video": {"resolution": video.get("resolucion")},
                    "audio": [
                        {"language": a.get("idioma"), "format": a.get("formato")}
                        for a in p.findall("especificaciones/audio")
                    ],
                }
                if video.get("codec"):
                    tech_specs["video"]["codec"] = video.get("codec")
                subtitulos = p.findall("especificaciones/subtitulos")
                if subtitulos:
                    tech_specs["subtitles"] = [s.get("idioma") for s in subtitulos]
                datos_director = None
                if director is not None:
                    datos_director = {"person_id": director.get("id"), "name": director.text}
                    if director.get("premio"):
                        datos_director["award"] = director.get("premio")
                return {
                    "_id": movie_id,
                    "title": p.findtext("titulo"),
                    "year": int(p.findtext("anio")),
                    "genres": [g.text for g in p.findall("generos/genero")],
                    "critic_score": float(p.findtext("calificacion_critica")),
                    "duration_min": int(p.findtext("duracion_min")),
                    "distributor": dist.get("nombre"),
                    "director": datos_director,
                    "cast": [
                        {"person_id": a.get("id"), "name": a.text,
                         "character": a.get("personaje")}
                        for a in p.findall("reparto/actor")
                    ],
                    "tech_specs": tech_specs,
                }
    raise SystemExit(f"No se encontró la película {movie_id} en {XML_PATH}")


def guardar_en_mongo(cliente, pelicula):
    col = cliente[os.getenv("MONGO_DB", "cineverse_db")].media_catalog
    campos = {k: v for k, v in pelicula.items() if k != "_id"}
    res = col.update_one({"_id": pelicula["_id"]}, {"$set": campos}, upsert=True)
    print(f"[MongoDB] media_catalog <- {pelicula['_id']} "
          f"({'insertada' if res.upserted_id else 'actualizada'})")
    guardada = col.find_one({"_id": pelicula["_id"]})
    if not guardada or any(guardada.get(k) != v for k, v in pelicula.items()):
        raise RuntimeError("La verificación del documento en MongoDB falló")
    print(f"  Verificado: {len(guardada['cast'])} actores, "
          f"{len(guardada['tech_specs']['audio'])} pistas de audio, "
          f"{guardada['duration_min']} minutos")


def guardar_en_neo4j(driver, pelicula):
    records, _, _ = driver.execute_query(
        """
        MERGE (m:Movie {id: $id})
        SET m.title = $title, m.year = $year, m.critic_score = $critic_score
        FOREACH (d IN $directors |
            MERGE (p:Person {id: d.person_id})
            SET p.name = d.name
            MERGE (p)-[:DIRECTED]->(m)
        )
        WITH m
        UNWIND $genres AS g
        MERGE (gen:Genre {name: g})
        MERGE (m)-[:BELONGS_TO]->(gen)
        RETURN m.id AS id, collect(gen.name) AS genres
        """,
        id=pelicula["_id"], title=pelicula["title"], year=pelicula["year"],
        critic_score=pelicula["critic_score"],
        directors=[pelicula["director"]] if pelicula["director"] else [],
        genres=pelicula["genres"], database_="neo4j",
    )
    if not records:
        raise RuntimeError("No se crearon las relaciones de género en Neo4j")
    print(f"[Neo4j] (:Movie {{id: '{pelicula['_id']}'}}) creada o actualizada")
    print(f"  BELONGS_TO: {', '.join(records[0]['genres'])}; "
          f"DIRECTED: {(pelicula['director'] or {}).get('name', 'sin director')}")


def recomendar(driver, user_id="U1"):
    records, _, _ = driver.execute_query(
        """
        MATCH (me:User {id: $user_id})-[:FOLLOWS]->(amigo:User)-[r:RATED]->(rec:Movie)
        WHERE r.score >= 4.0 AND NOT (me)-[:WATCHED]->(rec)
        RETURN rec.title AS recomendacion, amigo.name AS recomendado_por, r.score AS calificacion
        ORDER BY calificacion DESC, recomendacion, recomendado_por
        """,
        user_id=user_id, database_="neo4j",
    )
    print(f"\n[Neo4j] Recomendaciones para {user_id}:")
    if not records:
        print("  Sin recomendaciones: comprueba las interacciones cargadas con ./run.sh m3")
    for r in records:
        print(f"  - {r['recomendacion']} (por {r['recomendado_por']}, {r['calificacion']})")


def main():
    movie_id = sys.argv[1] if len(sys.argv) > 1 else "M1"
    pelicula = leer_pelicula(movie_id)
    print(f"[XML] {pelicula['title']} ({pelicula['year']}) - {pelicula['distributor']}")
    if not os.getenv("NEO4J_PASSWORD"):
        raise SystemExit("Falta NEO4J_PASSWORD. Configura .env con ./run.sh setup")
    auth = (os.getenv("NEO4J_USER", "neo4j"), os.getenv("NEO4J_PASSWORD"))
    with MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017"),
                     serverSelectionTimeoutMS=5000) as cliente, GraphDatabase.driver(
            os.getenv("NEO4J_URI", "neo4j://localhost:7687"), auth=auth,
            connection_timeout=5) as driver:
        cliente.admin.command("ping")
        driver.verify_connectivity()
        usuarios, _, _ = driver.execute_query(
            "MATCH (u:User {id: 'U1'}) RETURN u.id AS id", database_="neo4j")
        if not usuarios:
            raise SystemExit("Falta el usuario U1. Carga el grafo primero: ./run.sh m3")
        guardar_en_mongo(cliente, pelicula)
        guardar_en_neo4j(driver, pelicula)
        recomendar(driver)
    print("\n[OK] Flujo XML -> MongoDB -> Neo4j -> recomendación completado")


if __name__ == "__main__":
    try:
        main()
    except (PyMongoError, Neo4jError, ServiceUnavailable, AuthError, RuntimeError) as exc:
        raise SystemExit(f"Error de integración: {exc}\n"
                         "Comprueba .env y que MongoDB y Neo4j estén disponibles.") from exc

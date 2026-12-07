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
from pymongo import MongoClient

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
                return {
                    "_id": movie_id,
                    "title": p.findtext("titulo"),
                    "year": int(p.findtext("anio")),
                    "genres": [g.text for g in p.findall("generos/genero")],
                    "critic_score": float(p.findtext("calificacion_critica")),
                    "distributor": dist.get("nombre"),
                    "director": {
                        "person_id": director.get("id"),
                        "name": director.text,
                        "award": director.get("premio"),
                    } if director is not None else None,
                    # TODO: reparto y tech_specs embebidos, igual que en media_catalog
                }
    raise SystemExit(f"No se encontró la película {movie_id} en {XML_PATH}")


def guardar_en_mongo(pelicula):
    cliente = MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017"))
    col = cliente[os.getenv("MONGO_DB", "cineverse_db")].media_catalog
    res = col.replace_one({"_id": pelicula["_id"]}, pelicula, upsert=True)
    print(f"[MongoDB] media_catalog <- {pelicula['_id']} "
          f"({'insertada' if res.upserted_id else 'actualizada'})")


def guardar_en_neo4j(driver, pelicula):
    # TODO: crear también la relación con su género y con algún usuario (WATCHED/RATED)
    driver.execute_query(
        """
        MERGE (m:Movie {id: $id}) SET m.title = $title, m.year = $year
        WITH m
        UNWIND $genres AS g
        MERGE (gen:Genre {name: g})
        MERGE (m)-[:BELONGS_TO]->(gen)
        """,
        id=pelicula["_id"], title=pelicula["title"], year=pelicula["year"],
        genres=pelicula["genres"], database_="neo4j",
    )
    print(f"[Neo4j] (:Movie {{id: '{pelicula['_id']}'}}) creada o actualizada")


def recomendar(driver, user_id="U1"):
    records, _, _ = driver.execute_query(
        """
        MATCH (me:User {id: $user_id})-[:FOLLOWS]->(amigo:User)-[r:RATED]->(rec:Movie)
        WHERE r.score >= 4.0 AND NOT (me)-[:WATCHED]->(rec)
        RETURN rec.title AS recomendacion, amigo.name AS recomendado_por, r.score AS calificacion
        ORDER BY calificacion DESC
        """,
        user_id=user_id, database_="neo4j",
    )
    print(f"\n[Neo4j] Recomendaciones para {user_id}:")
    for r in records:
        print(f"  - {r['recomendacion']} (por {r['recomendado_por']}, {r['calificacion']})")


def main():
    movie_id = sys.argv[1] if len(sys.argv) > 1 else "M1"
    pelicula = leer_pelicula(movie_id)
    print(f"[XML] {pelicula['title']} ({pelicula['year']}) - {pelicula['distributor']}")
    guardar_en_mongo(pelicula)
    auth = (os.getenv("NEO4J_USER", "neo4j"), os.getenv("NEO4J_PASSWORD"))
    with GraphDatabase.driver(os.getenv("NEO4J_URI", "neo4j://localhost:7687"), auth=auth) as driver:
        guardar_en_neo4j(driver, pelicula)
        recomendar(driver)


if __name__ == "__main__":
    main()

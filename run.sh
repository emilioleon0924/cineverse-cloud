#!/usr/bin/env bash
# Cineverse Cloud: un comando por paso.
# Uso: ./run.sh <comando>     (./run.sh ayuda para ver la lista)
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")" && pwd)"
cd "$RAIZ"

azul() { printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
error() { printf '\033[1;31mError: %s\033[0m\n' "$*" >&2; exit 1; }

cargar_env() {
  [ -f .env ] || error "falta .env. Ejecuta primero: ./run.sh setup"
  set -a; . ./.env; set +a
}

verificar_docker() {
  command -v docker >/dev/null || error "Docker no está instalado"
  docker info >/dev/null 2>&1 || error "Docker no está corriendo. Abre Docker Desktop y vuelve a intentar"
}

esperar_servicios() {
  azul "Esperando a MongoDB"
  for _ in $(seq 1 60); do
    docker exec cineverse-mongo mongosh --quiet --eval 'db.runCommand({ping:1}).ok' >/dev/null 2>&1 && break
    sleep 2
  done
  docker exec cineverse-mongo mongosh --quiet --eval 'db.runCommand({ping:1}).ok' >/dev/null 2>&1 \
    || error "MongoDB no respondió"
  echo "MongoDB listo"

  azul "Esperando a Neo4j"
  for _ in $(seq 1 60); do
    docker exec cineverse-neo4j cypher-shell -u "$NEO4J_USER" -p "$NEO4J_PASSWORD" 'RETURN 1;' >/dev/null 2>&1 && break
    sleep 2
  done
  docker exec cineverse-neo4j cypher-shell -u "$NEO4J_USER" -p "$NEO4J_PASSWORD" 'RETURN 1;' >/dev/null 2>&1 \
    || error "Neo4j no respondió (¿cambiaste la contraseña después de crear el volumen? usa ./run.sh reset)"
  echo "Neo4j listo"
}

cmd_setup() {
  azul "Configuración inicial"
  if [ ! -f .env ]; then
    cp .env.example .env
    echo "Se creó .env a partir de .env.example (puedes cambiar la contraseña de Neo4j)"
  else
    echo ".env ya existe"
  fi
  if [ ! -d .venv ]; then
    python3 -m venv .venv
  fi
  .venv/bin/pip install -q --upgrade pip
  .venv/bin/pip install -q -r requirements.txt
  echo "Entorno de Python listo en .venv"
  command -v basex >/dev/null || echo "Aviso: BaseX no está instalado (brew install basex); lo necesita el Módulo 1"
}

cmd_up() {
  cargar_env; verificar_docker
  azul "Levantando MongoDB y Neo4j"
  docker compose up -d
  esperar_servicios
  echo
  echo "MongoDB:       mongodb://localhost:27017"
  echo "Neo4j Browser: http://localhost:7474  (usuario: $NEO4J_USER)"
}

cmd_down() {
  verificar_docker
  azul "Deteniendo contenedores (los datos se conservan)"
  docker compose down
}

cmd_reset() {
  verificar_docker
  azul "Borrando contenedores Y datos de MongoDB y Neo4j"
  docker compose down -v
}

cmd_m1() {
  command -v basex >/dev/null || error "BaseX no está instalado (brew install basex)"
  cd modulo1_xml
  for q in consultas/xpath1_4k_esmx.xq consultas/xpath2_directores_premio.xq; do
    azul "Módulo 1 · $q"
    basex -i syndication_feed.xml "$q"
    echo
  done
  azul "Módulo 1 · consultas/flwor_ingesta.xq → salida/ingesta_media_catalog.json"
  mkdir -p salida
  basex -i syndication_feed.xml consultas/flwor_ingesta.xq > salida/ingesta_media_catalog.json
  cat salida/ingesta_media_catalog.json
  echo
  echo "Guardado en modulo1_xml/salida/ingesta_media_catalog.json"
}

cmd_m2() {
  cargar_env; verificar_docker
  for s in 01_datos.js 02_crud.js 03_agregaciones.js 04_indices.js; do
    azul "Módulo 2 · $s"
    docker exec cineverse-mongo mongosh --quiet "$MONGO_DB" "/scripts/$s"
  done
}

cmd_m3() {
  cargar_env; verificar_docker
  azul "Módulo 3 · cineverse_graph.cypher"
  docker exec -i cineverse-neo4j cypher-shell -u "$NEO4J_USER" -p "$NEO4J_PASSWORD" --format plain \
    < modulo3_neo4j/cineverse_graph.cypher
}

cmd_m5() {
  cargar_env
  [ -x .venv/bin/python ] || error "falta el entorno de Python. Ejecuta: ./run.sh setup"
  azul "Módulo 5 · integración XML → MongoDB → Neo4j"
  .venv/bin/python modulo5_integracion/integracion.py "${1:-M1}"
}

cmd_mongo() { cargar_env; docker exec -it cineverse-mongo mongosh "$MONGO_DB"; }
cmd_cypher() { cargar_env; docker exec -it cineverse-neo4j cypher-shell -u "$NEO4J_USER" -p "$NEO4J_PASSWORD"; }

cmd_todo() {
  cmd_up
  cmd_m1
  cmd_m2
  cmd_m3
  cmd_m5 "${1:-M1}"
  azul "Listo"
}

cmd_ayuda() {
  cat <<'EOF'
Uso: ./run.sh <comando>

  setup     Crea .env y el entorno de Python (.venv) con las dependencias
  up        Levanta MongoDB y Neo4j con Docker y espera a que respondan
  m1        Módulo 1: consultas XPath y XQuery con BaseX
  m2        Módulo 2: carga, CRUD, agregaciones e índice en MongoDB
  m3        Módulo 3: carga del grafo y consultas Cypher en Neo4j
  m5 [ID]   Módulo 5: script de integración (película del XML, por defecto M1)
  todo      up + m1 + m2 + m3 + m5
  mongo     Abre mongosh en cineverse_db
  cypher    Abre cypher-shell en Neo4j
  down      Detiene los contenedores (conserva los datos)
  reset     Detiene los contenedores y BORRA los datos

Primera vez:  ./run.sh setup  y luego  ./run.sh todo
EOF
}

case "${1:-ayuda}" in
  setup) cmd_setup ;;
  up) cmd_up ;;
  down) cmd_down ;;
  reset) cmd_reset ;;
  m1) cmd_m1 ;;
  m2) cmd_m2 ;;
  m3) cmd_m3 ;;
  m5) shift; cmd_m5 "${1:-M1}" ;;
  todo) shift; cmd_todo "${1:-M1}" ;;
  mongo) cmd_mongo ;;
  cypher) cmd_cypher ;;
  ayuda|help|-h|--help) cmd_ayuda ;;
  *) echo "Comando desconocido: $1"; cmd_ayuda; exit 1 ;;
esac

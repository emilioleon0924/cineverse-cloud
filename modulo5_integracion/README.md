# Módulo 5 — Integración y demostración

Script `integracion.py`: XML → MongoDB → Neo4j → recomendación en consola.

## Entregables

- [ ] El script lee una película del XML
- [ ] La inserta en MongoDB (`media_catalog`)
- [ ] Crea su nodo y relación en Neo4j
- [ ] Ejecuta la recomendación social en consola
- [ ] Captura de la ejecución en `../evidencias/`
- [ ] Guion de la demostración en vivo (abajo)

## Cómo ejecutar

```bash
# desde la raíz del repo, con docker compose arriba y .env configurado
.venv/bin/python modulo5_integracion/integracion.py M1
```

## Guion de la demo (TODO)

1. Mostrar la película en el XML y la consulta XQuery.
2. Ejecutar el script.
3. Mostrar el documento en MongoDB y el nodo en Neo4j Browser.
4. Explicar las decisiones de modelado (embebido/referencia, grafo, shard key).

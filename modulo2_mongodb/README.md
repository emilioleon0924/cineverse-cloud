# Módulo 2 — MongoDB y MQL

Base de datos `cineverse_db` con **al menos 10 documentos por colección**.

## Entregables

- [ ] `01_datos.js`: colecciones `users`, `media_catalog` (reparto y especificaciones técnicas **embebidos**) y `playback_sessions` (**referencia** a usuario y película)
- [ ] `02_crud.js`: consulta con `$elemMatch` y actualización con `$push` + `$each` + `$slice` (últimas 5 búsquedas)
- [ ] `03_agregaciones.js`: top 5 por minutos reproducidos (`$lookup`) y conteo + promedio por género (`$unwind`)
- [ ] `04_indices.js`: índice compuesto + `explain('executionStats')` antes (COLLSCAN) y después (IXSCAN)
- [ ] Justificación de embebido frente a referencia (abajo)
- [ ] Capturas en `../evidencias/`

## Cómo ejecutar

```bash
docker exec -it cineverse-mongo mongosh cineverse_db /scripts/01_datos.js
docker exec -it cineverse-mongo mongosh cineverse_db /scripts/02_crud.js
docker exec -it cineverse-mongo mongosh cineverse_db /scripts/03_agregaciones.js
docker exec -it cineverse-mongo mongosh cineverse_db /scripts/04_indices.js
```

## Justificación del diseño

| Dato | Decisión | Motivo |
|---|---|---|
| Reparto y especificaciones técnicas en `media_catalog` | Embebido | TODO |
| Usuario y película en `playback_sessions` | Referencia (`user_id`, `media_id`) | TODO |
| Últimas búsquedas en `users` | Embebido y acotado a 5 con `$slice` | TODO |

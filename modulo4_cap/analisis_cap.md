# Módulo 4 — Distribución, Escalabilidad y Teorema CAP

Análisis técnico escrito; no requiere desplegar un clúster.

## 1. Selección de Shard Key para `playback_sessions`

| Criterio | Candidata A: monótona (`{ started_at: 1 }` o `_id`) | Candidata B: zonal compuesta (`{ country: 1, user_id: 'hashed' }`) |
|---|---|---|
| Distribución de escrituras | TODO | TODO |
| Riesgo de *hot shard* | TODO | TODO |
| Consultas por usuario | TODO | TODO |
| Localidad geográfica (zonas) | TODO | TODO |

**Decisión:** TODO — justificar cuál evita el cuello de botella de escritura.

## 2. Replica Set de 3 nodos

```mermaid
flowchart LR
    App[Aplicación] -->|escrituras| P[(Primario)]
    P -->|replicación oplog| S1[(Secundario 1)]
    P -->|replicación oplog| S2[(Secundario 2)]
    S1 <-. heartbeat .-> S2
    P <-. heartbeat .-> S1
    P <-. heartbeat .-> S2
```

- **Papel de `writeConcern: { w: 'majority' }`:** TODO
- **Elección automática ante caída del primario:** TODO (heartbeats, `electionTimeoutMillis`, votos, mayoría 2 de 3)

## 3. Matriz CAP simplificada

| Dominio | Prioridad | Modelo | Justificación |
|---|---|---|---|
| Catálogo / Streaming | AP | BASE | TODO |
| Facturación / Licencias | CP | ACID | TODO |

## Conclusión

TODO

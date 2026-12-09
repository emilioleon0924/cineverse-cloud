# Módulo 4 — Distribución, Escalabilidad y Teorema CAP

Este análisis propone cómo escalar Cineverse Cloud cuando aumenten el catálogo y las sesiones de reproducción. Parte del modelo de `cineverse_db`: `users` y `media_catalog` contienen los datos de usuarios y películas; `playback_sessions` registra cada reproducción mediante referencias `user_id` y `media_id`.

**Alcance:** es una propuesta arquitectónica. El prototipo usa MongoDB 7 en un único contenedor, sin sharding ni Replica Set configurados. El módulo no requiere desplegar un clúster distribuido; tampoco presenta mediciones de rendimiento de esa arquitectura.

## 1. Selección de Shard Key para `playback_sessions`

| Criterio | Candidata A: monótona (`{ started_at: 1 }` o `_id`) | Candidata B: zonal compuesta (`{ country: 1, user_id: 'hashed' }`) |
|---|---|---|
| Distribución de escrituras | Con fragmentación por rangos, las nuevas sesiones llegan al extremo creciente de la clave y concentran las inserciones en el shard que contiene ese rango. | Dentro de cada país, el hash de usuarios distintos permite repartir sus sesiones entre rangos ubicados en varios shards. |
| Riesgo de *hot shard* | Alto para inserciones ordenadas por fecha o ID creciente: repartir los datos históricos no elimina la concentración de escrituras nuevas. | Menor con muchos usuarios activos y varios shards por zona. Un usuario excepcionalmente activo o una zona con poca capacidad todavía puede generar concentración. |
| Consultas por usuario | Filtrar solo por `user_id` no identifica un rango de la shard key; puede requerir consultar todos los shards. | La igualdad sobre `country` y `user_id` permite dirigir la consulta al rango correspondiente. Sin `country`, no se garantiza el mismo direccionamiento. |
| Localidad geográfica (zonas) | La fecha o el ID no expresan el país, por lo que no permiten delimitar zonas nacionales con esta clave. | El prefijo `country` permite definir rangos por país y asignarlos a shards de la zona correspondiente. Las zonas se configuran explícitamente. |
| Consultas globales por fecha | La fecha como clave facilita localizar rangos temporales. | `started_at` queda fuera de la clave; un informe temporal global puede consultar varios shards y combinar sus resultados. |

**Decisión:** elegir `{ country: 1, user_id: 'hashed' }` para `playback_sessions`. La carga esperada combina inserciones continuas de muchos usuarios con consultas a su historial. El hash evita que todas las sesiones nuevas se dirijan al mismo extremo temporal; `country` conserva la posibilidad de ubicar datos por zona. MongoDB calcula el hash, por lo que la aplicación mantiene el `user_id` original. [Documentación de hashed sharding](https://www.mongodb.com/docs/v7.0/core/hashed-sharding/).

En los datos del proyecto ya existen `country`, `user_id` y `started_at`. El país de una sesión debe conservar su significado histórico y enviarse en las consultas cuando se conozca. Para el historial de Carlos se propone filtrar por `{ country: 'MX', user_id: 'U1' }` y ordenar por `started_at`. El índice existente `{ user_id: 1, started_at: -1 }` sigue siendo útil dentro de cada shard: la shard key dirige la consulta y el índice local facilita recuperar las sesiones en orden.

La elección tiene tres condiciones: distribuir rangos de usuarios entre varios shards por zona, dimensionar cada zona según su demanda y supervisar usuarios con actividad desproporcionada. Todas las sesiones con el mismo par país/usuario tienen la misma shard key, así que no pueden repartirse entre shards por esa clave. Asignar México a un único shard tampoco permitiría distribuir su carga entre varios. El hash reduce la concentración entre usuarios; no garantiza equilibrio de tráfico. [Criterios de selección de shard key](https://www.mongodb.com/docs/v7.0/core/sharding-choose-a-shard-key/).

La distribución geográfica requiere asociar shards a zonas y definir sus rangos; escribir `country` en la clave no crea esas reglas automáticamente. El balancer mueve los rangos respetando las zonas configuradas. Para una colección vacía con prefijo no hash se planificarían las zonas y la distribución inicial antes de iniciar la ingesta. [Zonas](https://www.mongodb.com/docs/v7.0/core/zone-sharding/), [distribución inicial de claves compuestas](https://www.mongodb.com/docs/v7.0/core/hashed-sharding/).

La comparación monótona supone un ID creciente; el `_id` real de la muestra es una cadena como `S01`. No todo `_id` es monótono por definición.

## 2. Replica Set de 3 nodos

```mermaid
flowchart LR
    App[Aplicación] -->|lecturas por defecto y escrituras| P[(Primario)]
    P -->|replicación oplog| S1[(Secundario 1)]
    P -->|replicación oplog| S2[(Secundario 2)]
    S1 <-. heartbeat .-> S2
    P <-. heartbeat .-> S1
    P <-. heartbeat .-> S2
```

Se proponen tres miembros con datos y voto, sin árbitro: un primario que recibe las escrituras y dos secundarios que replican los cambios del oplog. Cada miembro conserva una copia del mismo conjunto de datos. En un despliegue real se ubicarían en dominios de fallo distintos; tres contenedores en una sola computadora siguen dependiendo de esa computadora.

### Confirmación de escrituras

Con `writeConcern: { w: 'majority' }`, una escritura se confirma cuando alcanza la mayoría requerida: **2 de los 3 miembros**, el primario y al menos un secundario. No es necesario esperar al tercero. En MongoDB 7 con WiredTiger y la configuración predeterminada de journaling de mayoría, la confirmación espera su persistencia en el journal. Esto protege las escrituras confirmadas frente a la caída de un miembro, a cambio de esperar replicación. [Write concern](https://www.mongodb.com/docs/v7.0/reference/write-concern/).

Por ejemplo, si una sesión se confirma en el primario y el secundario 1, la caída del primario deja una copia confirmada disponible para la recuperación. Con `w: 1`, una escritura confirmada solo por el primario podría revertirse si este falla antes de replicarla. `majority` no garantiza que cualquier lectura de un secundario vea inmediatamente el cambio; las garantías de lectura se configuran por separado. [Confirmación y riesgos de rollback](https://www.mongodb.com/docs/v7.0/reference/write-concern/).

### Elección automática

1. Los miembros intercambian *heartbeats* para comprobar conectividad. En MongoDB 7 se envían normalmente cada 2 segundos; `electionTimeoutMillis` tiene un valor predeterminado de 10 000 ms.
2. Al perder contacto con el primario durante el tiempo configurado, un secundario elegible inicia una elección. Intervienen su estado de replicación y su prioridad.
3. El candidato necesita una mayoría de votos: 2 de 3. Los secundarios conectados pueden elegir un nuevo primario y el cliente descubre el cambio mediante el driver.
4. Durante la elección no se procesan escrituras. Si solo queda un miembro conectado, no puede elegir primario ni confirmar escrituras de mayoría.
5. Si el antiguo primario queda aislado con una minoría, abandona el rol cuando detecta esa situación. Al reconectarse se sincroniza como secundario; los cambios que no quedaron confirmados por mayoría pueden revertirse.

El tiempo de recuperación depende de la detección, la red, la elección y la puesta al día del candidato; los 10 segundos no son una garantía de recuperación completa. [Elecciones de Replica Set](https://www.mongodb.com/docs/v7.0/core/replica-set-elections/).

La replicación proporciona redundancia y recuperación automática; el sharding reparte datos y carga. En una arquitectura que combine ambos, cada shard sería a su vez un Replica Set.

## 3. Matriz CAP simplificada

CAP describe el compromiso durante una partición de red: no se puede garantizar simultáneamente una vista única y actual de los datos (**C**, consistencia linealizable) y una respuesta exitosa a cada solicitud recibida por un nodo no fallido (**A**, disponibilidad). Se asume que las particiones (**P**) pueden ocurrir.

La matriz expresa la política propuesta por dominio. BASE significa disponibilidad básica, estado flexible y consistencia eventual; ACID significa atomicidad, consistencia de invariantes, aislamiento y durabilidad. Son conceptos distintos de CAP: usar transacciones ACID no demuestra por sí solo consistencia linealizable entre todas las réplicas.

| Dominio | Prioridad | Modelo | Comportamiento propuesto durante una partición | Justificación |
|---|---|---|---|---|
| Catálogo / Streaming | AP | BASE | Servir metadatos y contenido disponible desde cachés o réplicas accesibles, aceptando temporalmente versiones anteriores. Diferir actualizaciones no críticas y reconciliarlas al recuperar conectividad. | Un título o una descripción ligeramente desactualizados son tolerables para mantener la navegación y reproducción autorizada. |
| Facturación / Licencias | CP | ACID | Rechazar o posponer cobros y nuevas autorizaciones si no se puede verificar el estado consistente requerido. | Evita confirmar cobros duplicados, exceder licencias o conceder acceso con una autorización incierta. Se acepta indisponibilidad temporal para preservar esas reglas. |

**Aplicación a Cineverse Cloud:** la ficha de una película y las recomendaciones pueden mostrar una versión anterior. El progreso de reproducción puede enviarse después con identificadores que permitan deduplicar eventos. El cobro y la asignación de licencias necesitan operaciones atómicas, validaciones de concurrencia e idempotencia. Si se implementaran en MongoDB, habría que definir las transacciones y garantías de lectura/escritura apropiadas; `w: 'majority'` por sí solo no resuelve todo el diseño CP.

La reproducción solo continúa cuando existe una autorización vigente y verificable, por ejemplo una licencia previamente emitida y aún válida. Si no puede comprobarse, se aplica la política CP del dominio de licencias. La disponibilidad del catálogo no autoriza a omitir controles de acceso.

La política AP es una propuesta para el servicio completo, apoyada en cachés, distribución de contenido y sincronización posterior. Un Replica Set de MongoDB con escrituras de mayoría deja de confirmarlas cuando pierde la mayoría; permitir lecturas atrasadas no lo convierte en un sistema AP para todas las operaciones. El prototipo actual tampoco implementa cobros, licencias ni reconciliación; esos dominios se incluyen para justificar la matriz solicitada.

## Conclusión

Para la telemetría de Cineverse Cloud se elige `{ country: 1, user_id: 'hashed' }` porque permite repartir las escrituras de distintos usuarios y organizar zonas geográficas, siempre que exista capacidad suficiente dentro de cada zona. Se propone proteger cada shard con un Replica Set de tres miembros y confirmar escrituras por mayoría. La política del servicio prioriza disponibilidad con datos eventualmente consistentes para catálogo y recomendaciones, y preserva las reglas de negocio para cobros y licencias aun cuando eso obligue a detener temporalmente esas operaciones. Estas decisiones quedan justificadas a nivel de diseño; su validación de rendimiento y tolerancia a fallos requeriría un despliegue distribuido posterior.

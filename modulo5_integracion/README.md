# Módulo 5 — Integración funcional y demostración local

El integrador ejecuta XML → MongoDB → Neo4j → recomendación social para Carlos (`U1`).

## Preparación

Desde la raíz del proyecto:

```bash
./run.sh setup
./run.sh up
```

Si las bases todavía no tienen los datos de prueba, ejecuta `./run.sh m2` y `./run.sh m3`.
**Atención:** `m2` borra y vuelve a crear las tres colecciones de prueba. `m3` usa `MERGE` y se puede repetir.

Configura las conexiones en `.env`, tomando como referencia `.env.example`. Las dependencias están en `requirements.txt` y se instalan con `setup`.

## Ejecución

```bash
./run.sh m5 M1
```

Lee la película completa, con premio, codec y subtítulos opcionales. Hace un `upsert` por `_id` en MongoDB, comprueba el documento guardado y usa `MERGE` para la película, géneros y director en Neo4j. Conserva campos adicionales existentes en MongoDB. Las interacciones sociales proceden del módulo 3.

Se puede repetir sin duplicar la película ni las relaciones. Las dos bases se escriben por separado; no hay una transacción distribuida. Si falla Neo4j después de guardar en MongoDB, corrige la conexión y repite el comando.

Con los datos originales, U1 recibe Odisea Interestelar (Ana, 5.0), Ecos del Abismo (Sofia, 4.8) y Horizonte Cero (Fernanda, 4.8).

## Demostración requerida

Ejecutar el flujo completo y explicar las decisiones de modelado: datos embebidos y referencias en MongoDB, y relaciones sociales en Neo4j.

## Evidencia de ejecución

La [salida de consola](../evidencias/m5_01_integracion.txt) muestra la ejecución con M1 y las recomendaciones para Carlos. M1 aparece como actualizada porque ya está en los datos de prueba.

La [secuencia de la demostración](../README.md#demostración-final) está en el README principal.

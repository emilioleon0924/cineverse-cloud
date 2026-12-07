// =====================================================================
// Módulo 2 · Operaciones CRUD avanzadas
// Ejecutar: ./run.sh m2   (requiere haber corrido 01_datos.js)
// =====================================================================
db = db.getSiblingDB('cineverse_db');

// ---------------------------------------------------------------------
// 1) Consulta con $elemMatch sobre un arreglo interno
//    Películas que tienen UNA MISMA pista de audio que sea es-MX y Dolby Atmos.
// ---------------------------------------------------------------------
print('1) $elemMatch: películas con una pista de audio es-MX en Dolby Atmos');
db.media_catalog
  .find(
    { 'tech_specs.audio': { $elemMatch: { language: 'es-MX', format: 'Dolby Atmos' } } },
    { title: 1, 'tech_specs.audio': 1 }
  )
  .sort({ _id: 1 })
  .forEach(m => {
    const pistas = m.tech_specs.audio.map(a => `${a.language} ${a.format}`).join(', ');
    print(`   ${m._id.padEnd(4)} ${m.title.padEnd(22)} audio: ${pistas}`);
  });

// Sin $elemMatch cada condición puede cumplirse en una pista DISTINTA:
const sinElemMatch = db.media_catalog.countDocuments({
  'tech_specs.audio.language': 'es-MX',
  'tech_specs.audio.format': 'Dolby Atmos',
});
const conElemMatch = db.media_catalog.countDocuments({
  'tech_specs.audio': { $elemMatch: { language: 'es-MX', format: 'Dolby Atmos' } },
});
print(`   Con $elemMatch: ${conElemMatch} películas | sin $elemMatch (condiciones sueltas): ${sinElemMatch}`);

// ---------------------------------------------------------------------
// 2) Actualización controlada con $push + $each + $slice
//    Agrega búsquedas nuevas y conserva solo las últimas 5.
// ---------------------------------------------------------------------
print('\n2) $push + $each + $slice: últimas 5 búsquedas de Carlos (U1)');
print(`   Antes:   ${JSON.stringify(db.users.findOne({ _id: 'U1' }).recent_searches)}`);

const r = db.users.updateOne(
  { _id: 'U1' },
  { $push: { recent_searches: { $each: ['sombras ciberneticas', 'kenji morita'], $slice: -5 } } }
);

print(`   Después: ${JSON.stringify(db.users.findOne({ _id: 'U1' }).recent_searches)}`);
print(`   matchedCount: ${r.matchedCount}, modifiedCount: ${r.modifiedCount}`);

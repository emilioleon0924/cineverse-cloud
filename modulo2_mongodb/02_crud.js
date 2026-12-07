// Módulo 2 · Operaciones CRUD avanzadas
db = db.getSiblingDB('cineverse_db');

// 1) $elemMatch sobre un arreglo interno
// TODO: ajustar la condición (ejemplo: pista de audio es-MX en Dolby Atmos)
printjson(
  db.media_catalog.find(
    { 'tech_specs.audio': { $elemMatch: { language: 'es-MX', format: 'Dolby Atmos' } } },
    { title: 1, 'tech_specs.audio': 1 }
  ).toArray()
);

// 2) Mantener solo las últimas 5 búsquedas del usuario
db.users.updateOne(
  { _id: 'U1' },
  { $push: { recent_searches: { $each: ['nueva búsqueda'], $slice: -5 } } }
);
printjson(db.users.findOne({ _id: 'U1' }, { recent_searches: 1 }));

// Módulo 2 · Carga de datos de cineverse_db
// Ejecutar: mongosh cineverse_db 01_datos.js
// TODO: completar al menos 10 documentos por colección, con los mismos id que el XML y Neo4j.

db = db.getSiblingDB('cineverse_db');
db.users.drop();
db.media_catalog.drop();
db.playback_sessions.drop();

// ---------------------------------------------------------------- users
db.users.insertMany([
  {
    _id: 'U1',
    name: 'Carlos',
    country: 'MX',
    plan: 'premium',
    recent_searches: ['ciencia ficción', 'odisea'],
  },
  // TODO: U2 ... U10
]);

// ---------------------------------------------------------------- media_catalog (embebido)
db.media_catalog.insertMany([
  {
    _id: 'M1',
    title: 'Odisea Interestelar',
    year: 2024,
    genres: ['Sci-Fi', 'Aventura'],
    critic_score: 8.4,
    duration_min: 142,
    distributor: 'Aurora Films',
    director: { person_id: 'P1', name: 'Elena Rostova', award: 'Hugo' },
    cast: [
      { person_id: 'P10', name: 'Nombre Actor', character: 'Capitana Ríos' },
    ],
    tech_specs: {
      video: { resolution: '4K-HDR', codec: 'HEVC' },
      audio: [
        { language: 'es-MX', format: 'Dolby Atmos' },
        { language: 'en-US', format: 'Dolby Atmos' },
      ],
    },
  },
  // TODO: M2 ... M10
]);

// ---------------------------------------------------------------- playback_sessions (referencia)
db.playback_sessions.insertMany([
  {
    user_id: 'U1',          // referencia a users._id
    media_id: 'M1',         // referencia a media_catalog._id
    country: 'MX',
    started_at: ISODate('2026-11-20T21:00:00Z'),
    minutes_watched: 95,
    device: 'smart-tv',
  },
  // TODO: al menos 10 sesiones
]);

print(`users: ${db.users.countDocuments()}`);
print(`media_catalog: ${db.media_catalog.countDocuments()}`);
print(`playback_sessions: ${db.playback_sessions.countDocuments()}`);

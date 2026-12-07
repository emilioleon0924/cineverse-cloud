// Módulo 2 · Pipelines del Aggregation Framework
db = db.getSiblingDB('cineverse_db');

// 1) Top 5 de contenidos por minutos totales reproducidos ($lookup)
print('--- Top 5 por minutos reproducidos');
printjson(db.playback_sessions.aggregate([
  { $group: { _id: '$media_id', total_minutes: { $sum: '$minutes_watched' } } },
  { $sort: { total_minutes: -1 } },
  { $limit: 5 },
  { $lookup: { from: 'media_catalog', localField: '_id', foreignField: '_id', as: 'media' } },
  { $unwind: '$media' },
  { $project: { _id: 0, media_id: '$_id', title: '$media.title', total_minutes: 1 } },
]).toArray());

// 2) Conteo y calificación promedio por género ($unwind)
print('--- Conteo y promedio por género');
printjson(db.media_catalog.aggregate([
  { $unwind: '$genres' },
  { $group: { _id: '$genres', titles: { $sum: 1 }, avg_score: { $avg: '$critic_score' } } },
  { $sort: { titles: -1 } },
]).toArray());

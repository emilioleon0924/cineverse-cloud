// =====================================================================
// Módulo 2 · Pipelines del Aggregation Framework
// Ejecutar: ./run.sh m2   (requiere haber corrido 01_datos.js)
// =====================================================================
db = db.getSiblingDB('cineverse_db');

// ---------------------------------------------------------------------
// 1) Top 5 de contenidos por minutos totales reproducidos
//    Agrupa las sesiones por película y une el catálogo con $lookup.
// ---------------------------------------------------------------------
print('1) Top 5 de contenidos por minutos reproducidos ($group + $lookup)');
let lugar = 0;
db.playback_sessions.aggregate([
  { $group: { _id: '$media_id', total_minutes: { $sum: '$minutes_watched' }, sessions: { $sum: 1 } } },
  { $sort: { total_minutes: -1 } },
  { $limit: 5 },
  { $lookup: { from: 'media_catalog', localField: '_id', foreignField: '_id', as: 'media' } },
  { $unwind: '$media' },
  {
    $project: {
      _id: 0, media_id: '$_id', title: '$media.title', genres: '$media.genres',
      sessions: 1, total_minutes: 1,
    },
  },
]).forEach(d => {
  lugar += 1;
  print(`   ${lugar}. ${d.media_id.padEnd(4)} ${d.title.padEnd(22)} ${String(d.total_minutes).padStart(4)} min` +
        `  (${d.sessions} sesiones)  [${d.genres.join(', ')}]`);
});

// ---------------------------------------------------------------------
// 2) Conteo y calificación crítica promedio por género
//    $unwind desarma el arreglo genres: una película con 2 géneros cuenta en ambos.
// ---------------------------------------------------------------------
print('\n2) Conteo y calificación promedio por género ($unwind + $group)');
db.media_catalog.aggregate([
  { $unwind: '$genres' },
  {
    $group: {
      _id: '$genres',
      titles: { $sum: 1 },
      avg_score: { $avg: '$critic_score' },
      movies: { $push: '$title' },
    },
  },
  { $project: { _id: 0, genre: '$_id', titles: 1, avg_score: { $round: ['$avg_score', 2] }, movies: 1 } },
  { $sort: { titles: -1, avg_score: -1 } },
]).forEach(g => {
  const t = `${g.titles} ${g.titles === 1 ? 'título ' : 'títulos'}`;
  print(`   ${g.genre.padEnd(10)} ${t}  promedio ${g.avg_score.toFixed(2)}  ${g.movies.join(', ')}`);
});

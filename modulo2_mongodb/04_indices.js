// Módulo 2 · Índice compuesto y explain('executionStats')
db = db.getSiblingDB('cineverse_db');

// TODO: elegir la consulta a optimizar y el índice compuesto que la cubre
const filtro = { user_id: 'U1', started_at: { $gte: ISODate('2026-11-01T00:00:00Z') } };

function resumen(etiqueta) {
  const plan = db.playback_sessions.find(filtro).explain('executionStats');
  const etapa = JSON.stringify(plan.queryPlanner.winningPlan).match(/COLLSCAN|IXSCAN/)[0];
  print(`${etiqueta}: ${etapa} | docs examinados: ${plan.executionStats.totalDocsExamined}` +
        ` | devueltos: ${plan.executionStats.nReturned}`);
}

db.playback_sessions.dropIndexes();
resumen('Antes del índice');

db.playback_sessions.createIndex({ user_id: 1, started_at: -1 }, { name: 'idx_user_fecha' });
resumen('Después del índice');

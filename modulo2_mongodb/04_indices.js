// =====================================================================
// Módulo 2 · Índice compuesto y explain('executionStats')
// Ejecutar: ./run.sh m2   (requiere haber corrido 01_datos.js)
//
// Consulta a optimizar: historial reciente de un usuario
// ("sesiones de Carlos desde el 1 de noviembre, de la más nueva a la más vieja"),
// la que la app ejecuta cada vez que se abre "Seguir viendo".
// =====================================================================
db = db.getSiblingDB('cineverse_db');

const filtro = { user_id: 'U1', started_at: { $gte: ISODate('2026-11-01T00:00:00Z') } };
const orden = { started_at: -1 };

function etapas(plan) {
  // Recorre el plan ganador y devuelve sus etapas (por ejemplo FETCH <- IXSCAN)
  const out = [];
  let p = plan.queryPlanner.winningPlan;
  p = p.queryPlan || p; // motor SBE (MongoDB 7) guarda el plan en queryPlan
  while (p) {
    out.push(p.stage + (p.indexName ? `(${p.indexName})` : ''));
    p = p.inputStage;
  }
  return out.join(' <- ');
}

function medir(etiqueta) {
  const plan = db.playback_sessions.find(filtro).sort(orden).explain('executionStats');
  const s = plan.executionStats;
  print(`\n${etiqueta}`);
  print(`   plan:                ${etapas(plan)}`);
  print(`   nReturned:           ${s.nReturned}`);
  print(`   totalKeysExamined:   ${s.totalKeysExamined}`);
  print(`   totalDocsExamined:   ${s.totalDocsExamined}`);
  print(`   executionTimeMillis: ${s.executionTimeMillis}`);
}

print('Consulta: db.playback_sessions.find({ user_id: "U1", started_at: { $gte: 2026-11-01 } }).sort({ started_at: -1 })');

db.playback_sessions.dropIndexes(); // deja solo el índice _id para la medición inicial
medir('ANTES del índice compuesto');

db.playback_sessions.createIndex({ user_id: 1, started_at: -1 }, { name: 'idx_user_fecha' });
medir('DESPUÉS de createIndex({ user_id: 1, started_at: -1 })');

print('\nÍndices de playback_sessions:');
db.playback_sessions.getIndexes().forEach(i => print(`   ${i.name.padEnd(16)} ${JSON.stringify(i.key)}`));

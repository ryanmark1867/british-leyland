// Plays many games with simple strategies to check balance: node tools/simulate.js
require('../js/data.js'); require('../js/engine.js');
const E = globalThis.BLEngine, D = globalThis.BLData;
const accept = () => 'accept', refuse = () => 'refuse';
const BOTS = {
  'does nothing, always pays':        { union: accept, supplier: 'shut' },
  'does nothing, always refuses':     { union: refuse, supplier: 'shut' },
  'develops, always pays':            { union: accept, supplier: 'buy', develop: true },
  'develops, always refuses':         { union: refuse, supplier: 'buy', develop: true },
  'develops, refuses, culls dogs':    { union: refuse, supplier: 'buy', develop: true, cull: true },
  'develops, pays, culls dogs':       { union: accept, supplier: 'buy', develop: true, cull: true }
};
function play(seed, bot, cfg) {
  const s = E.newGame(seed, cfg); const trace = [];
  while (!s.over) {
    if (bot.cull) s.models.slice().forEach(m => { if (!E.canRetire(s, m)) E.retire(s, m.id); });
    if (bot.develop) {
      s.ready.slice().forEach(car => {
        const f = D.FACTORIES.find(f => E.modelsAt(s, f.id).length < 3);
        if (f) return E.launch(s, car.id, f.id);
        if (E.restricted(s)) return;
        const value = m => E.annualDemand(s, m) * (m.pays ? 500 : -100);
        const worst = s.models.slice().sort((a, b) => value(a) - value(b))[0];
        if (car.pays) E.launch(s, car.id, worst.factory, worst.id);
      });
      D.RESEARCH.forEach(r => { while (E.vacancies(s, r.id) && E.availableProjects(s).length) {
        const best = E.availableProjects(s).sort((a, b) => b.odds * D.CONFIG.newSales[b.cat] - a.odds * D.CONFIG.newSales[a.cat])[0];
        E.startProject(s, best.id, r.id, { us: true, eu: true }); } });
    }
    E.pending(s).forEach(p => p.type === 'union' ? E.setUnion(s, p.id, bot.union(s, p.id))
      : E.setSupplier(s, bot.supplier === 'buy' && s.cash >= 1e6 ? 'buy' : 'shut'));
    E.endTurn(s); trace.push(Math.round(s.cash / 1e6));
  }
  return { s, trace };
}
if (require.main === module) {
  for (const rules in D.RULESETS) {
    console.log(`\n== ${D.RULESETS[rules].name} ==`);
    for (const name in BOTS) {
      const runs = Array.from({ length: 300 }, (_, i) => play(i + 1, BOTS[name], D.RULESETS[rules].set));
      const mean = f => runs.reduce((a, r) => a + f(r), 0) / runs.length;
      console.log(name.padEnd(32), 'win', (100 * mean(r => r.s.over.won)).toFixed(0).padStart(3) + '%',
        ' bailouts', mean(r => r.s.bailouts).toFixed(1),
        ' cash £m by year', Array.from({ length: 10 }, (_, y) => Math.round(mean(r => r.trace[y * 2 + 1]))).join(' '));
    }
  }
}
module.exports = { play, BOTS };

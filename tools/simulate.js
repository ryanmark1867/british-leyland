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
// Judges each site on its own: pays where the cars are worth more than the rise, refuses elsewhere.
BOTS['develops, judges each demand'] = { supplier: 'buy', develop: true, cull: true, union: (s, id) => {
  const f = E.FACTORY[id] ? id : E.SUPPLIER[id].feeds;
  const worth = E.modelsAt(s, f).reduce((a, m) => a + E.salesFor(s, m, 1).all * (m.pays ? s.cfg.profitPerCar : -s.cfg.lossPerCar), 0);
  return worth * 0.5 > E.siteCost(s, id) * E.netDemand(s.unions[id]) * 3 ? 'accept' : 'refuse'; } };
BOTS['as above, and manages managers'] = Object.assign({ manage: true }, BOTS['develops, judges each demand']);
function play(seed, bot, cfg) {
  const s = E.newGame(seed, cfg); const trace = [];
  while (!s.over) {
    if (bot.cull) s.models.slice().forEach(m => { if (!E.canRetire(s, m)) E.retire(s, m.id); });
    if (bot.develop) {
      s.ready.slice().forEach(car => {
        const f = D.FACTORIES.find(f => E.modelsAt(s, f.id).length < 3);
        if (f) return E.launch(s, car.id, f.id);
        if (E.restricted(s)) return;
        const value = m => E.annualDemand(s, m) * (m.pays ? s.cfg.profitPerCar : -s.cfg.lossPerCar);
        const worst = s.models.slice().sort((a, b) => value(a) - value(b))[0];
        if (car.pays) E.launch(s, car.id, worst.factory, worst.id);
      });
      D.RESEARCH.forEach(r => { while (E.vacancies(s, r.id) && E.availableProjects(s).length) {
        const best = E.availableProjects(s).sort((a, b) => b.odds * E.forecast(s, b.id).mid - a.odds * E.forecast(s, a.id).mid)[0];
        E.startProject(s, best.id, r.id, { us: true, eu: true }); } });
    }
    if (bot.manage && s.managers) {
      const score = m => { const x = E.seen(m); return x.unions + x.line; };
      const best = s.applicants.map((a, i) => [score(a), i]).sort((a, b) => b[0] - a[0])[0];
      const worst = D.FACTORIES.map(f => [score(s.managers[f.id]), f.id]).sort((a, b) => a[0] - b[0])[0];
      if (best[0] >= worst[0] + 2) E.changeManager(s, worst[1], best[1]);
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

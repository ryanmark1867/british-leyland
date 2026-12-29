// Plays many games with simple strategies to check balance: node tools/simulate.js
['data', 'engine', 'papers', 'desk'].forEach(f => require(`../js/${f}.js`));
const E = globalThis.BLEngine, D = globalThis.BLData, K = globalThis.BLDesk;
const free = (p) => p.opts.filter(o => !o.off), has = (p, k) => free(p).some(o => o.k === k);
const first = (p) => free(p)[0].k, lastOf = (p) => free(p)[free(p).length - 1].k;

// A thoughtful chairman: weighs each paper on what the screen shows.
function sensible(s, p) {
  const rich = s.cash > 12e6;
  switch (p.type) {
    case 'payline': return 'fair';
    case 'flash': { const f = E.FACTORY[p.site] ? p.site : E.SUPPLIER[p.site].feeds;
      const lose = E.modelsAt(s, f).reduce((a, m) => a + K.worth(s, m) / 2, 0) * E.strikeChance(s, p.site, true), pay = E.siteCost(s, p.site) * E.netDemand(s.unions[p.site]) * Math.min(6, 20 - s.turn);
      return lose < pay ? 'refuse' : has(p, 'perk') ? 'perk' : 'accept'; }
    case 'supplier': return rich && has(p, 'buy') ? 'buy' : 'shut';
    case 'commission': return E.PROJECT[p.car].odds >= 0.6 ? 'yes' : 'no';
    case 'dud': return has(p, 'fix') && rich ? 'fix' : 'scrap';
    case 'meddle': return ['boot', 'engine'].includes(p.what) ? 'yes' : 'no';
    case 'facelift': return s.models.find(m => m.id === p.car).pays && s.turn < 18 ? 'yes' : 'no';
    case 'interview': { const sc = m => { const k = E.seen(m); return k.unions + k.line; }, now = sc(s.managers[p.site]), b = p.who.map(sc), i = b[1] > b[0] ? 1 : 0; return b[i] >= now + 2 ? String(i) : 'keep'; }
    case 'meeting': return rich || !p.opts[0].cost ? 'yes' : 'no';
    case 'show': return rich ? 'big' : 'small';
    case 'star': return rich ? 'yes' : 'no';
    case 'bumpers': case 'smog': return rich ? 'proper' : p.type === 'bumpers' ? 'rubber' : 'choke';
    case 'market': return rich ? 'big' : 'some';
    case 'gamble': return rich ? 'a' : 'b';
    default: return first(p);
  }
}
// The chairman's own move each turn: kill the worst dog, else start the best car, else change the worst manager.
function busy(s) {
  const dog = s.models.filter(m => !m.pays && !E.canRetire(s, m)).sort((a, b) => K.worth(s, a) - K.worth(s, b))[0];
  if (dog && s.turn < 6) return E.retire(s, dog.id);
  const lab = D.RESEARCH.find(r => E.vacancies(s, r.id)), best = E.availableProjects(s).sort((a, b) => b.odds * E.forecast(s, b.id).mid - a.odds * E.forecast(s, a.id).mid)[0];
  if (lab && best && s.cash > 5e6) return E.startProject(s, best.id, lab.id, { us: !s.desk.leftUS, eu: true });
  if (dog) return E.retire(s, dog.id);
}
const BOTS = {
  'thoughtful, uses own move':   { choose: sensible, move: busy },
  'thoughtful, papers only':     { choose: sensible },
  'says yes to everything':      { choose: (s, p) => first(p) },
  'last option every time':      { choose: (s, p) => lastOf(p) },
  'answers at random':           { choose: (s, p) => { const o = free(p); s.botSeed = ((s.botSeed || s.rng) * 48271) % 2147483647; return o[Math.abs(s.botSeed) % o.length].k; } },
  'thoughtful, always pays':     { move: busy, choose: (s, p) => p.type === 'payline' ? 'generous' : p.type === 'flash' ? 'accept' : sensible(s, p) },
  'thoughtful, always refuses':  { move: busy, choose: (s, p) => p.type === 'payline' ? 'tight' : p.type === 'flash' ? 'refuse' : sensible(s, p) },
  'thoughtful, no publicity':    { move: busy, choose: (s, p) => p.type === 'show' ? 'small' : ['gamble', 'star'].includes(p.type) ? lastOf(p) : sensible(s, p) },
  'thoughtful, defies Ministers':{ move: busy, choose: (s, p) => p.type === 'meeting' ? 'no' : sensible(s, p) }
};
function play(seed, bot, cfg = D.RULESETS.hard.set) {
  const s = E.newGame(seed, cfg); const trace = [];
  while (!s.over) {
    if (bot.move && !s.desk.meeting) bot.move(s);
    s.desk.papers.forEach((p, i) => K.choose(s, i, bot.choose(s, p)));
    E.endTurn(s); trace.push(Math.round(s.cash / 1e6));
  }
  return { s, trace };
}
if (require.main === module) {
  for (const rules in D.RULESETS) {
    console.log(`\n== ${D.RULESETS[rules].name} ==`);
    for (const name in BOTS) {
      const runs = Array.from({ length: 300 }, (_, i) => play(i + 1, BOTS[name], D.RULESETS[rules].set));
      const mean = f => runs.reduce((a, r) => a + f(r), 0) / runs.length, pc = f => (100 * mean(f)).toFixed(0).padStart(3);
      console.log(name.padEnd(29), 'win', pc(r => r.s.over.won) + '%', '| cash £m 1972/75/78/end', [5, 11, 17, 19].map(t => Math.round(mean(r => r.trace[t]))).join(' '),
        '| bailouts', mean(r => r.s.bailouts).toFixed(1), '| passes: cash, cars, modern, new, bailouts', runs[0].s.over.tests.map((_, i) => pc(r => r.s.over.tests[i].ok)).join(' '), '| strikes', mean(r => r.s.history.reduce((a, h) => a + h.strikes, 0)).toFixed(0));
    }
  }
}
module.exports = { play, BOTS };

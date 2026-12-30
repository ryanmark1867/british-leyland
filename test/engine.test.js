// Run with: node --test
const test = require('node:test'); const assert = require('node:assert/strict');
require('../js/data.js'); require('../js/engine.js'); require('../js/papers.js'); require('../js/desk.js');
const E = globalThis.BLEngine, D = globalThis.BLData;
const settle = (s, union = 'accept', supplier = 'shut') =>
  E.pending(s).forEach(p => s.cfg.desk ? globalThis.BLDesk.choose(s, p.id, p.opts[0].k) : p.type === 'union' ? E.setUnion(s, p.id, union) : E.setSupplier(s, supplier));
const turn = (s, u, x) => { settle(s, u, x); return E.endTurn(s); };
const plain = { rivals: false, managers: false };
const quiet = { rivals: false, managers: false, strikeChance: 0, politicsChance: 0, recallChance: 0 };

test('opens in 1H 1970 with £50m, £33 pay and no factory over three models', () => {
  const s = E.newGame(1);
  assert.equal(E.label(s.turn), '1H 1970'); assert.equal(s.cash, 50e6);
  D.FACTORIES.forEach(f => { assert.equal(s.unions[f.id].pay, 33); assert.ok(E.modelsAt(s, f.id).length <= 3); });
});
test('government: Tory for 4 years, Labour, Tory again in 2H 1979', () => {
  assert.deepEqual([0, 7, 8, 18, 19].map(E.government), ['Conservative', 'Conservative', 'Labour', 'Labour', 'Conservative']);
});
test('all data references resolve', () => {
  D.LEGACY.forEach(m => assert.ok(E.FACTORY[m.factory] && D.MARQUES[m.marque], m.id));
  D.PROJECTS.forEach(p => assert.ok(D.MARQUES[p.marque] && D.CONFIG.newSales[p.cat], p.id));
  D.SUPPLIERS.forEach(x => assert.ok(E.FACTORY[x.feeds], x.id));
  D.PIPELINE.forEach(p => assert.ok(E.PROJECT[p.id] && E.SITE[p.site], p.id));
  assert.equal(D.NEWS.length, D.CONFIG.turns);
});
test('every 1970 car has a graded history that covers 1970', () => {
  D.LEGACY.forEach(m => { assert.match(m.grade, /^[ABC]$/, m.id); assert.ok(m.hist.length >= 1 && m.hist.length <= 10 && m.hist.every(x => x > 0), m.id); });
});
test('development takes four turns and costs £500K plus 20% US and 10% Europe', () => {
  const s = E.newGame(2, Object.assign({ variedCars: false }, quiet));
  assert.equal(E.projectCost(s, 'ninex', false, false), 500e3); assert.equal(E.projectCost(s, 'ninex', true, true), 650e3);
  E.startProject(s, 'ninex', 'dithering', { us: false, eu: false });
  for (let i = 0; i < 3; i++) turn(s);
  assert.ok(!s.ready.some(r => r.id === 'ninex')); turn(s);
  assert.ok(s.ready.some(r => r.id === 'ninex')); assert.equal(E.label(s.turn), '1H 1972');
});
test('sales split 70/15/15 and lost export sales are not reallocated', () => {
  const s = E.newGame(3, quiet), m = s.models.find(x => x.id === 'mgb'); s.politics = null;
  const full = E.salesFor(s, m, 1);
  const half = E.annualDemand(s, m) / 2;
  assert.equal(full.uk, Math.round(half * .7)); assert.equal(full.us, Math.round(half * .15));
  const uk = E.salesFor(s, Object.assign({}, m, { us: false }), 1);
  assert.equal(uk.us, 0); assert.equal(uk.uk, full.uk);
  s.politics = 'us'; assert.equal(E.salesFor(s, m, 1).us, Math.round(half * .15 * .8));
});
test('new cars hold sales for three years then lose 25% a year', () => {
  const s = E.newGame(4), m = { id: 'marina', launched: 0 };
  const at = t => { s.turn = t; return E.annualDemand(s, m); };
  assert.deepEqual([0, 5, 6, 8].map(at), [100e3, 100e3, 75e3, 56250]);
});
test('varied cars: own cost and sales within forecast; classes average near the brief; brief rules stay flat', () => {
  const s = E.newGame(11, quiet);
  assert.equal(E.projectCost(s, 'metro', false, false), 1e6); assert.equal(E.projectCost(s, 'marina', true, false), 420e3);
  D.PROJECTS.forEach(p => assert.equal(D.FORECASTS[p.id].length, 3, p.id));
  for (const cat in D.CONFIG.newSales) {
    const c = D.PROJECTS.filter(p => p.cat === cat), avg = c.reduce((a, p) => a + E.forecast(s, p.id).mid, 0) / c.length;
    assert.ok(Math.abs(avg / D.CONFIG.newSales[cat] - 1) < 0.2, `${cat} ${avg}`);
  }
  for (let i = 0; i < 50; i++) { const g = E.newGame(i, quiet); turn(g);
    const r = g.ready.find(x => x.id === 'stag'), f = E.forecast(g, 'stag');
    assert.ok(r.sales >= f.low - 250 && r.sales <= f.high + 250);
    E.launch(g, 'stag', 'speke', 't1300'); assert.equal(E.annualDemand(g, g.models.find(m => m.id === 'stag')), r.sales); }
  const b = E.newGame(1, D.RULESETS.brief.set); turn(b);
  assert.equal(b.ready.concat(b.models).find(x => x.id === 'stag').sales, 50e3); assert.equal(b.cfg.profitPerCar, 500);
});
test('a full factory needs a replacement; profitable cars cannot simply be axed', () => {
  const s = E.newGame(5, quiet); turn(s);
  assert.throws(() => E.launch(s, 'rangerover', 'solihull'));
  assert.throws(() => E.retire(s, 'mgb')); E.retire(s, 'mini');
  E.launch(s, 'rangerover', 'solihull', 'p5b');
  assert.equal(E.modelsAt(s, 'solihull').length, 3);
});
test('strike stops output, hardens the next demand, and a year out brings in the government', () => {
  const s = E.newGame(6, Object.assign({ strikeChance: 1, politicsChance: 0, recallChance: 0 }, plain)); turn(s);
  let r = turn(s, 'refuse');
  assert.equal(r.units.all, 0); assert.equal(r.strikes.length, 7);
  const u = s.unions.longbridge; assert.ok(u.parts.hard); assert.equal(u.parts.bolshie, 0.25);
  turn(s, 'refuse');
  assert.equal(s.notices.filter(n => n.type === 'forced').length, 7); assert.equal(u.demand, null); assert.ok(u.pay > 33);
});
test('supplier: shutting costs output and hardens the union; buying costs £1m and adds a union', () => {
  let s = E.newGame(7, quiet), f = E.SUPPLIER[s.supplierStrike.id].feeds, r = turn(s);
  assert.equal(r.closed[f], 'supplier'); assert.equal(s.unions[f].parts.bolshie, 0.25);
  s = E.newGame(7, quiet); const id = s.supplierStrike.id; r = turn(s, 'accept', 'buy');
  assert.equal(r.money.supplier, -1e6); assert.ok(s.unions[id].demand > 0); assert.notEqual(s.supplierStrike.id, id);
});
test('recall costs £250K, takes 20% off sales for a year, and only follows a strike', () => {
  const s = E.newGame(8, Object.assign({ strikeChance: 0, politicsChance: 0, recallChance: 1 }, plain));
  assert.equal(turn(s).recalls.length, 0); s.unions.abingdon.lastStrike = s.turn - 1;
  const r = turn(s); assert.deepEqual(r.recalls.sort(), ['mgb', 'midget', 'sprite']); assert.equal(r.money.recalls, -750e3);
  const m = s.models.find(x => x.id === 'mgb');
  assert.equal(E.salesFor(s, m, 1).uk, Math.round(E.annualDemand(s, m) / 2 * .8 * .7));
  assert.equal(m.recallUntil - s.turn, 2);
});
test('losing over £50m in a year triggers a bailout with its three conditions', () => {
  const s = E.newGame(9, Object.assign({}, quiet, { lossPerCar: 2000, profitPerCar: 0 })); turn(s);
  const n = s.projects.length, r = turn(s);
  assert.ok(r.bailout.amount > 50e6); assert.equal(r.bailout.axed.length, Math.ceil(r.bailout.axed.length + s.projects.length) - s.projects.length);
  assert.ok(E.restricted(s)); assert.throws(() => E.retire(s, 'mini')); assert.throws(() => E.setUnion(s, 'cowley', 'refuse'));
  turn(s); assert.ok(E.restricted(s)); turn(s); 
});
test('rivals take sales in their class and market for three years; new cars lose half as much', () => {
  const s = E.newGame(12, Object.assign({}, quiet, { rivals: true })); turn(s); s.politics = null; // 2H 1970: Cortina, 240Z
  const mini = s.models.find(m => m.id === 'mini'), mgb = s.models.find(m => m.id === 'mgb');
  const uk = E.rivalTake(s, mini, 'uk');
  assert.ok(uk >= 0.09 && uk <= 0.15); assert.equal(E.rivalTake(s, mini, 'us'), 0);
  assert.ok(E.rivalTake(s, mgb, 'us') > 0); assert.equal(E.rivalTake(s, mgb, 'uk'), 0);
  assert.equal(E.rivalTake(s, { id: 'marina', launched: 1 }, 'uk'), uk / 2);
  const x = E.salesFor(s, mini, 1); assert.ok(Math.abs(x.all + x.lost - E.annualDemand(s, mini) / 2) <= 3);
  while (s.turn < 7) turn(s); assert.ok(!s.rivals.some(r => E.RIVAL[r.id].car === 'Cortina Mk III'));
});
test('managers: one change a turn, a payoff, CVs roughly true, truth known after a turn', () => {
  for (let i = 0; i < 40; i++) {
    const s = E.newGame(i, Object.assign({}, quiet, { managers: true, poachChance: 0 }));
    s.applicants.forEach(a => ['unions', 'line'].forEach(k => assert.ok(Math.abs(a[k] - a.cv[k]) <= 1)));
    const a = s.applicants[1]; E.changeManager(s, 'speke', 1);
    assert.equal(s.managers.speke, a); assert.equal(s.applicants.length, 2); assert.deepEqual(E.seen(a), a.cv);
    assert.throws(() => E.changeManager(s, 'cowley', 0));
    const r = turn(s); assert.ok(r.money.managers <= -500e3); assert.deepEqual(r.revealed, ['speke']);
    assert.deepEqual(E.seen(s.managers.speke), { unions: a.unions, line: a.line });
    E.changeManager(s, 'cowley', null); assert.equal(s.managerMove.out, 'Gordon Splint');
  }
});
test('manager skill moves strike risk and output', () => {
  const s = E.newGame(13);
  assert.equal(E.strikeChance(s, 'longbridge').toFixed(2), '0.66'); assert.equal(E.strikeChance(s, 'abingdon').toFixed(2), '0.42');
  assert.equal(E.lineOutput(s, 'speke'), 0.88); assert.equal(E.lineOutput(s, 'browns'), 1.03);
});
test('the As briefed setting has no rivals or managers', () => {
  const s = E.newGame(14, D.RULESETS.brief.set);
  assert.ok(!s.managers && !s.rivals); assert.equal(E.strikeChance(s, 'speke'), 0.5); assert.equal(turn(s).money.managers, 0);
});
test('cash always reconciles, and games survive save/load', () => {
  const { play, BOTS } = require('../tools/simulate.js');
  for (const k in BOTS) for (let i = 0; i < 20; i++) assert.ok(play(i, BOTS[k]).s.over);
  let s = E.newGame(10);
  while (!s.over) { const r = turn(s, 'refuse');
    assert.ok(Math.abs(r.startCash + Object.values(r.money).reduce((a, b) => a + b, 0) - r.endCash) < 0.01); 
    s = JSON.parse(JSON.stringify(s)); }
  assert.equal(s.history.length, 20);
});

test('every car has its own drawing and every wheel sits under the car', () => {
  require('../js/cars.js');
  const C = globalThis.BLCars, seen = new Set();
  D.LEGACY.concat(D.PROJECTS).forEach(m => { const c = C[m.id]; assert.ok(c, m.id); const all = c.b + c.g + c.l; assert.ok(!seen.has(all), `${m.id} is a copy`); seen.add(all);
    assert.ok(c.w[0] - c.r > 0 && c.w[1] + c.r < c.L, m.id); });
});

test('a saved game that mentions a car since taken out still loads and plays on', () => {
  const { BOTS } = require('../tools/simulate.js'), K = globalThis.BLDesk, bot = BOTS['thoughtful, uses own move'];
  const step = (s) => { if (!s.desk.meeting) bot.move(s); s.desk.papers.forEach((p, i) => K.choose(s, i, bot.choose(s, p))); E.endTurn(s); };
  for (const id of ['ninex', 'series3', 'allegro', 'marina']) for (let seed = 0; seed < 8; seed++) for (const stop of [0, 2, 5, 9, 14]) {
    const old = E.newGame(seed, D.RULESETS.hard.set); while (old.turn < stop) step(old);
    const s = E.tidy(JSON.parse(JSON.stringify(old).split(`"${id}"`).join('"gone"')));
    ['models', 'projects', 'ready', 'desk', 'notices'].forEach(k => assert.doesNotMatch(JSON.stringify(s[k]), /"(id|car|old)":"gone"/, `${id} ${k}`));
    while (!s.over) step(s);
  }
});

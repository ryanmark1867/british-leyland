// The in-tray: five decisions at most, three areas at least, and every paper does what it says.
const test = require('node:test'), assert = require('node:assert/strict');
['data', 'engine', 'papers', 'desk', 'faces', 'staff'].forEach(f => require(`../js/${f}.js`));
const E = globalThis.BLEngine, D = globalThis.BLData, K = globalThis.BLDesk, P = globalThis.BLPapers, F = globalThis.BLFaces;
const hard = D.RULESETS.hard.set, BLANK = /undefined|NaN|\[object|\{[a-z]\}/;
const answer = (s, n) => s.desk.papers.forEach((p, i) => { const o = p.opts.filter(x => !x.off); K.choose(s, i, o[(n + i * 7 + s.turn) % o.length].k); });
const report = () => ({ desk: [], strikes: [] });

test('no turn has more than five decisions or covers fewer than three areas, and nothing is left blank', () => {
  for (const rules in D.RULESETS) for (let i = 0; i < 150; i++) {
    let s = E.newGame(i, D.RULESETS[rules].set);
    while (!s.over) {
      const p = s.desk.papers, areas = new Set(p.map(x => x.area)), own = s.desk.meeting ? 0 : 1;
      assert.ok(p.length + own <= 5, `${p.length} papers`); assert.ok(areas.size >= 3, [...areas].join()); assert.ok(areas.has('labour') && areas.has('product'));
      p.forEach(x => assert.ok(x.opts.some(o => !o.off) && x.opts.length <= 3));
      assert.doesNotMatch(JSON.stringify(p), BLANK); answer(s, i);
      const r = E.endTurn(s); assert.doesNotMatch(JSON.stringify(r), BLANK);
      assert.ok(Math.abs(r.startCash + Object.values(r.money).reduce((a, b) => a + b, 0) - r.endCash) < 0.01);
      assert.ok(D.FACTORIES.every(f => E.modelsAt(s, f.id).length <= 3));
      s = JSON.parse(JSON.stringify(s));
    }
  }
});
test('an unanswered paper stops the turn', () => { const s = E.newGame(1, hard); assert.throws(() => E.endTurn(s)); answer(s, 0); E.endTurn(s); });
test('the chairman gets one move of their own a turn, and none on a Ministry day', () => {
  const s = E.newGame(2, hard); E.retire(s, 'mini'); assert.ok(s.fx.some(f => f.tag === 'letters')); assert.throws(() => E.retire(s, 'minor')); assert.throws(() => E.startProject(s, 'ninex', 'dithering', {})); assert.throws(() => E.changeManager(s, 'speke', 0));
  answer(s, 1); E.endTurn(s); answer(s, 1); E.endTurn(s);
  assert.ok(s.desk.meeting); assert.equal(s.desk.papers.filter(p => p.type === 'meeting').length, 3); assert.throws(() => E.retire(s, 'minor'));
});
test('Ministers: answers stick, yes pleases, and patience decides the money', () => {
  const at = (k) => { const s = E.newGame(3, hard); while (!s.desk.meeting) { answer(s, 2); E.endTurn(s); }
    s.desk.papers.forEach((p, i) => { if (p.type === 'meeting') { K.choose(s, i, k); assert.throws(() => K.choose(s, i, 'yes')); } else K.choose(s, i, p.opts[0].k); });
    return { m: s.desk.meeting, r: E.endTurn(s) }; };
  const yes = at('yes'), no = at('no');
  assert.ok(yes.m.patience > no.m.patience); assert.equal(yes.r.grant, D.CONFIG.grant * 1.5); assert.equal(no.r.grant, 0);
});
test('signing a star lifts US sales of paying cars only; a sacking ends it; leaving America ends everything', () => {
  const s = E.newGame(4, hard), mgb = s.models.find(m => m.id === 'mgb'), mini = s.models.find(m => m.id === 'mini'); s.politics = null; s.fx = [];
  const was = E.salesFor(s, mgb, 1).us, dog = E.salesFor(s, mini, 1).us, star = P.STARS[0];
  const put = (p, k) => { const one = Object.assign({ opts: [{ k: 'yes' }, { k: 'sack' }, { k: 'leave' }] }, p, { choice: k }); s.desk.papers = [one]; s.desk.meeting = null;
    const m = { politics: 0, abroad: 0, marketing: 0, labour: 0, managers: 0, development: 0 }; K.act(s, report(), m, {}); return m; };
  const paid = put({ type: 'star', star: star.id, car: 'mgb' }, 'yes');
  assert.equal(paid.abroad, -star.cost); assert.ok(Math.abs(E.salesFor(s, mgb, 1).us / was - star.us) < 0.01); assert.equal(E.salesFor(s, mini, 1).us, dog);
  put({ type: 'scandal', star: star.id, car: 'mgb', title: 'x' }, 'sack'); assert.equal(E.salesFor(s, mgb, 1).us, was); assert.equal(s.desk.star, null);
  put({ type: 'bumpers' }, 'leave'); assert.equal(E.salesFor(s, mgb, 1).us, 0); assert.ok(s.models.every(m => !m.us));
});
test('managers settle within your pay line and refuse above it', () => {
  const s = E.newGame(5, hard); answer(s, 0); E.endTurn(s); const line = K.theLine(s); answer(s, 0); const r = E.endTurn(s);
  const mine = s.report && r.managed; assert.ok(mine.length >= 5);
  r.settled.filter(x => mine.includes(x.site)).forEach(x => assert.ok(x.rise <= line + 1e-9));
});
test('an approved car goes into production by itself when it pays', () => {
  let seen = 0; for (let i = 0; i < 30; i++) { const s = E.newGame(i, hard); for (let t = 0; t < 3; t++) { answer(s, i); E.endTurn(s); }
    if (s.models.some(m => m.id === 'rangerover')) seen++; } assert.ok(seen > 20, `${seen}`);
});
test('everyone with a portrait has one, and every trait has an incident', () => {
  P.STARS.concat(P.MINISTERS).forEach(x => assert.ok(F.F[x.id], x.id)); P.GAMBLES.filter(g => g.face).forEach(g => assert.ok(F.F[g.face]));
  D.MANAGER_NAMES.concat(Object.values(D.FIRST_MANAGERS).map(m => m[0]), 'Toby Pelham').forEach(n => assert.doesNotMatch(F.staff(n), /undefined|NaN|^$/, n));
  const all = Object.keys(F.STAFF).map(n => JSON.stringify(F.STAFF[n].slice(1))); assert.equal(new Set(all).size, all.length);
  for (const k in P.TRAITS) assert.ok(P.TRAITS[k].title && P.TRAITS[k].a.length === 2 && P.TRAITS[k].b.length === 2);
  P.STARS.forEach(x => assert.ok(x.car.length)); assert.ok(P.DEMANDS.filter(d => !d.party).length >= 5);
});

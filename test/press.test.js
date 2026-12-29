const test = require('node:test'), assert = require('node:assert/strict');
require('../js/data.js'); require('../js/engine.js'); require('../js/press.js');
const D = globalThis.BLData, E = globalThis.BLEngine, P = globalThis.BLPress;
const t = { place: (id) => (E.FACTORY[id] || E.SUPPLIER[id] || E.SITE[id]).name, car: (id) => E.spec(id).name, money: (n) => '£' + Math.round(n / 1e6) + 'm', art: () => '' };

test('every turn has a paper, and no paper runs twice in a row', () => {
  assert.equal(P.PAGES.length, D.NEWS.length);
  P.PAGES.forEach((g, i) => { assert.equal(g.side.length, 2); if (i) assert.notEqual(g.p, P.PAGES[i - 1].p); });
});
test('front pages have no blanks left in them, whatever happens', () => {
  const seen = new Set();
  const base = { sales: [], strikes: [], recalls: [], finished: [], headline: 'x', label: 'y' };
  const events = [{}, { strikes: ['speke'] }, { strikes: ['speke', 'cowley', 'canley'] }, { bailout: { amount: 6e7 } }, { threeDay: true }, { shut: { factory: 'cowley' } }, { recalls: ['mini'] }, { scandal: { kind: 'star', name: 'Ari Kostas', deck: 'Oh dear.' } }, { scandal: { kind: 'fountain', name: 'Allegro', deck: 'Wet.' } }, { finished: ['marina'] }];
  for (let turn = 0; turn < 20; turn++) for (const e of events) {
    const r = { ...base, ...e, turn }, html = P.front(r, t, '', ''); seen.add(P.splash(r, t).key);
    assert.doesNotMatch(html, /\{[nxmd]\}|undefined|NaN|\[object/);
  }
  assert.equal(seen.size, 10);
});
test('the worst news takes the splash', () => {
  const r = { turn: 0, headline: 'x', label: 'y', sales: [], strikes: ['speke'], recalls: ['mini'], finished: ['marina'], bailout: { amount: 6e7 } };
  assert.equal(P.splash(r, t).key, 'bailout'); r.bailout = null; assert.equal(P.splash(r, t).key, 'strike');
});

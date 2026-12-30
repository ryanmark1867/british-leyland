/* British Leyland — rules engine. No DOM. State is plain JSON, so saves are JSON.stringify(state). */
(function (root) {
  'use strict';
  const D = root.BLData;
  const by = (list) => Object.fromEntries(list.map(x => [x.id, x]));
  const FACTORY = by(D.FACTORIES), SUPPLIER = by(D.SUPPLIERS), SITE = by(D.RESEARCH);
  const PROJECT = by(D.PROJECTS), LEGACY = by(D.LEGACY), RIVAL = by(D.RIVALS);

  // --- helpers -----------------------------------------------------------
  function rand(s) { // mulberry32, seed kept in state so saved games replay identically
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, a) => a[Math.floor(rand(s) * a.length)];
  const year = (t) => 1970 + Math.floor(t / 2);
  const half = (t) => (t % 2) + 1;
  const label = (t) => `${half(t)}H ${year(t)}`;
  // Brief: Conservatives for four years, Labour until the last turn, then Conservatives again.
  const government = (t) => (t < 8 || t >= 19) ? 'Conservative' : 'Labour';
  const inflation = (t) => D.INFLATION[Math.min(1979, year(t))] / 200; // half-yearly fraction
  const spec = (id) => LEGACY[id] || PROJECT[id];
  const modelsAt = (s, fid) => s.models.filter(m => m.factory === fid);
  const ownedSuppliers = (s) => D.SUPPLIERS.filter(x => s.suppliers[x.id].owned);
  const restricted = (s) => s.turn < s.bailoutUntil;
  function fail(msg) { throw new Error(msg); }

  // --- set-up ------------------------------------------------------------
  function newUnion() {
    return { pay: 0, benefits: { tea: false, butlins: false, beer: false }, demand: null, choice: null,
      struck: 0, lastStrike: -9, maxNext: false, carried: 0 };
  }
  function newGame(seed, overrides) {
    const cfg = Object.assign({}, D.CONFIG, overrides || {});
    const s = {
      v: 2, cfg, rng: (seed == null ? Math.floor(Math.random() * 2 ** 31) : seed) | 0,
      turn: 0, cash: cfg.startCash, yearStartCash: cfg.startCash,
      unions: {}, suppliers: {}, models: [], projects: [], ready: [], retired: [],
      supplierStrike: null, politics: null, bailoutUntil: 0, bailouts: 0, history: [], over: null
    };
    D.FACTORIES.forEach(f => { s.unions[f.id] = newUnion(); s.unions[f.id].pay = cfg.startPay; });
    D.SUPPLIERS.forEach(x => { s.suppliers[x.id] = { owned: false }; });
    D.LEGACY.forEach(m => s.models.push({ id: m.id, factory: m.factory, launched: null, pays: m.pays,
      us: true, eu: true, total: 0, last: 0, recallUntil: 0 }));
    D.PIPELINE.forEach(p => s.projects.push(Object.assign({}, p)));
    if (cfg.rivals) s.rivals = [];
    if (cfg.managers) {
      s.managers = {}; s.applicants = []; s.managerMove = null; s.managerBill = 0;
      D.FACTORIES.forEach(f => { const [name, unions, line] = D.FIRST_MANAGERS[f.id];
        s.managers[f.id] = { name, unions, line, cv: { unions, line }, known: true }; });
    }
    if (cfg.desk) root.BLDesk.start(s);
    openTurn(s);
    return s;
  }

  // --- start of turn -----------------------------------------------------
  function openTurn(s) {
    s.notices = [];
    if (half(s.turn) === 1) {
      s.yearStartCash = s.cash;
      s.politics = rand(s) < s.cfg.politicsChance ? pick(s, ['us', 'eu']) : null;
      if (s.politics) s.notices.push({ type: 'politics', market: s.politics });
    }
    if (s.rivals) {
      s.rivals = s.rivals.filter(r => s.turn < r.until);
      D.RIVALS.filter(r => r.turn === s.turn).forEach(r => {
        s.rivals.push({ id: r.id, take: r.take * (0.75 + rand(s) / 2), until: s.turn + 2 * s.cfg.rivalYears });
        s.notices.push({ type: 'rival', id: r.id });
      });
    }
    if (s.managers) {
      s.managerMove = null;
      if (half(s.turn) === 1 && s.turn > 0 && rand(s) < s.cfg.poachChance) {
        const good = D.FACTORIES.map(f => f.id).filter(id => s.managers[id].unions + s.managers[id].line >= 7);
        if (good.length) {
          const id = pick(s, good), gone = s.managers[id].name;
          s.managers[id] = deputy(s);
          s.notices.push({ type: 'poached', site: id, name: gone, by: pick(s, ['Ford', 'Vauxhall', 'Datsun', 'Volkswagen']) });
        }
      }
      s.applicants = [];
      for (let i = 0; i < 3; i++) s.applicants.push(newManager(s, [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5]));
    }
    // The first pay round comes in 2H 1970: the brief fixes pay at £33 for 1H 1970.
    if (s.turn > 0) {
      const sites = D.FACTORIES.map(f => f.id).concat(ownedSuppliers(s).map(x => x.id));
      sites.forEach(id => openPayRound(s, id));
    }
    const unowned = D.SUPPLIERS.filter(x => !s.suppliers[x.id].owned);
    s.supplierStrike = unowned.length ? { id: pick(s, unowned).id, choice: null } : null;
    if (s.cfg.desk) root.BLDesk.open(s); // puts at most five decisions in the in-tray
  }

  // --- managers ------------------------------------------------------------
  function newManager(s, odds) {
    const used = new Set([...Object.values(s.managers), ...s.applicants].map(m => m.name));
    const unions = pick(s, odds), line = pick(s, odds);
    const puff = (n) => Math.max(1, Math.min(5, n + pick(s, [-1, 0, 0, 1]))); // a CV is only roughly true
    const m = { name: pick(s, D.MANAGER_NAMES.filter(n => !used.has(n))), unions, line, cv: { unions: puff(unions), line: puff(line) }, known: false };
    if (s.cfg.desk) m.trait = root.BLDesk.newTrait(s);
    return m;
  }
  const deputy = (s) => newManager(s, [1, 2, 2, 3]);
  function changeManager(s, factory, applicant) { // applicant = index, or null to promote the deputy
    if (!s.managers || !FACTORY[factory]) fail('No such post.');
    if (s.managerMove) fail('The board allows one change of manager a turn.');
    const next = applicant == null ? deputy(s) : s.applicants[applicant] || fail('No such applicant.');
    initiative(s, `a new manager at ${FACTORY[factory].name}`);
    appoint(s, factory, next);
  }
  function appoint(s, factory, next) {
    const old = s.managers[factory].name;
    s.applicants = s.applicants.filter(a => a !== next);
    s.managers[factory] = next; s.managerBill += s.cfg.managerPayoff;
    s.managerMove = { factory, out: old, in: next.name };
  }
  const seen = (m) => m.known ? { unions: m.unions, line: m.line } : m.cv; // what the player may know
  const clamp = (x) => Math.max(0, Math.min(1, x));
  // What a manager's character adds. The player sees it only once it has come to light.
  const quirk = (m, key, visible) => (m.trait && (!visible || m.traitKnown) && root.BLPapers.TRAITS[m.trait][key]) || 0;
  function strikeChance(s, id, visible) {
    const m = s.managers && s.managers[id];
    return m ? clamp(s.cfg.strikeChance - s.cfg.managerStrike * ((visible ? seen(m) : m).unions - 3) + quirk(m, 'strike', visible)) : s.cfg.strikeChance;
  }
  function recallChance(s, id) {
    const m = s.managers && s.managers[id];
    return m ? clamp(s.cfg.recallChance - s.cfg.managerRecall * (m.line - 3) + quirk(m, 'recall')) : s.cfg.recallChance;
  }
  const lineOutput = (s, id) => s.managers ? s.cfg.managerOutput[s.managers[id].line] + quirk(s.managers[id], 'out') : 1;

  // --- rivals ----------------------------------------------------------------
  function rivalTake(s, m, market) { // share of this car's sales in this market that rivals remove
    if (!s.rivals || !s.rivals.length) return 0;
    const cat = spec(m.id).cat;
    const all = s.rivals.reduce((a, r) => { const d = RIVAL[r.id]; return a + (d.cat === cat && d.market === market ? r.take : 0); }, 0);
    const modern = m.launched != null && s.turn - m.launched < 2 * s.cfg.ageLimit;
    return Math.min(s.cfg.rivalCap, all) * (modern ? s.cfg.rivalModernShield : 1);
  }

  function openPayRound(s, id) {
    const u = s.unions[id], c = s.cfg;
    const inf = inflation(s.turn);
    u.choice = null;
    if (u.struck >= 2) { // shut for a year: government settles for you
      const rise = u.demand + inf;
      applyRise(s, u, rise);
      s.notices.push({ type: 'forced', site: id, rise });
      u.struck = 0; u.demand = null; u.carried = 0; u.maxNext = false;
      return;
    }
    const hard = u.struck > 0 || u.maxNext;
    const bolshie = hard ? c.bolshieMax : c.bolshieMin + rand(s) * (c.bolshieMax - c.bolshieMin);
    const base = inf + u.carried;
    u.demand = c.bolshieMode === 'multiplier' ? base * (1 + bolshie) : base + bolshie;
    u.parts = { inflation: base, bolshie, hard };
    u.maxNext = false;
    if (s.cfg.desk) { u.demand = Math.max(inf, u.demand - root.BLDesk.goodwill(s, u)); u.sweet = 0; }
    if (restricted(s)) u.choice = 'accept'; // bailout terms: agree to everything
  }
  function applyRise(s, u, rise) { u.pay *= 1 + rise; }
  function netDemand(u) { // demand after perks
    if (u.demand == null) return 0;
    let cut = 0;
    for (const k in u.benefits) if (u.benefits[k]) cut += D.BENEFITS[k].cut;
    return Math.max(0, u.demand - cut);
  }

  // --- player decisions ----------------------------------------------------
  function initiative(s, what) { // with the in-tray, the chairman gets one move of their own a turn
    if (!s.cfg.desk) return;
    if (s.desk.meeting) fail('The Ministry has taken up your whole day.');
    if (s.desk.move) fail('You have already made your own move this turn.');
    s.desk.move = what;
  }
  const vacancies = (s, siteId) => s.cfg.sitesCapacity - s.projects.filter(p => p.site === siteId).length;
  function availableProjects(s) {
    const used = new Set([...s.models, ...s.projects, ...s.ready, ...s.retired].map(x => x.id));
    return D.PROJECTS.filter(p => p.from <= s.turn && !used.has(p.id));
  }
  function forecast(s, id) { // expected cars a year, with the range the real figure can fall in
    if (!s.cfg.variedCars) { const n = s.cfg.newSales[PROJECT[id].cat]; return { low: n, mid: n, high: n, spread: 0 }; }
    const [k, spread] = D.FORECASTS[id];
    return { low: k * 1000 * (1 - spread), mid: k * 1000, high: k * 1000 * (1 + spread), spread };
  }
  function tidy(s) { // a saved game may mention cars that have since been taken out of the game
    const known = (id) => !id || !!spec(id), rep = s.report || {};
    ['models', 'projects', 'ready', 'retired'].forEach(k => { s[k] = s[k].filter(x => known(x.id)); });
    s.projects.forEach(p => { if (p.plan && !known(p.plan.old)) p.plan.old = null; });
    if (s.desk) s.desk.papers = s.desk.papers.filter(p => known(p.car) && known(p.old));
    if (s.desk && s.desk.star && !known(s.desk.star.car)) s.desk.star = null;
    if (s.notices) s.notices = s.notices.filter(n => known(n.car) && known(n.old));
    if (rep.sales) rep.sales = rep.sales.filter(x => known(x.id));
    ['finished', 'recalls'].forEach(k => { if (rep[k]) rep[k] = rep[k].filter(known); });
    if (rep.bailout) rep.bailout.axed = rep.bailout.axed.filter(known);
    return s;
  }
  function projectCost(s, id, us, eu) {
    const base = s.cfg.variedCars ? D.FORECASTS[id][2] * 1000 : s.cfg.devCostPerTurn;
    return base * (1 + (us ? s.cfg.usAdaptation : 0) + (eu ? s.cfg.euAdaptation : 0));
  }
  function startProject(s, id, site, opts) {
    if (!SITE[site] || vacancies(s, site) < 1) fail('No room at that research site.');
    if (!availableProjects(s).some(p => p.id === id)) fail('That project is not available.');
    if (!opts.desk) initiative(s, `work on the ${PROJECT[id].name}`);
    s.projects.push({ id, site, turnsLeft: s.cfg.devTurns, us: !!opts.us, eu: !!opts.eu, isNew: true, plan: opts.plan });
  }
  function cancelProject(s, id) {
    if (!s.projects.some(p => p.id === id)) fail('No such project.');
    initiative(s, `cancelling the ${PROJECT[id].name}`);
    s.projects = s.projects.filter(p => p.id !== id);
  }
  function launch(s, id, factory, replaceId, auto) { // auto = following a plan already approved
    const car = s.ready.find(r => r.id === id) || fail('That car is not ready.');
    if (!FACTORY[factory]) fail('No such factory.');
    const line = modelsAt(s, factory);
    const old = replaceId && (line.find(m => m.id === replaceId) || fail('That model is not built there.'));
    if (old && restricted(s)) fail('Bailout terms: no model may be retired this year.');
    if (!old && line.length >= s.cfg.slotsPerFactory) fail('That factory is full: choose a model to replace.');
    if (!auto) initiative(s, `putting the ${PROJECT[id].name} into production`);
    if (old) drop(s, old);
    s.ready = s.ready.filter(r => r.id !== id);
    s.models.push({ id, factory, launched: s.turn, pays: car.pays, sales: car.sales, us: car.us, eu: car.eu, total: 0, last: 0, recallUntil: 0 });
  }
  function drop(s, m) {
    s.models = s.models.filter(x => x !== m);
    s.retired.push({ id: m.id, total: m.total, turn: s.turn });
  }
  function canRetire(s, m) {
    if (restricted(s)) return 'Bailout terms: no model may be retired this year.';
    if (m.pays) return 'Profitable cars can only be retired by replacing them.';
    return null;
  }
  function retire(s, id) {
    const m = s.models.find(x => x.id === id) || fail('No such model.');
    const why = canRetire(s, m); if (why) fail(why);
    initiative(s, `the end of the ${spec(id).name}`);
    drop(s, m); if (s.cfg.desk) root.BLDesk.mourn(s, id);
  }
  function setUnion(s, id, choice) {
    const u = s.unions[id];
    if (!u || u.demand == null) fail('No demand on the table.');
    if (restricted(s) && choice !== 'accept') fail('Bailout terms: you must agree to every demand this year.');
    u.choice = choice;
  }
  function toggleBenefit(s, id, key) { // new perks can be withdrawn only until the turn ends
    const u = s.unions[id];
    if (u.locked && u.locked[key]) fail('Once granted, a perk is for life.');
    u.benefits[key] = !u.benefits[key];
  }
  function setSupplier(s, choice) {
    if (!s.supplierStrike) fail('No supplier is on strike.');
    if (choice === 'buy' && s.cash < s.cfg.supplierPrice) fail('You cannot afford to buy the supplier.');
    s.supplierStrike.choice = choice;
  }
  function pending(s) {
    if (s.cfg.desk) return s.over ? [] : s.desk.papers.filter(p => !p.choice);
    const out = [];
    if (s.supplierStrike && !s.supplierStrike.choice) out.push({ type: 'supplier', id: s.supplierStrike.id });
    for (const id in s.unions) if (s.unions[id].demand != null && !s.unions[id].choice) out.push({ type: 'union', id });
    return out;
  }

  // --- sales -----------------------------------------------------------------
  function annualDemand(s, m) { // cars a year before market effects
    if (m.launched == null) {
      const h = LEGACY[m.id].hist, i = year(s.turn) - 1970;
      const v = i < h.length ? h[i] : h[h.length - 1] * Math.pow(1 - s.cfg.ageDecay, i - h.length + 1);
      return v * 1000;
    }
    const age = Math.floor((s.turn - m.launched) / 2); // completed years on sale
    const over = Math.max(0, age - s.cfg.ageLimit + 1);
    return (m.sales || s.cfg.newSales[PROJECT[m.id].cat]) * Math.pow(1 - s.cfg.ageDecay, over);
  }
  // Publicity, scandals and trade terms: temporary multipliers on the cars that make money.
  const effect = (s, m, k) => !s.fx || !m.pays ? 1 : s.fx.reduce((a, f) => a * (s.turn < f.until && (f.m === k || f.m === 'all') && (!f.cat || f.cat === spec(m.id).cat) && (!f.id || f.id === m.id) ? f.x : 1), 1);
  function salesFor(s, m, output) {
    const c = s.cfg, base = annualDemand(s, m) / 2 * output * (s.turn < m.recallUntil ? 1 - c.recallSalesHit : 1);
    const mk = (k) => (s.politics === k ? 1 - c.politicsHit : 1) * (1 - rivalTake(s, m, k)) * effect(s, m, k);
    const uk = Math.round(base * c.split.uk * mk('uk'));
    const us = m.us ? Math.round(base * c.split.us * mk('us')) : 0;
    const eu = m.eu ? Math.round(base * c.split.eu * mk('eu')) : 0;
    const lost = ['uk', 'us', 'eu'].reduce((a, k) => a + (k === 'uk' || m[k] ? base * c.split[k] * (s.politics === k ? 1 - c.politicsHit : 1) * effect(s, m, k) * rivalTake(s, m, k) : 0), 0);
    return { uk, us, eu, all: uk + us + eu, lost: Math.round(lost) };
  }
  function siteCost(s, id) {
    const u = s.unions[id], base = FACTORY[id] ? s.cfg.factoryCostPerTurn : s.cfg.ownedSupplierCost;
    let cost = base * u.pay / s.cfg.startPay;
    for (const k in u.benefits) if (u.benefits[k]) cost += D.BENEFITS[k].cost;
    return cost;
  }

  // --- end of turn ------------------------------------------------------------
  function endTurn(s) {
    if (s.over) fail('The game is over.');
    if (pending(s).length) fail('There are decisions still on your desk.');
    const c = s.cfg;
    const r = { turn: s.turn, label: label(s.turn), headline: D.NEWS[s.turn], startCash: s.cash,
      strikes: [], settled: [], refusedOk: [], shut: null, bought: null, recalls: [], finished: [], sales: [], money: {},
      units: { uk: 0, us: 0, eu: 0, all: 0, lost: 0 }, politics: s.politics, threeDay: s.turn === 8 };
    const money = { profits: 0, losses: 0, sites: 0, development: 0, recalls: 0, supplier: 0, managers: 0, labour: 0, marketing: 0, abroad: 0, politics: 0, bailout: 0 };
    const closed = {}; // factory id -> reason
    if (c.desk) root.BLDesk.act(s, r, money, closed); // carry out everything in the in-tray

    // 1. Pay rounds, at factories and at suppliers you own
    for (const id in s.unions) {
      const u = s.unions[id];
      u.locked = Object.assign({}, u.benefits);
      if (u.demand == null) continue;
      const net = u.settle != null ? u.settle : netDemand(u);
      if (u.choice === 'accept') {
        applyRise(s, u, net); u.struck = 0; u.carried = 0; u.demand = null;
        r.settled.push({ site: id, rise: net, pay: u.pay });
      } else if (rand(s) < strikeChance(s, id) * (u.settle != null ? c.managedStrike : 1)) {
        u.struck += 1; u.carried = u.parts.inflation; u.lastStrike = s.turn;
        r.strikes.push(id);
        if (FACTORY[id]) closed[id] = 'strike'; else closed[SUPPLIER[id].feeds] = closed[SUPPLIER[id].feeds] || 'supplier';
      } else {
        u.struck = 0; u.carried = 0; u.demand = null; r.refusedOk.push(id);
      }
      u.choice = null; delete u.settle;
    }
    // 2. The supplier dispute
    const ss = s.supplierStrike;
    if (ss) {
      if (ss.choice === 'buy') {
        s.suppliers[ss.id].owned = true;
        const u = newUnion(); // joins on the average factory wage
        u.pay = D.FACTORIES.reduce((a, f) => a + s.unions[f.id].pay, 0) / D.FACTORIES.length;
        s.unions[ss.id] = u; money.supplier -= c.supplierPrice; r.bought = ss.id;
      } else {
        const f = SUPPLIER[ss.id].feeds;
        closed[f] = closed[f] || 'supplier'; s.unions[f].maxNext = true; r.shut = { supplier: ss.id, factory: f };
      }
    }
    // 3. Build and sell cars
    s.models.forEach(m => {
      const u = s.unions[m.factory];
      let output = closed[m.factory] ? 0 : 1;
      output *= lineOutput(s, m.factory);
      if (u.benefits.tea) output *= 1 - D.BENEFITS.tea.output;
      if (r.threeDay) output *= c.threeDayWeekOutput;
      const sold = salesFor(s, m, output);
      m.last = sold.all; m.total += sold.all;
      const cash = sold.all * (m.pays ? c.profitPerCar : -c.lossPerCar);
      if (cash >= 0) money.profits += cash; else money.losses += cash;
      for (const k in r.units) r.units[k] += sold[k];
      r.sales.push({ id: m.id, sold: sold.all, cash });
    });
    // 4. Recalls: cars from factories with a strike in the last year
    s.models.forEach(m => {
      if (s.turn - s.unions[m.factory].lastStrike < 2 && s.turn + 1 >= m.recallUntil && rand(s) < recallChance(s, m.factory)) {
        m.recallUntil = s.turn + 3; money.recalls -= c.recallCost; r.recalls.push(m.id);
      }
    });
    // 5. Running costs
    for (const id in s.unions) if (id !== r.bought) money.sites -= siteCost(s, id);
    if (s.managers) {
      for (const id in s.managers) { const m = s.managers[id]; money.managers -= c.managerSalary * (m.cv.unions + m.cv.line); }
      money.managers -= s.managerBill; s.managerBill = 0; r.managerMove = s.managerMove;
      r.revealed = D.FACTORIES.map(f => f.id).filter(id => !s.managers[id].known);
      r.revealed.forEach(id => { s.managers[id].known = true; }); // six months in post tells you the truth
    }
    // 6. Research
    s.projects.forEach(p => { money.development -= projectCost(s, p.id, p.us, p.eu); p.turnsLeft -= 1; delete p.isNew; });
    s.projects.filter(p => p.turnsLeft <= 0).forEach(p => {
      const pays = rand(s) < PROJECT[p.id].odds + (p.luck || 0);
      const f = forecast(s, p.id), sales = Math.round(f.mid * (p.mult || 1) * (1 + f.spread * (rand(s) * 2 - 1)) / 500) * 500;
      s.ready.push({ id: p.id, us: p.us, eu: p.eu, pays, sales, done: s.turn, plan: p.plan }); r.finished.push(p.id);
    });
    s.projects = s.projects.filter(p => p.turnsLeft > 0);

    for (const k in money) s.cash += money[k];
    // 7. Year end: does the government step in?
    if (half(s.turn) === 2) {
      const loss = s.yearStartCash - s.cash;
      if (loss > c.bailoutLoss || s.cash < 0) { // brief: loss over £50m. Draft adds: or out of cash at year end
        const amount = Math.max(loss, 25e6 - s.cash);
        money.bailout = amount; s.cash += amount; s.bailouts += 1; s.bailoutUntil = s.turn + 3;
        const axed = [];
        for (let n = Math.ceil(s.projects.length / 2); n > 0; n--) {
          const p = pick(s, s.projects); axed.push(p.id); s.projects = s.projects.filter(x => x !== p);
        }
        r.bailout = { amount, axed };
      }
    }
    r.money = money; r.closed = closed; r.endCash = s.cash;
    s.history.push({ turn: s.turn, cash: s.cash, units: r.units.all, strikes: r.strikes.length, bailout: !!r.bailout });
    s.report = r;
    s.turn += 1;
    if (s.fx) s.fx = s.fx.filter(f => s.turn < f.until);
    if (s.turn >= c.turns) { s.over = verdict(s); s.notices = []; s.supplierStrike = null; }
    else openTurn(s);
    return r;
  }

  // --- how did the chairman do? ---------------------------------------------------
  function verdict(s) {
    const w = s.cfg.win;
    const good = s.models.filter(m => m.pays && m.last > 0).length;
    const modern = s.models.filter(m => m.pays && m.launched != null && s.turn - m.launched <= 2 * s.cfg.ageLimit).length;
    const pipeline = s.projects.length + s.ready.filter(r => s.turn - r.done <= 2).length; // a car left on the shelf goes stale
    const tests = [
      { name: 'Money in the bank', got: s.cash, need: w.cash, money: true, ok: s.cash >= w.cash },
      { name: 'Profitable cars in production', got: good, need: w.models, ok: good >= w.models },
      { name: 'Of those, launched in the last 3 years', got: modern, need: w.modern, ok: modern >= w.modern },
      { name: 'New designs for the 1980s', got: pipeline, need: w.pipeline, ok: pipeline >= w.pipeline },
      { name: 'Government bailouts', got: s.bailouts, need: w.bailouts, max: true, ok: s.bailouts <= w.bailouts }
    ];
    const passed = tests.filter(t => t.ok).length;
    return { tests, passed, won: passed >= w.passes };
  }

  root.BLEngine = { rand, pick, deputy, appoint, drop, effect, newGame, endTurn, startProject, cancelProject, launch, retire, canRetire, setUnion, toggleBenefit,
    setSupplier, pending, availableProjects, projectCost, forecast, changeManager, seen, strikeChance, lineOutput, rivalTake, RIVAL, vacancies, modelsAt, annualDemand, salesFor, siteCost,
    netDemand, government, inflation, label, year, half, spec, tidy, restricted, verdict, FACTORY, SUPPLIER, SITE, PROJECT };
})(typeof globalThis !== 'undefined' ? globalThis : this);

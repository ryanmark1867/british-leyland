/* The in-tray. Each turn it picks at most five decisions for the chairman, and carries them out when the turn ends.
 *   Ordinary turn: one labour paper, one product paper, two from the other desks, and one move of your own.
 *   Ministry turn: a meeting (three decisions), one labour paper and one product paper.
 * Papers are plain JSON inside the game state, so saves keep them. The words are in papers.js. */
(function (root) {
  'use strict';
  const D = root.BLData, E = root.BLEngine, P = root.BLPapers;
  const { rand, pick, FACTORY, PROJECT } = E;
  const AREAS = { labour: 'Labour', product: 'Cars', managers: 'Managers', politics: 'Politics', marketing: 'Marketing', america: 'America', europe: 'Europe' };
  const MEETINGS = [2, 5, 8, 11, 15, 19]; // turns when the Minister sends for you; a bailout adds one
  const SHOWS = [1, 3, 7, 9, 13, 17];      // Motor Shows on ordinary turns. Earls Court, then the NEC from 1978

  // --- words and small helpers ---
  const cash = (n) => n >= 999e3 ? `£${(n / 1e6).toFixed(1).replace('.0', '')}m` : `£${Math.round(n / 1e3)}K`;
  const site = (id) => (FACTORY[id] || E.SUPPLIER[id]).name;
  const car = (id) => E.spec(id).name;
  const an = (n) => /^([AEIO]|MG|XJ|SD|LM|18|11)/.test(n) ? 'an' : 'a';
  const fill = (t, v) => t.replace(/\b([Aa]) \{c\}/g, (_, a) => `${a === 'A' ? an(v.c)[0].toUpperCase() + an(v.c).slice(1) : an(v.c)} {c}`)
    .replace(/\{(\w)\}/g, (_, k) => v[k]);
  const chance = (s, p) => rand(s) < p;
  const live = (s) => D.FACTORIES.map(f => f.id);
  const worth = (s, m) => E.annualDemand(s, m) * (m.pays ? s.cfg.profitPerCar : -s.cfg.lossPerCar);
  const fx = (s, m, x, turns, tag, extra) => s.fx.push(Object.assign({ m, x, until: s.turn + turns, tag }, extra));
  const last = (s, key) => s.desk.used[key] == null ? -99 : s.desk.used[key];
  const opt = (k, t, note, extra) => Object.assign({ k, t, note }, extra);
  const starCar = (s, prefs) => { const ok = prefs.map(id => s.models.find(m => m.id === id && m.us)).find(Boolean); return (ok || hero(s)).id; };
  function hero(s, market) { // the car to show off: the newest that pays, else the best seller that pays
    const good = s.models.filter(m => m.pays && (!market || m[market]));
    return (good.length ? good : s.models).slice().sort((a, b) => (b.launched == null ? -1 : b.launched) - (a.launched == null ? -1 : a.launched) || E.annualDemand(s, b) - E.annualDemand(s, a))[0];
  }

  const LOVED = ['mini', 'minor', 'landcrab'];
  const mourn = (s, id) => { if (LOVED.includes(id)) fx(s, 'uk', 0.97, 2, 'letters'); };

  function start(s) {
    s.fx = []; s.calm = null;
    s.desk = { papers: [], line: 'fair', norm: -1, used: {}, star: null, gone: [], leftUS: false, meeting: null, lastMeeting: -9, move: null, mood: 0, friends: -1, seen: {} };
    if (s.managers) live(s).forEach(id => { s.managers[id].trait = newTrait(s); });
  }
  function newTrait(s) {
    const roll = rand(s), t = pick(s, Object.keys(P.TRAITS).filter(k => k !== 'nephew'));
    return roll < 0.65 ? t : null;
  }
  const goodwill = (s, u) => (s.calm && s.turn < s.calm.until ? s.calm.pts : 0) + (u.sweet || 0);

  // --- pay ------------------------------------------------------------------------
  const lineAt = (s, k) => E.inflation(s.turn) + s.cfg.payLines[k];
  const theLine = (s) => lineAt(s, s.turn < s.desk.norm ? 'tight' : s.desk.line);
  const haggled = (s, id) => E.netDemand(s.unions[id]) * (s.managers && s.managers[id] ? s.cfg.haggle[s.managers[id].unions] : s.cfg.haggle[3]);
  const demanding = (s) => Object.keys(s.unions).filter(id => s.unions[id].demand != null && !s.unions[id].choice);
  function angriest(s) { // out on strike first, then whoever would cost most
    return demanding(s).sort((a, b) => s.unions[b].struck - s.unions[a].struck || haggled(s, b) * E.siteCost(s, b) - haggled(s, a) * E.siteCost(s, a))[0];
  }

  // --- the papers. make(s) returns a paper or null; act(s, p, c) carries out p.choice ---
  // c.say(tone, head, text) adds to the newspaper; c.pay(account, amount) moves money (negative = cost).
  const T = {
    payline: {
      area: 'labour',
      make(s) {
        const at = (k) => `Up to ${(lineAt(s, k) * 100).toFixed(0)}% every six months`;
        return { title: 'How much may managers offer?', text: `This is your pay policy for ${E.year(s.turn)}. Your managers settle every ordinary demand up to this limit and refuse the rest. Only the angriest site comes to you.`,
          opts: [opt('tight', 'Tight', `${at('tight')}. Cheap, with more strikes`), opt('fair', 'Fair', at('fair')), opt('generous', 'Generous', `${at('generous')}. Peaceful, and it adds up`)] };
      },
      act(s, p) { s.desk.line = p.choice; }
    },
    flash: {
      area: 'labour',
      make(s) {
        const id = angriest(s); if (!id) return null;
        const u = s.unions[id], net = E.netDemand(u), k = Object.keys(D.BENEFITS).find(b => !u.benefits[b]), b = k && D.BENEFITS[k];
        const less = b && Math.max(0, net - b.cut - 0.04), guess = s.managers && s.managers[id] && !s.managers[id].known ? 'About ' : '';
        return { site: id, perk: k, title: `${site(id)} wants ${(net * 100).toFixed(0)}%`, text: `${u.struck ? 'They are out on strike, and ask for more than last time. ' : ''}On £${Math.round(u.pay)} a week now. The site costs you ${cash(E.siteCost(s, id))} every six months.`,
          opts: [opt('accept', 'Pay up', `Adds ${cash(E.siteCost(s, id) * net)} every six months, for good`), opt('refuse', 'Refuse', `${guess}${Math.round(E.strikeChance(s, id, true) * 100)}% risk of a six-month strike`)]
            .concat(b ? [opt('perk', b.name, `Settle at ${(less * 100).toFixed(0)}%. The perk is permanent: ${b.output ? '3% off output' : cash(b.cost) + ' every six months'}`)] : []) };
      },
      act(s, p) {
        const u = s.unions[p.site]; if (!u || u.demand == null) return;
        if (p.choice === 'perk') { const net = E.netDemand(u); u.benefits[p.perk] = true; u.settle = Math.max(0, net - D.BENEFITS[p.perk].cut - 0.04); u.choice = 'accept'; }
        else u.choice = p.choice;
      }
    },
    grievance: {
      area: 'labour',
      make(s) {
        const n = pick(s, P.GRIEVANCES.map((_, i) => i).filter(i => !s.desk.used['g' + i])) ?? Math.floor(rand(s) * P.GRIEVANCES.length);
        const id = pick(s, live(s).filter(f => !s.unions[f].struck)) || 'longbridge', g = P.GRIEVANCES[n]; s.desk.used['g' + n] = 1;
        return { site: id, title: g[0], text: fill(g[1], { x: site(id) }), cost: g[4], opts: [opt('yes', g[2], `Costs ${cash(g[4])}. ${site(id)} asks for less next time`, { cost: g[4] }), opt('no', g[3], 'About a one in three chance of a walk-out')] };
      },
      act(s, p, c) {
        const u = s.unions[p.site];
        if (p.choice === 'yes') { c.pay('labour', -p.cost); u.sweet = 0.05; c.say('good', `Peace breaks out at ${site(p.site)}`, 'The shop stewards described you as “not the worst”.'); }
        else if (chance(s, 0.35)) { c.closed[p.site] = 'strike'; c.r.strikes.push(p.site); u.lastStrike = s.turn; u.maxNext = true; }
        else c.say('', `${site(p.site)} grumbles, and carries on`, 'You got away with it. Nobody is more surprised than personnel.');
      }
    },
    supplier: {
      area: 'labour',
      make(s) {
        if (!s.supplierStrike) return null;
        const x = E.SUPPLIER[s.supplierStrike.id], f = FACTORY[x.feeds], can = s.cash >= s.cfg.supplierPrice;
        return { title: `${x.name} is on strike`, text: `No ${x.part === 'electrical' ? 'electrics' : x.part} for ${f.name}. Buy the firm, and inherit its union, or go without.`,
          opts: [opt('buy', `Buy ${x.name}`, `Costs ${cash(s.cfg.supplierPrice)}, plus its wages for ever`, { cost: s.cfg.supplierPrice, off: !can }), opt('shut', `Shut ${f.name}`, 'No cars from there for six months, and a crosser union')] };
      },
      act(s, p) { s.supplierStrike.choice = p.choice; }
    },

    // --- cars ---
    commission: {
      area: 'product',
      make(s) {
        const lab = D.RESEARCH.find(r => E.vacancies(s, r.id) > 0); if (!lab) return null;
        const value = (x) => x.odds * E.forecast(s, x.id).mid * (x.cat === 'mass' ? 0.6 : 1);
        const list = E.availableProjects(s).filter(x => s.turn - last(s, 'c' + x.id) > 3).sort((a, b) => value(b) - value(a)).slice(0, 5);
        if (!list.length) return null;
        const x = pick(s, list), plan = plans(s, x.id), f = E.forecast(s, x.id), k = (n) => Math.round(n / 1000);
        s.desk.used['c' + x.id] = s.turn;
        const us = !s.desk.leftUS, cost = E.projectCost(s, x.id, us, true);
        return { car: x.id, lab: lab.id, plan, us, title: `Build the ${x.name}?`, text: `${x.note}${x.real ? '' : ' (Never built in real life.)'} It would be ready in two years, ${plan.old ? `replacing the ${car(plan.old)} at ${site(plan.f)}` : `on the empty line at ${site(plan.f)}`}.`,
          facts: [['Forecast', f.spread ? `${k(f.low)},000 to ${k(f.high)},000 a year` : `${k(f.mid)},000 a year`], ['Will it pay?', odds(x.odds)], ['Cost', `${cash(cost)} every six months`]],
          opts: [opt('yes', 'Build it', `${cash(cost * s.cfg.devTurns)} in all`), opt('no', 'Not now', 'It may come back')] };
      },
      act(s, p) {
        if (p.choice !== 'yes' || E.vacancies(s, p.lab) < 1 || !E.availableProjects(s).some(x => x.id === p.car)) return;
        E.startProject(s, p.car, p.lab, { us: p.us, eu: true, desk: true, plan: p.plan });
      }
    },
    cancel: {
      area: 'product',
      make(s) {
        if (E.restricted(s)) return null;
        const m = s.models.filter(x => !x.pays && s.turn - last(s, 'x' + x.id) > 2).sort((a, b) => worth(s, a) - worth(s, b))[0]; if (!m) return null;
        const loss = -worth(s, m), loved = LOVED.includes(m.id); s.desk.used['x' + m.id] = s.turn;
        const text = { mini: 'It is the only car you make that anybody loves, and every one sold loses money. Finance would like it gone. The nation would not.', minor: 'District nurses adore it. Finance has done the sums and would like the nurses to walk.', ado16: 'It was Britain’s favourite car. It still loses money on every one, and makes it up in volume.' }[m.id]
          || pick(s, ['Finance has found it at the bottom of every list, including the lists of cars.', 'It loses money on every one sold. The sales department has been asked to stop selling it.', 'The last man who understood it retires on Friday.']);
        return { car: m.id, loved, title: `Cancel the ${car(m.id)}?`, text: `${text} It would lose about ${cash(loss)} this year.`, opts: [opt('yes', 'Cancel it', loved ? 'Stops the losses. Expect letters: UK sales down 3% for a year' : 'Stops the losses and frees a line'), opt('no', 'Keep building it', `Goes on losing ${cash(loss)} a year`)] };
      },
      act(s, p, c) {
        const m = s.models.find(x => x.id === p.car); if (p.choice !== 'yes' || !m || E.restricted(s)) return;
        E.drop(s, m); mourn(s, p.car);
        c.say(p.loved ? 'bad' : '', `Farewell to the ${car(p.car)}`, p.loved ? 'Forty thousand letters arrive, several in green ink. UK sales fall 3% for a year.' : 'One man came to the last-day ceremony. He was looking for the canteen.');
      }
    },
    dud: {
      area: 'product',
      make(s) {
        const r = s.ready.find(x => !x.pays); if (!r) return null;
        return { car: r.id, title: `The ${car(r.id)} is ready. It loses money`, text: `It cost more to make than anyone will pay. Engineering thinks it can take the cost out. Engineering thought that last time.`,
          opts: [opt('fix', 'Send it back', 'Costs £1.5m. Six months, and an even chance', { cost: 1.5e6 }), opt('scrap', 'Scrap it', 'Two years’ work, gone'), opt('build', 'Build it anyway', 'Loses money. The unions love you: demands 3 points lower for a year')].filter(o => o.k !== 'fix' || !r.fixed) };
      },
      act(s, p, c) {
        const r = s.ready.find(x => x.id === p.car); if (!r) return;
        if (p.choice === 'fix') { c.pay('development', -1.5e6); r.fixed = true; if (chance(s, 0.5)) { r.pays = true; r.done = s.turn; c.say('good', `The ${car(r.id)} is mended`, 'They took out £300 of parts and nobody can tell which.'); } else c.say('bad', `The ${car(r.id)} still loses money`, 'They added £40 of parts.'); }
        else if (p.choice === 'scrap') { s.ready = s.ready.filter(x => x !== r); s.retired.push({ id: r.id, total: 0, turn: s.turn }); c.say('bad', `The ${car(r.id)} is scrapped`, 'The prototype will be a chicken house in Solihull.'); }
        else { const dog = s.models.filter(m => !m.pays).sort((a, b) => worth(s, a) - worth(s, b))[0], gap = live(s).find(f => E.modelsAt(s, f).length < s.cfg.slotsPerFactory);
          s.calm = { pts: 0.03, until: s.turn + 3 };
          if (gap) E.launch(s, r.id, gap, null, true); else if (dog && !E.restricted(s)) E.launch(s, r.id, dog.factory, dog.id, true);
          else { s.ready = s.ready.filter(x => x !== r); s.retired.push({ id: r.id, total: 0, turn: s.turn }); } }
      }
    },
    meddle: {
      area: 'product',
      make(s) {
        const list = s.projects.filter(p => !p.meddled); if (!list.length) return null;
        const pr = pick(s, list), n = car(pr.id), all = [
          { k: 'wheel', title: `A square steering wheel for the ${n}?`, text: 'The stylists call it “quartic”. The test driver called it something else.', yes: ['Square it is', 'Might be a talking point: sales 20% up or 15% down'], no: ['Round, please', 'As nature intended'] },
          { k: 'boot', title: `The ${n} has no hatchback`, text: 'It looks exactly like one. The back does not open. Marketing says customers might notice.', yes: ['Make it open', 'Costs £800K. Sales 20% higher'], no: ['Leave it shut', 'They can climb over the seats'], cost: 8e5 },
          { k: 'doors', title: `Old doors for the ${n}?`, text: 'There is a warehouse full of doors from the 1800. Using them would save a fortune, if you design the car around the doors.', yes: ['Use the doors', 'Saves £1m. Sales 12% lower'], no: ['New doors', 'Radical'] , cost: -1e6 },
          { k: 'engine', title: `A V8 for the ${n}?`, text: 'The engineers have found a V8 that fits, if you leave out the heater.', yes: ['Fit the V8', 'Costs £1m. More likely to make money'], no: ['Keep the heater', 'Sensible'], cost: 1e6 }];
        if (pr.turnsLeft >= 2) all.push({ k: 'rush', title: `Rush the ${n} out early?`, text: 'Sales wants it six months sooner. Engineering has asked for a quiet room to lie down in.', yes: ['Rush it', 'Six months early, and less likely to make money'], no: ['Finish it properly', 'No change'] });
        const m = pick(s, all); return { car: pr.id, what: m.k, cost: m.cost || 0, title: m.title, text: m.text, opts: [opt('yes', m.yes[0], m.yes[1], { cost: Math.max(0, m.cost || 0) }), opt('no', m.no[0], m.no[1])] };
      },
      act(s, p, c) {
        const x = s.projects.find(q => q.id === p.car); if (!x) return; x.meddled = true; if (p.choice !== 'yes') return;
        c.pay('development', -p.cost); const by = (m) => { x.mult = (x.mult || 1) * m; };
        if (p.what === 'wheel') { const up = chance(s, 0.45); by(up ? 1.2 : 0.85); c.say(up ? 'good' : 'bad', up ? 'Square wheel is the talk of the pubs' : 'Square wheel hits your knees', up ? `Everyone wants a go. The ${car(x.id)} should sell 20% better.` : `Both of them. The ${car(x.id)} will sell 15% fewer.`); }
        if (p.what === 'boot') by(1.2); if (p.what === 'doors') by(0.88); if (p.what === 'engine') x.luck = (x.luck || 0) + 0.2;
        if (p.what === 'rush') { x.turnsLeft -= 1; x.luck = (x.luck || 0) - 0.15; }
      }
    },
    facelift: {
      area: 'product',
      make(s) {
        const m = s.models.filter(x => s.turn - last(s, 'f' + x.id) > 5).sort((a, b) => worth(s, b) - worth(s, a))[0] || s.models[0]; if (!m) return null;
        s.desk.used['f' + m.id] = s.turn;
        return { car: m.id, title: `A facelift for the ${car(m.id)}?`, text: 'New grille, new badge, and a stripe down the side. Underneath, the same car. It usually works.', opts: [opt('yes', 'Do it', 'Costs £1m. Sells 25% more for two years', { cost: 1e6 }), opt('no', 'Leave it alone', 'Free')] };
      },
      act(s, p, c) { if (p.choice === 'yes') { c.pay('development', -1e6); fx(s, 'all', 1.25, 4, 'facelift', { id: p.car }); c.say('good', `The new ${car(p.car)} has a stripe`, 'Critics say it changes everything. It changes the stripe.'); } }
    },

    // --- managers ---
    interview: {
      area: 'managers',
      make(s) {
        if (!s.managers || s.applicants.length < 2) return null;
        const score = (id) => { const k = E.seen(s.managers[id]); return k.unions + k.line; };
        const poached = s.notices.find(n => n.type === 'poached'), id = poached ? poached.site : live(s).filter(f => s.turn - last(s, 'i' + f) > 3).sort((a, b) => score(a) - score(b))[0];
        if (!id || (!poached && score(id) >= 7)) return null;
        s.desk.used['i' + id] = s.turn;
        const key = rand(s) < 0.5 ? 'unions' : 'line', Q = P.INTERVIEW[key], used = [], who = s.applicants.splice(0, 2);
        const say = (m) => { const band = Q.a[m[key] < 3 ? 0 : m[key] === 3 ? 1 : 2].filter(a => !used.includes(a)), a = pick(s, band); used.push(a); return a; };
        const m = s.managers[id];
        return { site: id, who, answers: who.map(say), q: Q.q, title: `Who should run ${site(id)}?`, text: poached ? `${poached.by} has hired ${poached.name}. The deputy, ${m.name}, is minding the shop.` : `${m.name} is not covered in glory. Two people have come for the job.`,
          opts: who.map((w, i) => opt(String(i), `Hire ${w.name}`, `Costs ${cash(s.cfg.managerPayoff)}`)).concat([opt('keep', `Keep ${m.name}`, 'Free')]) };
      },
      act(s, p, c) {
        if (p.choice === 'keep') return;
        const next = p.who[+p.choice], old = s.managers[p.site].name; E.appoint(s, p.site, next);
        c.say('', `${next.name} takes over at ${site(p.site)}`, `${old} leaves to spend more time with the roses.`);
      }
    },
    incident: {
      area: 'managers',
      make(s) {
        if (!s.managers) return null;
        const id = pick(s, live(s).filter(f => s.managers[f].trait && !s.managers[f].traitKnown)); if (!id) return null;
        const m = s.managers[id], t = P.TRAITS[m.trait], v = { m: m.name, x: site(id), n: m.name.split(' ').pop(), c: '' };
        return { site: id, trait: m.trait, name: m.name, title: fill(t.title, v), text: fill(t.text, v), opts: [opt('a', t.a[0], fill(t.a[1], v)), opt('b', t.b[0], fill(t.b[1], v))] };
      },
      act(s, p, c) {
        const m = s.managers[p.site], u = s.unions[p.site], a = p.choice === 'a', x = site(p.site); if (m.name !== p.name) return;
        m.traitKnown = true;
        const go = () => { const d = E.deputy(s); E.appoint(s, p.site, d); return d.name; };
        if (p.trait === 'golf') { if (!a) { s.desk.friends = s.turn + 3; c.say('good', 'You are now a member of the golf club', 'So is every supplier in the Midlands. None will strike for a year.'); } else if (chance(s, 0.6)) { m.trait = null; c.say('good', `${m.name} gives up golf`, `${x} has a full-time manager for the first time since 1966.`); } else { const old = m.name; c.say('bad', `${old} chooses golf`, `${go()} steps up at ${x}.`); } }
        if (p.trait === 'steward') { if (a) { s.calm = { pts: 0.04, until: s.turn + 3 }; c.say('good', `${m.name} charms the shop stewards`, 'Every pay demand will be 4 points lower for a year.'); } else { m.trait = null; c.say('', `${m.name} puts the soup away`, 'And is no longer invited to Christmas.'); } }
        if (p.trait === 'army') { if (!a) { m.trait = null; u.sweet = 0.05; c.say('good', `${x} is stood down`, 'The Major has taken up model railways.'); } else c.say('', `${x} on parade at six`, 'Output is up. So is the language.'); }
        if (p.trait === 'spy') { if (a) c.say('', `${m.name} is escorted from ${x}`, `Ford has sent a car for them. It started first time. ${go()} steps up.`);
          else { c.pay('managers', -300e3); const r = (s.rivals || []).find(q => E.RIVAL[q.id].maker === 'Ford'); if (r) { s.rivals = s.rivals.filter(q => q !== r); c.say('good', `The Ford ${E.RIVAL[r.id].car} develops your faults`, 'Ford copied your drawings faithfully. It is no longer taking your sales.'); } else { fx(s, 'uk', 1.04, 3, 'ford'); c.say('good', 'Ford builds a car from your drawings', 'It leaks. Your UK sales rise 4% while they mop up.'); } } }
        if (p.trait === 'inventor') { if (!a) { m.trait = null; c.say('', 'The robot is unplugged', 'It is now the most reliable thing in the building.'); } else { c.pay('managers', -1e6); if (chance(s, 0.5)) { m.line = Math.min(5, m.line + 2); m.trait = null; c.say('good', `The robot at ${x} works`, `${m.name} is unbearable about it. Production is much improved.`); } else c.say('bad', `The robot at ${x} has fitted a door to the canteen`, 'It is a very good door. The £1m is gone.'); } }
        if (p.trait === 'family') { if (a) { m.trait = null; u.maxNext = true; c.say('', `Thirteen cousins and a spaniel leave ${x}`, 'The canteen has taken it badly. Expect a stiff pay demand.'); } else { c.pay('managers', -300e3); u.sweet = 0.08; c.say('', `The family stays at ${x}`, 'Their next pay demand will be much lower. The spaniel is on nights.'); } }
        if (p.trait === 'star') { if (a) { c.pay('managers', -500e3); c.say('good', `${m.name} stays at ${x}`, 'Ford is said to be “gutted”.'); } else c.say('bad', `${m.name} leaves for Ford`, `Everyone who knew where things are kept has gone with them. ${go()} steps up at ${x}.`); }
        if (p.trait === 'nephew') { if (a) { s.desk.mood = -1; c.say('', 'Toby sails for Adelaide', `The Minister’s sister is inconsolable. ${go()} steps up at ${x}.`); } else { s.desk.mood = 1; c.say('', `${x} is orange now`, 'The Minister is touched. The canteen is empty.'); } }
      }
    },

    // --- politics ---
    meeting: {
      area: 'politics',
      act(s, p, c) {
        if (p.choice !== 'yes') return;
        const d = P.DEMANDS.find(x => x.id === p.demand); if (d.cost) c.pay('politics', -d.cost);
        if (d.do === 'norm') s.desk.norm = s.turn + 2;
        if (d.do === 'board') { c.pay('politics', -500e3); s.calm = { pts: 0.04, until: s.turn + 3 }; }
        if (d.do === 'speech') s.calm = { pts: -0.03, until: s.turn + 3 };
        if (d.do === 'nephew') { const id = p.site, old = s.managers[id].name; E.appoint(s, id, { name: 'Toby Pelham', unions: 1, line: 1, cv: { unions: 3, line: 3 }, known: false, trait: 'nephew' }); c.say('bad', `Toby Pelham takes over at ${site(id)}`, `${old} is on the telephone to Vauxhall. Toby is looking for the light switch.`); }
      }
    },

    // --- the outside world ---
    show: {
      area: 'marketing', forced: (s) => SHOWS.includes(s.turn),
      make(s) {
        const m = hero(s), nec = s.turn >= 17;
        return { car: m.id, title: nec ? 'The Motor Show moves to Birmingham' : 'The Earls Court Motor Show', text: `${nec ? 'It is at the new National Exhibition Centre, next door to your own factories, so there is no excuse.' : 'Ford has booked the stand opposite.'} The star of yours will be the ${car(m.id)}. How big?`,
          opts: [opt('small', 'A stand and some carpet', 'Costs £200K. UK sales up 3% for a year', { cost: 200e3 }), opt('big', 'A revolving stand', 'Costs £900K. UK sales up 9% for a year. It has been known to stick', { cost: 900e3 }), opt('mad', 'Revolving stand, dancers, fountain', 'Costs £1.8m. UK sales up 18% for a year, or front-page disaster', { cost: 1.8e6 })] };
      },
      act(s, p, c) {
        const n = car(p.car), o = p.opts.find(x => x.k === p.choice); c.pay('marketing', -o.cost);
        if (p.choice === 'small') { fx(s, 'uk', 1.03, 2, 'show'); return c.say('', 'Your stand is praised for its carpet', 'UK sales rise 3% for a year.'); }
        if (chance(s, p.choice === 'big' ? 0.8 : 0.62)) { const x = p.choice === 'big' ? 1.09 : 1.18; fx(s, 'uk', x, 2, 'show'); return c.say('good', `The ${n} steals the Motor Show`, `Crowds six deep, and only some of them for the ${p.choice === 'big' ? 'free pens' : 'dancers'}. UK sales rise ${Math.round((x - 1) * 100)}% for a year.`); }
        if (p.choice === 'big') return c.say('bad', 'Your revolving stand will not stop', `The ${n} was last seen as a blur. Two salesmen are being treated for dizziness. Nothing changes.`);
        fx(s, 'uk', 0.95, 2, 'show'); c.r.scandal = { kind: 'fountain', name: n, deck: `Fountain bursts at the Motor Show and fills the ${n}. It did not leak out. Experts call that a first.` };
        c.say('bad', `The fountain fills the ${n}`, 'It held the water beautifully, which is more than it does in the rain. UK sales fall 5% for a year.');
      }
    },
    gamble: {
      make(s, area) {
        const g = pick(s, P.GAMBLES.filter(x => x.area === area && s.turn - last(s, x.id) > (area === 'marketing' ? 7 : 30) && !(x.us && s.desk.leftUS))); if (!g) return null;
        s.desk.used[g.id] = s.turn;
        const c = hero(s, g.us ? 'us' : g.eu ? 'eu' : null).id, v = { c: car(c) };
        return { ref: g.id, area, car: c, face: g.face, title: fill(g.title, v), text: fill(g.text, v), opts: ['a', 'b'].map(k => opt(k, fill(g[k].t, v), g[k].note, { cost: Math.max(0, g[k].cost || 0) })) };
      },
      act(s, p, c) {
        const g = P.GAMBLES.find(x => x.id === p.ref), o = g[p.choice], v = { c: car(p.car) }; if (o.cost) c.pay(p.area === 'marketing' ? 'marketing' : 'abroad', -o.cost);
        if (!o.win) return;
        const ok = chance(s, o.win), e = ok ? o.fx : o.bad, t = ok ? o.yes : o.no; if (e) fx(s, e[0], e[1], e[2], g.id);
        c.say(ok ? (e && e[1] < 1 ? '' : 'good') : e ? 'bad' : '', fill(t[0], v), fill(t[1], v));
      }
    },
    star: {
      area: 'america',
      make(s) {
        if (s.desk.star || s.desk.leftUS || s.turn > 17) return null;
        const x = pick(s, P.STARS.filter(q => !s.desk.gone.includes(q.id))); if (!x) return null;
        const id = starCar(s, x.car), v = { c: car(id) }; s.desk.gone.push(x.id);
        return { star: x.id, face: x.id, car: id, title: `${x.name} wants to sell your cars`, text: `${x.name}, ${x.job}, is available. ${fill(x.pitch, v)}`,
          opts: [opt('yes', `Sign ${x.name}`, `Costs ${cash(x.cost)}. US sales up ${Math.round((x.us - 1) * 100)}% for two years, if ${x.name.split(' ').pop()} behaves`, { cost: x.cost }), opt('no', 'Hang up', x.id === 'kostas' ? 'Telly Savalas was busy' : 'California carries on without you')] };
      },
      act(s, p, c) {
        if (p.choice !== 'yes') return; const x = P.STARS.find(q => q.id === p.star);
        c.pay('abroad', -x.cost); s.desk.star = { id: x.id, car: p.car, until: s.turn + 5 }; fx(s, 'us', x.us, 5, 'star');
        c.say('good', `${x.name} signs for British Leyland`, fill(x.signed, { c: car(p.car) }));
      }
    },
    scandal: {
      area: 'america',
      forced: (s) => s.desk.star && (s.desk.star.risk || 0) > 0 && chance(s, s.cfg.starRisk),
      make(s) {
        const d = s.desk.star, x = P.STARS.find(q => q.id === d.id), v = { c: car(d.car) }, first = x.name.split(' ').pop();
        return { star: x.id, face: x.id, car: d.car, title: fill(x.scandal[0], v), text: fill(x.scandal[1], v),
          opts: [opt('stand', `Stand by ${first}`, 'An even chance it blows over. If not, US sales fall 15% for a year'), opt('sack', `Sack ${first}`, 'Costs £500K. The contract, and the extra sales, end now', { cost: 5e5 }), opt('advert', 'Put it in the advert', `${fill(x.advert, v)}. US sales up 60% for a year, or down 20%`)] };
      },
      act(s, p, c) {
        const x = P.STARS.find(q => q.id === p.star), over = () => { s.fx = s.fx.filter(f => f.tag !== 'star'); s.desk.star = null; };
        c.r.scandal = { kind: 'star', name: x.name, deck: `${p.title}.` };
        if (p.choice === 'sack') { c.pay('abroad', -5e5); over(); return c.say('', `${x.name} is dropped`, 'Lawyers on both sides have bought boats. US sales go back to normal.'); }
        if (p.choice === 'stand') { if (chance(s, 0.5)) { s.desk.star.risk = -9; return c.say('good', `America forgives ${x.name}`, 'There was a tearful interview and a small dog. The extra sales continue.'); } over(); fx(s, 'us', 0.85, 2, 'shame'); return c.say('bad', `America does not forgive ${x.name}`, 'Nor you. US sales fall 15% for a year.'); }
        over(); if (chance(s, 0.5)) { fx(s, 'us', 1.6, 2, 'advert'); return c.say('good', 'Scandal advert is a sensation', `America laughs with you, for once. US sales rise 60% for a year.`); }
        fx(s, 'us', 0.8, 2, 'advert'); c.say('bad', 'Scandal advert lands badly', 'America laughs, but not with you. US sales fall 20% for a year.');
      }
    },
    bumpers: {
      area: 'america', forced: (s) => s.turn === 7 && !s.desk.leftUS,
      make: () => ({ title: 'Washington wants bigger bumpers', text: 'New American rules say a car must survive a 5mph bump unharmed. Yours can be harmed by a stiff breeze.',
        opts: [opt('proper', 'Engineer them properly', 'Costs £2.5m. US sales unharmed', { cost: 2.5e6 }), opt('rubber', 'Bolt on black rubber', 'Costs £600K. Ugly: US sports car sales down 20% for good', { cost: 6e5 }), opt('leave', 'Leave America', 'Free. No more US sales, ever')] }),
      act(s, p, c) {
        if (p.choice === 'leave') return leave(s, c); c.pay('abroad', p.choice === 'proper' ? -2.5e6 : -6e5);
        if (p.choice === 'rubber') { fx(s, 'us', 0.8, 99, 'rubber', { cat: 'sports' }); c.say('bad', 'The MGB has grown a rubber nose', 'And stands an inch and a half taller, on tiptoe. US sports car sales fall 20%.'); }
        else c.say('good', 'Your bumpers pass in Washington', 'The wall came off worse.');
      }
    },
    smog: {
      area: 'america', forced: (s) => s.turn === 12 && !s.desk.leftUS,
      make: () => ({ title: 'California wants cleaner exhausts', text: 'The Californian smog test involves a man with a tube. He has asked if your engine is “supposed to do that”.',
        opts: [opt('proper', 'Develop a clean engine', 'Costs £3m. US sales up 15% for good', { cost: 3e6 }), opt('choke', 'Strangle the old one', 'Costs £500K. Clean, but overtaken by milk floats: US sales down 15% for good', { cost: 5e5 }), opt('leave', 'Leave America', 'Free. No more US sales, ever')] }),
      act(s, p, c) {
        if (p.choice === 'leave') return leave(s, c); c.pay('abroad', p.choice === 'proper' ? -3e6 : -5e5);
        fx(s, 'us', p.choice === 'proper' ? 1.15 : 0.85, 99, 'smog');
        c.say(p.choice === 'proper' ? 'good' : 'bad', p.choice === 'proper' ? 'The man with the tube is satisfied' : 'Your engine passes, slowly', p.choice === 'proper' ? 'He has put a deposit down. US sales rise 15%.' : 'Nought to sixty is now a matter of faith. US sales fall 15%.');
      }
    },
    market: {
      area: 'europe', forced: (s) => s.turn === 6,
      make: () => ({ title: 'Britain is in the Common Market', text: 'Tariffs are coming down in both directions. You can sell to 250 million Europeans. So, unfortunately, can Fiat and Renault, and they have started with Croydon.',
        opts: [opt('big', 'Build a European network', 'Costs £3m. European sales up 40% for good', { cost: 3e6 }), opt('some', 'Open an office in Brussels', 'Costs £800K. European sales up 15% for good', { cost: 8e5 }), opt('none', 'Wait and see', 'Free. They come here; you stay there')] }),
      act(s, p, c) {
        fx(s, 'uk', 0.96, 99, 'imports'); const x = { big: 1.4, some: 1.15 }[p.choice];
        if (x) { c.pay('abroad', p.choice === 'big' ? -3e6 : -8e5); fx(s, 'eu', x, 99, 'network'); }
        c.say(x ? 'good' : 'bad', x ? 'British Leyland goes Continental' : 'Europe comes to Croydon', `${x ? `European sales rise ${Math.round((x - 1) * 100)}% for good. ` : ''}Imports take 4% of your UK sales.`);
      }
    }
  };
  function leave(s, c) { s.desk.leftUS = true; s.desk.star = null; fx(s, 'us', 0, 99, 'left'); s.models.concat(s.projects, s.ready).forEach(m => { m.us = false; }); c.say('bad', 'British Leyland leaves America', 'California is said to be “coping”.'); }
  const odds = (o) => o >= .8 ? 'Looks like a winner' : o >= .65 ? 'Promising' : o >= .55 ? 'Could go either way' : 'Worrying';

  // --- where a new car goes -------------------------------------------------------------
  function plans(s, id) {
    const taken = s.projects.concat(s.ready).map(p => p.plan).filter(Boolean), full = (f) => E.modelsAt(s, f).length + taken.filter(p => p.f === f && !p.old).length >= s.cfg.slotsPerFactory;
    const gap = live(s).find(f => !full(f)); if (gap) return { f: gap, old: null };
    const m = s.models.filter(x => !taken.some(p => p.old === x.id)).sort((a, b) => worth(s, a) - worth(s, b))[0] || s.models[0];
    return { f: m.factory, old: m.id };
  }
  function place(s) { // finished cars that pay go straight into production, as agreed when they were commissioned
    s.ready.filter(r => r.pays).forEach(r => {
      const mine = worth(s, { id: r.id, launched: s.turn, sales: r.sales, pays: true });
      const gap = live(s).find(f => E.modelsAt(s, f).length < s.cfg.slotsPerFactory && (!r.plan || f === r.plan.f)) || live(s).find(f => E.modelsAt(s, f).length < s.cfg.slotsPerFactory);
      let old = null, f = gap;
      if (!gap) {
        if (E.restricted(s)) return;
        old = s.models.find(m => r.plan && m.id === r.plan.old && worth(s, m) < mine) || s.models.slice().sort((a, b) => worth(s, a) - worth(s, b))[0];
        if (worth(s, old) >= mine) return;
        f = old.factory;
      }
      E.launch(s, r.id, f, old && old.id, true);
      s.notices.push({ type: 'launched', car: r.id, site: f, old: old && old.id });
    });
  }

  // --- start of turn: fill the tray -------------------------------------------------------
  function open(s) {
    const d = s.desk; d.papers = []; d.meeting = null; d.move = null;
    if (d.star) { if (s.turn >= d.star.until) d.star = null; else if (d.star.risk !== -9) d.star.risk = 1; }
    place(s);
    const make = (type, arg) => { const p = T[type].make(s, arg); if (!p) return false; p.type = type; p.area = p.area || T[type].area; p.choice = null; p.id = d.papers.length; d.papers.push(p); d.seen[p.area] = s.turn; return true; };
    // Labour
    const policy = E.half(s.turn) === 1 && !E.restricted(s) && s.turn >= d.norm;
    if (policy) make('payline'); else if (E.restricted(s) || !make('flash')) make('grievance');
    // Cars
    const dogs = s.models.filter(m => !m.pays).length, r = rand(s);
    const order = dogs && (s.turn < 4 ? r < 0.6 : r < 0.12 + dogs * 0.07) ? ['cancel', 'commission', 'meddle', 'facelift'] : r < 0.82 ? ['commission', 'cancel', 'meddle', 'facelift'] : r < 0.93 ? ['meddle', 'commission', 'facelift'] : ['facelift'];
    if (!make('dud')) order.some(t => make(t));
    // The Minister, or two papers from the other desks
    const bailed = s.report && s.report.bailout;
    if (bailed || (MEETINGS.includes(s.turn) && (s.turn - d.lastMeeting > 1 || s.turn >= 19))) summon(s, !!bailed);
    else {
      let room = 2; const add = (t, a) => { if (room && make(t, a)) room--; };
      const strike = s.supplierStrike && s.turn >= d.friends && chance(s, s.cfg.supplierChance);
      ['scandal', 'bumpers', 'market', 'smog', 'show'].forEach(t => { if (room && T[t].forced(s)) add(t); });
      if (s.notices.some(n => n.type === 'poached')) add('interview');
      if (strike) add('supplier'); // never two extra labour papers: every turn covers three desks
      else if (policy && s.turn > 0 && demanding(s).some(id => s.unions[id].struck)) add('flash');
      const desks = { managers: () => chance(s, 0.5) ? make('incident') || make('interview') : make('interview') || make('incident'), marketing: () => make('gamble', 'marketing'), america: () => make('star'), europe: () => make('gamble', 'europe') };
      const here = () => d.papers.map(p => p.area);
      Object.keys(desks).map(k => [k, (d.seen[k] == null ? -3 : d.seen[k]) + rand(s) * 2 - (k === 'america' ? 3 : 0)]).sort((a, b) => a[1] - b[1]).forEach(([k]) => { if (room && !here().includes(k) && desks[k]()) room--; });
    }
    if (!d.papers.some(p => p.type === 'supplier')) s.supplierStrike = null;
  }

  // --- meetings at the Ministry --------------------------------------------------------------
  const minister = (t) => P.MINISTERS.filter(m => m.from <= t).pop();
  function summon(s, bail) {
    const who = minister(s.turn), d = s.desk, weak = s.managers && live(s).filter(f => s.managers[f].name !== 'Toby Pelham').sort((a, b) => s.managers[a].unions + s.managers[a].line - s.managers[b].unions - s.managers[b].line)[0];
    const all = P.DEMANDS.filter(x => (!x.party || x.party === who.party) && (!x.managers || (s.managers && !d.used.nephew)) && !(x.do === 'norm' && s.turn >= 19));
    const fresh = all.filter(x => s.turn - last(s, 'd' + x.id) > 5), pool = fresh.length >= 3 ? fresh : all.sort((a, b) => last(s, 'd' + a.id) - last(s, 'd' + b.id)).slice(0, 4);
    d.meeting = { who: who.id, bail, patience: Math.max(2, Math.min(7, 5 + d.mood - (bail ? 1 : 0))), result: null }; d.mood = 0; d.lastMeeting = s.turn;
    for (let i = 0; i < 3; i++) {
      const x = pick(s, pool); pool.splice(pool.indexOf(x), 1); d.used['d' + x.id] = s.turn; if (x.do === 'nephew') d.used.nephew = 1;
      d.papers.push({ type: 'meeting', area: 'politics', id: d.papers.length, demand: x.id, site: x.do === 'nephew' ? weak : undefined, title: x.ask, text: '', choice: null, opts: [opt('yes', 'Yes, Minister', x.hint, { cost: x.cost || 0 }), opt('no', 'No, Minister', x.mood === 3 ? 'The Minister will be furious' : x.mood === 2 ? 'The Minister will be cross' : 'The Minister will sulk')] });
    }
  }
  function verdictOn(s) {
    const m = s.desk.meeting, n = m.patience, g = s.cfg.grant;
    if (n >= 8) return { tone: 'good', grant: g * 1.5, ease: m.bail, text: `The Minister is delighted, and finds you ${cash(g * 1.5)}.${m.bail ? ' Bailout terms will end six months early.' : ''}` };
    if (n >= 5) return { tone: 'good', grant: g * 0.75, text: `The Minister is content, and finds you ${cash(g * 0.75)}.` };
    if (n >= 2) return { tone: '', grant: 0, text: 'The Minister thanks you for coming. There is no money, and no biscuit.' };
    return { tone: 'bad', grant: 0, leak: true, text: 'The Minister rings the newspapers before you reach the lift. UK sales will fall 5% for a year.' };
  }

  // The player answers a paper. Everything but a Minister can be un-answered until the turn ends.
  function choose(s, id, k) {
    const p = s.desk.papers[id], o = p && p.opts.find(x => x.k === k);
    if (!o) throw new Error('No such decision.');
    if (o.off) throw new Error('You cannot afford that.');
    if (p.type !== 'meeting') { p.choice = k; return; }
    if (p.choice) throw new Error('You have given the Minister your answer.');
    const m = s.desk.meeting, d = P.DEMANDS.find(x => x.id === p.demand);
    p.choice = k; p.reply = d[k]; m.patience = Math.max(0, Math.min(10, m.patience + (k === 'yes' ? d.mood : -d.mood)));
    if (s.desk.papers.every(q => q.type !== 'meeting' || q.choice)) m.result = verdictOn(s);
  }

  // --- end of turn: carry it all out ------------------------------------------------------------
  function act(s, r, money, closed) {
    r.desk = [];
    const c = { r, closed, say: (tone, head, text) => r.desk.push([tone, head, text]), pay: (k, n) => { money[k] += n; } };
    s.desk.papers.forEach(p => T[p.type].act(s, p, c));
    const m = s.desk.meeting;
    if (m) {
      const v = m.result, who = P.MINISTERS.find(x => x.id === m.who); money.politics += v.grant; r.grant = v.grant;
      if (v.leak) fx(s, 'uk', 0.95, 3, 'leak'); if (v.ease) s.bailoutUntil = Math.min(s.bailoutUntil, s.turn + 1);
      c.say(v.tone, v.grant ? `${who.name} finds you ${cash(v.grant)}` : v.leak ? `${who.name} “despairs” of Leyland` : `${who.name} shows you the door`, v.grant ? 'It is not a subsidy. It is an “investment in confidence”.' : v.leak ? 'A source close to the Minister, namely the Minister, says so. UK sales fall 5% for a year.' : 'No money this time.');
    }
    // Managers settle everything that did not reach your desk
    r.managed = [];
    demanding(s).forEach(id => { const u = s.unions[id], rise = haggled(s, id); u.settle = rise; u.choice = rise <= theLine(s) ? 'accept' : 'refuse'; r.managed.push(id); });
  }

  root.BLDesk = { AREAS, start, open, act, choose, goodwill, newTrait, theLine, mourn, minister, plans, worth, hero, starName: (s) => s.desk.star && P.STARS.find(x => x.id === s.desk.star.id) };
})(typeof globalThis !== 'undefined' ? globalThis : this);

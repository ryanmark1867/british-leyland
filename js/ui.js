/* British Leyland — interface. Draws from state; every click goes through ACT. */
(function () {
  'use strict';
  const D = BLData, E = BLEngine, A = BLArt, K = BLDesk, SAVE = 'british-leyland-save';
  const $ = (q) => document.querySelector(q), dlg = $('#dlg');
  let s = null, rules = 'hard'; const folds = {};

  // --- formatting ---
  const money = (n) => { const a = Math.abs(n), sg = n < 0 ? '−' : '';
    return a >= 999.5e3 ? `${sg}£${a >= 99.95e6 ? Math.round(a / 1e6).toLocaleString('en-GB') : (a / 1e6).toFixed(1)}m` : a >= 1e3 ? `${sg}£${Math.round(a / 1e3)}K` : `${sg}£${Math.round(a)}`; };
  const signed = (n) => (n > 0 ? '+' : '') + money(n);
  const num = (n) => Math.round(n).toLocaleString('en-GB');
  const pct = (f) => (f * 100).toFixed(1) + '%';
  const CAT = { mass: 'Mass market', sports: 'Sports', luxury: 'Luxury' };
  const placeName = (id) => (E.FACTORY[id] || E.SUPPLIER[id] || E.SITE[id]).name;
  const verdict = (o) => o >= .8 ? 'Looks like a winner' : o >= .65 ? 'Promising' : o >= .55 ? 'Could go either way' : 'Worrying';
  const btn = (act, id, text, cls, extra) => `<button class="${cls || ''}" data-act="${act}" data-id="${id ?? ''}" ${extra || ''}>${text}</button>`;
  const range = (id) => { const f = E.forecast(s, id); return f.spread ? `${num(f.low)} to ${num(f.high)}` : num(f.mid); };
  const yearsOn = (m) => m.launched == null ? E.year(s.turn) - E.spec(m.id).since : Math.floor((s.turn - m.launched) / 2);
  const MARKET = { uk: 'UK', us: 'US', eu: 'European' };
  const pips = (n, sure) => `<span class="pips ${sure ? '' : 'cv'}" role="img" aria-label="${n} out of 5${sure ? '' : ', according to the CV'}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  const skills = (m) => { const k = E.seen(m); return `<span class="sk">Unions ${pips(k.unions, m.known)}</span><span class="sk">Production ${pips(k.line, m.known)}</span>`; };
  const remark = (m) => { const k = E.seen(m), u = k.unions, l = k.line;
    return u + l >= 8 ? 'Almost suspiciously good.' : u + l <= 3 ? 'Got the job through the golf club.' : u >= 4 ? 'The shop stewards buy the drinks.' : l >= 4 ? 'Runs a tidy line. Best kept away from people.'
      : u === 1 ? 'Once started a strike by saying good morning.' : l === 1 ? 'Has yet to locate the factory floor.' : 'Perfectly adequate, which counts as praise here.'; };
  const markets = (m) => 'UK' + (m.us ? ', US' : '') + (m.eu ? ', Europe' : '');

  function save() { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch (e) { /* private browsing: play on unsaved */ } }
  function load() { try { const x = JSON.parse(localStorage.getItem(SAVE)); return x && x.v === 2 ? E.tidy(x) : null; } catch (e) { return null; } }
  function toast(t) { const el = $('#toast'); el.textContent = t; el.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => { el.className = ''; }, 3500); }
  function open(html, cls) { dlg.className = cls || ''; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
  const close = () => dlg.open && dlg.close();

  // --- main screen ---
  function render() {
    const strip = $('.strip') || {}, scroll = { left: strip.scrollLeft || 0, top: strip.scrollTop || 0, tray: ($('.tray') || {}).scrollTop || 0 };
    const t = Math.min(s.turn, s.cfg.turns - 1), gov = E.government(t), left = E.pending(s).length;
    const last = s.history[s.history.length - 1], prev = s.history[s.history.length - 2];
    const delta = last ? last.cash - (prev ? prev.cash : s.cfg.startCash) : null;
    $('#app').innerHTML = `
      <header>
        <div class="brand">${A.plughole('logo')}<h1>British Leyland Boss</h1></div>
        <div class="date"><b>${E.label(t)}</b><span class="gov ${gov}">${gov} government</span></div>
        <div class="cash ${s.cash < 0 ? 'neg' : ''}"><b>${money(s.cash)}</b><span>${delta == null ? 'in the bank' : signed(delta) + ' last turn'}</span></div>
        <div class="tally"><b>${s.models.length}</b><span>cars in production</span></div>
        <div class="tally"><b>${s.projects.length}</b><span>in development</span></div>
        <div class="go">${s.over ? btn('ending', '', 'See the verdict', 'primary')
          : btn('end', '', left ? `${left} decision${left > 1 ? 's' : ''} to make` : `End ${E.label(t)}`, 'primary', left ? 'aria-disabled="true"' : '')}
          ${btn('menu', '', 'Menu', 'quiet')}</div>
      </header>
      <main>
        <section class="strip" tabindex="0" aria-label="Your cars">
          ${group('Ready to build', s.ready.map(readyCard))}
          ${group('In development', s.projects.slice().sort((a, b) => a.turnsLeft - b.turnsLeft).map(devCard))}
          ${group('In production', s.models.slice().sort((a, b) => (b.launched || -1) - (a.launched || -1)).map(modelCard))}
        </section>
        <section class="mapwrap">${BLMap.render(s)}
          <div class="mapbar">${btn('zoom', 'in', '+', '', 'aria-label="Zoom in"')}${btn('zoom', 'out', '−', '', 'aria-label="Zoom out"')}${btn('zoom', 'home', 'Factories')}${btn('zoom', 'all', 'All Britain')}</div>
          <div class="key"><span>${BLMap.mark('factory')}Factory</span><span>${BLMap.mark('supplier')}Supplier</span><span>${BLMap.mark('supplier', 'owned')}Supplier you own</span><span>${BLMap.mark('house')}Research</span><span><i class="k a"></i>On strike</span><span><i class="k r"></i>Railway</span><span><i class="k m"></i>Motorway</span><span><i class="k p"></i>Being built</span></div>
        </section>
        <section class="tray" aria-label="In-tray">${tray()}</section>
      </main>`;
    $('.strip').scrollLeft = scroll.left; $('.strip').scrollTop = scroll.top; $('.tray').scrollTop = scroll.tray;
    save();
  }
  const group = (title, cards) => cards.length ? `<h2>${title} <span>${cards.length}</span></h2>${cards.join('')}` : '';
  const cardTop = (id) => { const c = E.spec(id); return `${A.car(c)}<h3>${c.name}</h3><p class="mq">${A.badge(c.marque)} ${CAT[c.cat]}</p>`; };
  function modelCard(m) {
    const c = E.spec(m.id), y = yearsOn(m);
    return `<button class="cc" data-act="model" data-id="${m.id}">${cardTop(m.id)}
      <p>${y ? `${y} year${y > 1 ? 's' : ''} in production` : 'New this year'}</p><p>${num(m.total)} sold</p>
      <p class="${m.pays ? 'pos' : 'neg'}">${m.pays ? 'Makes money' : 'Loses money'}${s.turn < m.recallUntil ? ', recalled' : ''}</p></button>`;
  }
  const devCard = (p) => `<button class="cc dev" data-act="project" data-id="${p.id}">${cardTop(p.id)}<p>In development</p><p>Ready <b>${E.label(s.turn + p.turnsLeft)}</b></p></button>`;
  const readyCard = (r) => `<button class="cc ready" data-act="launch" data-id="${r.id}">${cardTop(r.id)}<p><b>Ready to build</b></p><p class="${r.pays ? 'pos' : 'neg'}">${r.pays ? 'Will make money' : 'Will lose money'}</p></button>`;

  // --- in-tray ---
  const flag = (done) => `<span class="flag">${done ? 'Decided' : 'Decide'}</span>`;
  function tray() {
    if (s.over) return `<div class="memo"><h2>The decade is over</h2><p>${s.over.won ? 'You leave a going concern.' : 'Mrs Thatcher has sent a car.'}</p>${btn('ending', '', 'See the verdict', 'primary')}</div>`;
    let h = '';
    h += s.desk.meeting ? meeting() : '';
    h += s.desk.papers.filter(p => p.type !== 'meeting').map(paper).join('') + ownMove();
    if (E.restricted(s)) h += `<div class="memo bad"><h2>Bailout terms until ${E.label(s.bailoutUntil)}</h2><p>Every pay demand is accepted for you, and no car may be retired.</p></div>`;
    s.notices.forEach(n => {
      if (n.type === 'forced') h += `<div class="memo bad"><h2>Minister settles at ${placeName(n.site)}</h2><p>A year without work was enough for Whitehall. You are paying ${pct(n.rise)} more.</p></div>`;
      if (n.type === 'rival') { const d = E.RIVAL[n.id], x = s.rivals.find(r => r.id === n.id); if (x) h += `<div class="memo bad"><h2>${d.maker} launches the ${d.car}</h2><p>It takes ${pct(x.take)} of your ${MARKET[d.market]} ${CAT[d.cat].toLowerCase()} sales until ${E.label(x.until)}. Cars you launched in the last 3 years lose half as much.</p></div>`; }
      if (n.type === 'poached') h += `<div class="memo bad"><h2>${n.by} poaches ${n.name}</h2><p>The deputy, ${s.managers[n.site].name}, is now running ${placeName(n.site)}.</p></div>`;
      if (n.type === 'launched') h += `<div class="memo"><h2>The ${E.spec(n.car).name} goes into production</h2><p>At ${placeName(n.site)}${n.old ? `, replacing the ${E.spec(n.old).name}` : ', on the empty line'}.</p></div>`;
      if (n.type === 'politics') h += `<div class="memo bad"><h2>Row with ${n.market === 'us' ? 'Washington' : 'Europe'}</h2><p>Your ${n.market === 'us' ? 'US' : 'European'} sales are down 20% for the year.</p></div>`;
    });
    s.ready.filter(r => r.pays).forEach(r => { h += `<div class="memo"><h2>The ${E.spec(r.id).name} is waiting for a line</h2><p>${E.restricted(s) ? 'Bailout terms stop you replacing anything yet.' : 'Everything you build now is worth more. You can still find it a home as your own move.'}</p></div>`; });
    const say = (x) => x.m === 'all' ? 'Sales' : `${MARKET[x.m]} sales`, FOR = { show: 'Motor Show', letters: 'Angry letters', facelift: 'Facelift', star: 'Celebrity', shame: 'The scandal', advert: 'Scandal advert', rubber: 'Rubber bumpers', smog: 'Smog rules', imports: 'Imports', network: 'European network', leak: 'The Minister’s leak', ford: 'Ford’s bad drawings', left: 'Left America' };
    const star = K.starName(s), fx = s.fx.slice().sort((a, b) => a.until - b.until);
    if (fx.length || star) h += fold('Publicity and trade', fx.length, `${star ? `<p>${star.name} is under contract until ${E.label(s.desk.star.until)}.</p>` : ''}<p>These move the sales of cars that make money.</p><table class="riv">${fx.map(x => `<tr><td><b>${FOR[x.tag] || 'Publicity'}</b><br>${say(x)}${x.id ? `, ${E.spec(x.id).name}` : ''}${x.cat ? `, ${CAT[x.cat].toLowerCase()} cars` : ''}</td><td class="${x.x < 1 ? 'neg' : 'pos'}">${x.x < 1 ? '−' : '+'}${Math.round(Math.abs(x.x - 1) * 100)}%<br><span class="at">${x.until > s.cfg.turns ? 'for good' : `to ${E.label(x.until)}`}</span></td></tr>`).join('')}</table>`);
    const others = Object.keys(s.unions).filter(id => s.unions[id].demand != null && !s.desk.papers.some(p => p.type === 'flash' && p.site === id));
    h += fold('Pay', others.length, `<p>${E.restricted(s) ? 'Bailout terms: every demand is met.' : `Your managers settle demands up to ${(K.theLine(s) * 100).toFixed(0)}% and refuse the rest. A good one talks the number down first.`}</p>${others.length ? `<table class="riv">${others.map(id => `<tr><td><b>${placeName(id)}</b><br>£${num(s.unions[id].pay)} a week now${s.unions[id].struck ? ', <span class="neg">out on strike</span>' : ''}</td><td>wants ${pct(E.netDemand(s.unions[id]))}</td></tr>`).join('')}</table>` : '<p>Nobody else is asking for a rise. Enjoy it.</p>'}`);
    if (s.managers) h += fold('Factory managers', '', D.FACTORIES.map(f => { const m = s.managers[f.id]; return `<div class="union staff">${BLFaces.staff(m.name)}<div class="in"><div class="mgr"><div><b>${m.name}</b><span class="at">${f.name}</span></div>${btn('manager', f.id, 'View', 'quiet', `aria-label="View ${m.name}, ${f.name}"`)}</div>${skills(m)}${trait(m)}</div></div>`; }).join(''));
    if (s.rivals) {
      const next = D.RIVALS.filter(r => r.turn > s.turn && r.turn <= s.turn + 2);
      h += fold('Rivals', s.rivals.length, `${s.rivals.length ? `<table class="riv">${s.rivals.map(x => { const d = E.RIVAL[x.id]; return `<tr><td><b>${d.maker} ${d.car}</b><br>${CAT[d.cat]}, ${MARKET[d.market]} sales</td><td class="neg">−${pct(x.take)}<br><span class="at">to ${E.label(x.until)}</span></td></tr>`; }).join('')}</table>` : '<p>Nobody has launched anything to worry you. Yet.</p>'}
        ${next.length ? `<p><b>Spotted testing:</b> ${next.map(r => `${r.maker} ${r.car} (${E.label(r.turn)})`).join(', ')}</p>` : ''}`);
    }
    return h;
  }
  const fold = (title, n, html) => `<details class="memo" data-fold="${title}" ${folds[title] ? 'open' : ''}><summary>${title}${n ? ` <span>${n}</span>` : ''}</summary>${html}</details>`;
  const trait = (m) => m.traitKnown && m.trait ? `<p class="at trait">${BLPapers.TRAITS[m.trait].name}</p>` : '';
  const tab = (area) => `<span class="tab a-${area}">${K.AREAS[area]}</span>`;
  const options = (p) => `<div class="opts">${p.opts.map(o => btn('choose', p.id, `${o.t}<small>${o.note}</small>`, p.choice === o.k ? 'sel' : '', `data-k="${o.k}" aria-pressed="${p.choice === o.k}" ${o.off ? 'disabled' : ''}`)).join('')}</div>`;
  function paper(p) {
    const pic = p.face ? BLFaces.face(p.face) : p.name ? BLFaces.staff(p.name, 'mid') : p.area === 'product' && p.car ? `<div class="mini">${A.car(E.spec(p.car))}</div>` : '';
    const who = p.who ? `<p class="ask">You ask: ${p.q}</p>${p.who.map((w, i) => `<div class="person staff">${BLFaces.staff(w.name)}<div class="in"><h3>${w.name}</h3><p class="says">${p.answers[i]}</p>${skills(w)}</div></div>`).join('')}<p class="at">The dots are what each CV claims.</p>` : '';
    const facts = p.facts ? `<dl class="facts">${p.facts.map(f => `<dt>${f[0]}</dt><dd>${f[1]}</dd>`).join('')}</dl>` : '';
    return `<article class="memo deskp ${p.choice ? 'done' : 'todo'}"><div class="top">${tab(p.area)}${flag(p.choice)}</div><h2>${p.title}</h2><div class="body">${pic}<p>${p.text}</p></div>${facts}${who}${options(p)}</article>`;
  }
  function meeting() {
    const m = s.desk.meeting, who = BLPapers.MINISTERS.find(x => x.id === m.who), ps = s.desk.papers.filter(p => p.type === 'meeting'), now = ps.find(p => !p.choice), n = ps.filter(p => p.choice).length;
    const mood = m.patience >= 8 ? 'Beaming' : m.patience >= 5 ? 'Civil' : m.patience >= 2 ? 'Looking at the clock' : 'Reaching for the telephone';
    return `<article class="memo deskp ministry ${now ? 'todo' : 'done'}"><div class="top">${tab('politics')}${flag(!now)}</div><h2>${m.bail ? 'Sent for after the bailout' : 'Summoned to the Ministry'}</h2>
      <div class="body">${BLFaces.face(m.who)}<div><b>${who.name}</b><p class="says">“${who.open}”</p></div></div>
      <div class="mood"><span>Patience: <b>${mood}</b></span><div class="bar" role="img" aria-label="${m.patience} out of 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < m.patience ? 'on' : ''}"></i>`).join('')}</div><span class="at">Half a bar gets you some money. Eight or more doubles it.</span></div>
      ${ps.filter(p => p.choice).map(p => `<div class="said"><p>“${p.title}”</p><p class="you">${p.opts.find(o => o.k === p.choice).t}.</p><p>“${p.reply}”</p></div>`).join('')}
      ${now ? `<p class="q"><b>Question ${n + 1} of 3.</b> “${now.title}”</p>${options(now)}` : `<p class="q"><b>${m.result.text}</b></p>`}</article>`;
  }
  function ownMove() {
    const d = s.desk, room = D.RESEARCH.find(x => E.vacancies(s, x.id) > 0);
    if (d.meeting) return `<div class="memo own"><h2>Your own move</h2><p>None this turn. The Ministry has taken up your whole day.</p></div>`;
    if (d.move) return `<div class="memo own"><h2>Your own move: made</h2><p>You ordered ${d.move}.</p></div>`;
    return `<div class="memo own"><h2>Your own move</h2><p>One thing a turn that nobody asked for. You can also leave it.</p><div class="row">${room ? btn('pick', room.id, 'Start a car') : ''}${s.models.some(m => !E.canRetire(s, m)) ? btn('dogs', '', 'Cancel a car') : ''}${s.managers ? btn('posts', '', 'Change a manager') : ''}</div></div>`;
  }
  const moved = () => s.over ? 'The decade is over.' : s.desk.meeting ? 'The Ministry has taken up your whole day.' : s.desk.move ? 'You have already made your own move this turn.' : '';
  function dogsDialog() {
    const list = s.models.filter(m => !E.canRetire(s, m)).sort((a, b) => K.worth(s, a) - K.worth(s, b));
    open(`${head('Which car should go?')}<p>These lose money on every one sold. The worst comes first. The public will write in about the Mini, the Minor and the Landcrab: UK sales fall 3% for a year.</p>${list.map(m => `<div class="dog"><div class="mini">${A.car(E.spec(m.id))}</div><div><b>${E.spec(m.id).name}</b><br>${E.FACTORY[m.factory].name}. Will lose about ${money(-K.worth(s, m))} a year</div>${btn('retire', m.id, 'Cancel it', 'danger')}</div>`).join('')}`);
  }
  function postsDialog() {
    open(`${head('Whose job is it?')}${D.FACTORIES.map(f => { const m = s.managers[f.id]; return `<div class="union staff">${BLFaces.staff(m.name)}<div class="in"><div class="mgr"><div><b>${m.name}</b><span class="at">${f.name}</span></div>${btn('manager', f.id, 'Replace', '', `aria-label="Replace ${m.name}, ${f.name}"`)}</div>${skills(m)}${trait(m)}</div></div>`; }).join('')}`);
  }
  function managerDialog(id) {
    const m = s.managers[id], f = E.FACTORY[id], why = moved(), can = !why;
    open(`${head(`Who runs ${f.name}?`)}<div class="person staff">${BLFaces.staff(m.name, 'mid')}<div class="in"><h3>${m.name}</h3><p>${remark(m)}</p>${skills(m)}${trait(m)}
        ${m.known ? '' : '<p class="at">Too new to judge: this is what the CV says.</p>'}${can ? `<div class="row">${btn('hire', '', 'Sack and promote the deputy', 'danger', `data-f="${id}"`)}</div>` : ''}</div></div>
      <p><b>Unions</b> lowers the chance of a strike when you refuse a demand. <b>Production</b> raises output and lowers the chance of a recall.</p>
      ${why ? `<p class="why">${why}</p>` : `<h3>Applicants this turn</h3><p>A CV can be one point out either way. You learn the truth after six months. Sacking costs ${money(s.cfg.managerPayoff)}.</p>
      ${s.applicants.map((a, i) => `<div class="person staff">${BLFaces.staff(a.name, 'mid')}<div class="in"><h3>${a.name}</h3><p>${remark(a)}</p>${skills(a)}<div class="row">${btn('hire', i, `Hire ${a.name}`, 'primary', `data-f="${id}"`)}</div></div></div>`).join('')}`}`, 'wide');
  }
  // --- dialogs ---
  const head = (t) => `<div class="dh">${A.plughole('sm')}<h2>${t}</h2>${btn('close', '', 'Close', 'quiet')}</div>`;
  function siteDialog(id) {
    if (E.SITE[id]) {
      const list = s.projects.filter(p => p.site === id), v = E.vacancies(s, id);
      return open(`${head(E.SITE[id].name)}<p>Research establishment, ${E.SITE[id].county}. The lake is lovely.</p>
        <div class="grid">${list.map(devCard).join('')}</div>${v && !moved() ? `<div class="row">${btn('pick', id, 'Start a project', 'primary')}</div>` : `<p>${v ? moved() : 'Both drawing offices are busy.'}</p>`}`, 'wide');
    }
    const u = s.unions[id];
    const facts = u ? `<dl><dt>Pay</dt><dd>£${num(u.pay)} a week</dd><dt>Running cost</dt><dd>${money(E.siteCost(s, id))} a turn</dd><dt>Perks</dt><dd>${Object.keys(u.benefits).filter(k => u.benefits[k]).map(k => D.BENEFITS[k].name).join(', ') || 'None'}</dd></dl>` : '';
    if (E.FACTORY[id]) {
      const f = E.FACTORY[id], sup = D.SUPPLIERS.filter(x => x.feeds === id).map(x => `${x.name} (${x.part})`).join(', ');
      return open(`${head(`${f.name}, ${f.town}`)}${facts}<p>Depends on ${sup}.</p>${s.managers ? `<div class="person staff">${BLFaces.staff(s.managers[id].name, 'mid')}<div class="in"><h3>${s.managers[id].name}, manager</h3>${skills(s.managers[id])}<div class="row">${btn('manager', id, moved() ? 'View' : 'Replace')}</div></div></div>` : ''}<div class="grid">${E.modelsAt(s, id).map(modelCard).join('')}</div>`, 'wide');
    }
    const x = E.SUPPLIER[id];
    open(`${head(x.name)}<p>Makes ${x.part === 'electrical' ? 'electrics' : x.part} for ${E.FACTORY[x.feeds].name}. ${s.suppliers[id].owned ? 'You own it, and its pay rounds.' : 'Independent. You can buy it when it strikes.'}</p>${facts}`);
  }
  function modelDialog(id) {
    const m = s.models.find(x => x.id === id); if (!m) return;
    const hit = ['uk', 'us', 'eu'].filter(k => (k === 'uk' || m[k]) && E.rivalTake(s, m, k) > 0).map(k => `${pct(E.rivalTake(s, m, k))} of ${MARKET[k]} sales`).join(', ');
    const c = E.spec(id), why = E.canRetire(s, m) || moved(), per = m.pays ? s.cfg.profitPerCar : -s.cfg.lossPerCar;
    open(`${head(c.name)}<div class="hero">${A.car(c)}</div><p>${A.badge(c.marque)} ${CAT[c.cat]}, built at ${E.FACTORY[m.factory].name}</p>
      <dl><dt>In production</dt><dd>${yearsOn(m)} years</dd><dt>Sold since 1970</dt><dd>${num(m.total)}</dd><dt>Sold last turn</dt><dd>${num(m.last)}</dd>
      <dt>This turn at full output</dt><dd>${num(E.salesFor(s, m, 1).all)}</dd><dt>Each car</dt><dd class="${m.pays ? 'pos' : 'neg'}">${m.pays ? 'makes' : 'loses'} ${money(Math.abs(per))}</dd><dt>Sold in</dt><dd>${markets(m)}</dd>${s.rivals ? `<dt>Rivals take</dt><dd>${hit || 'Nothing'}</dd>` : ''}</dl>
      <div class="row">${why ? `<p class="why">${why}</p>` : btn('retire', id, `Retire the ${c.name}`, 'danger')}</div>`);
  }
  function projectDialog(id) {
    const p = s.projects.find(x => x.id === id); if (!p) return;
    const c = E.spec(id);
    open(`${head(c.name)}<div class="hero">${A.car(c)}</div><p>${c.note}</p><dl><dt>At</dt><dd>${E.SITE[p.site].name}</dd><dt>Ready</dt><dd>${E.label(s.turn + p.turnsLeft)}</dd><dt>Sales forecast</dt><dd>${range(id)} a year</dd><dt>Cost</dt><dd>${money(E.projectCost(s, id, p.us, p.eu))} a turn</dd><dt>Profit?</dt><dd>${verdict(c.odds)}</dd><dt>For sale in</dt><dd>${markets(p)}</dd></dl>
      ${p.plan ? `<p>${p.plan.old ? `Due to replace the ${E.spec(p.plan.old).name} at ${placeName(p.plan.f)}.` : `Due to use the empty line at ${placeName(p.plan.f)}.`}</p>` : ''}<div class="row">${moved() ? `<p class="why">${moved()}</p>` : btn('cancel', id, 'Cancel the project', 'danger')}</div>`);
  }
  function pickDialog(site) {
    const list = E.availableProjects(s), later = D.PROJECTS.filter(p => p.from > s.turn).length;
    open(`${head(`New project at ${E.SITE[site].name}`)}<p>Tick the export markets before you start: US cars need rubber bumpers and smog kit (+20%), European ones the steering wheel moved and yellow headlights (+10%).</p>
      <p><b>${list.length} idea${list.length === 1 ? '' : 's'} on the table, ${later} more to come this decade.</b> There are no others, so keep some back for 1978 and 1979. When it is ready, a car that makes money takes an empty line or replaces your weakest one.</p>
      <div class="picks">${list.map(c => `<div class="pick">${A.car(c)}<div><h3>${c.name}</h3><p class="mq">${A.badge(c.marque)} ${CAT[c.cat]}</p><p>${c.note}${c.real ? '' : ' Never built in real life.'}</p>
        <dl><dt>Sales a year</dt><dd>${range(c.id)}</dd><dt>Cost a turn</dt><dd>${money(E.projectCost(s, c.id, false, false))}</dd><dt>Profit?</dt><dd>${verdict(c.odds)}</dd></dl>
        <div class="row">${s.desk.leftUS ? '' : `<label><input type="checkbox" id="us-${c.id}" checked> US</label>`}<label><input type="checkbox" id="eu-${c.id}" checked> Europe</label>${btn('start', c.id, 'Start work', 'primary', `data-site="${site}"`)}</div></div></div>`).join('') || '<p>The drawing boards are bare. New ideas arrive as the decade goes on.</p>'}</div>`, 'wide');
  }
  function launchDialog(id) {
    const r = s.ready.find(x => x.id === id); if (!r) return; const c = E.spec(id), locked = E.restricted(s) || !!moved();
    open(`${head(`Where will you build the ${c.name}?`)}<div class="hero">${A.car(c)}</div><p>Expected sales ${num(r.sales || s.cfg.newSales[c.cat])} a year, less any market you skipped. It will ${r.pays ? `make ${money(s.cfg.profitPerCar)}` : `lose ${money(s.cfg.lossPerCar)}`} a car.${locked ? ` ${moved() || 'Bailout terms stop you replacing a model this year.'}` : ''}</p>
      ${D.FACTORIES.map(f => { const line = E.modelsAt(s, f.id);
        return `<div class="fac"><h3>${f.name}</h3><div class="row">${line.map(m => btn('place', id, `Replace ${E.spec(m.id).name}<small>${num(E.annualDemand(s, m))} a year, ${m.pays ? 'makes' : 'loses'} money</small>`, '', `data-f="${f.id}" data-old="${m.id}" ${locked ? 'disabled' : ''}`)).join('')}${line.length < s.cfg.slotsPerFactory ? btn('place', id, 'Use the empty line', 'primary', `data-f="${f.id}" ${moved() ? 'disabled' : ''}`) : ''}</div></div>`; }).join('')}`, 'wide');
  }
  function reportDialog(r) {
    const name = (id) => E.spec(id).name, list = (a) => a.map(placeName).join(', '), it = [];
    if (r.bailout) it.push(['bad', `Government bails you out with ${money(r.bailout.amount)}`, `In return: every union demand accepted and no car retired for a year.${r.bailout.axed.length ? ` Cancelled “to save money”: ${r.bailout.axed.map(name).join(', ')}.` : ''}`]);
    (r.desk || []).forEach(x => it.push(x));
    if (r.strikes.length) it.push(['bad', `Out on strike: ${list(r.strikes)}`, 'No cars left the gates. Next time they will want more.']);
    if (r.shut) it.push(['bad', `${placeName(r.shut.factory)} shut for want of parts`, `${placeName(r.shut.supplier)} stayed out. The ${placeName(r.shut.factory)} union has taken note.`]);
    if (r.recalls.length) it.push(['bad', `Recalled: ${r.recalls.map(name).join(', ')}`, 'Sales down 20% for the next year.']);
    if (r.managerMove) it.push(['', `${r.managerMove.in} takes over at ${placeName(r.managerMove.factory)}`, `${r.managerMove.out} leaves to spend more time with the roses.`]);
    (r.revealed || []).forEach(id => { const m = s.managers[id]; if (!m || !m.known) return; const d = m.unions + m.line - m.cv.unions - m.cv.line;
      it.push([d < 0 ? 'bad' : d > 0 ? 'good' : '', `${m.name} ${d < 0 ? 'is not the manager the CV promised' : d > 0 ? 'is better than the CV let on' : 'is about as good as the CV said'}`, `At ${placeName(id)}: unions ${m.unions} out of 5, production ${m.line} out of 5.`]); });
    if (r.bought) it.push(['', `You now own ${placeName(r.bought)}`, 'Its union looks forward to meeting you.']);
    if (r.finished.length) it.push(['good', `Ready to build: ${r.finished.map(name).join(', ')}`, 'A car that makes money goes straight into production. Any other comes to your desk.']);
    if (r.refusedOk.length) it.push(['good', `Refused and got away with it: ${list(r.refusedOk)}`, 'Pay stays where it was.']);
    if (r.settled.length) it.push(['', `Pay settled: ${list(r.settled.map(x => x.site))}`, `Rises from ${pct(Math.min(...r.settled.map(x => x.rise)))} to ${pct(Math.max(...r.settled.map(x => x.rise)))}.`]);
    if (r.threeDay) it.push(['bad', 'The three-day week cost you 13% of output', 'Candles are extra.']);
    const best = r.sales.slice().sort((a, b) => b.cash - a.cash), M = r.money;
    const lines = [['Profitable cars', M.profits], ['Money-losing cars', M.losses], ['Factories and suppliers', M.sites], ['Development', M.development], ['Recalls', M.recalls], ['Suppliers bought', M.supplier], ['Managers', M.managers], ['Disputes', M.labour], ['Marketing', M.marketing], ['America and Europe', M.abroad], ['Ministry', M.politics], ['Bailout', M.bailout]].filter(x => x[1]);
    const news = it.map(i => `<article class="${i[0]}"><h3>${i[1]}</h3><p>${i[2]}</p></article>`).join('') || '<p>No strikes, no recalls, no news. Savour it.</p>';
    const accounts = `<table><caption>The accounts</caption>${lines.map(l => `<tr><td>${l[0]}</td><td>${signed(l[1])}</td></tr>`).join('')}<tr class="tot"><td>In the bank</td><td>${money(r.endCash)}</td></tr></table>
      <table><caption>${num(r.units.all)} cars sold</caption><tr><td>UK and Ireland</td><td>${num(r.units.uk)}</td></tr><tr><td>US</td><td>${num(r.units.us)}</td></tr><tr><td>Europe</td><td>${num(r.units.eu)}</td></tr>${r.units.lost ? `<tr class="neg"><td>Lost to rivals</td><td>${num(r.units.lost)}</td></tr>` : ''}</table>
      ${best.length ? `<p class="small">Best earner: ${name(best[0].id)}, ${signed(best[0].cash)}. Worst: ${name(best[best.length - 1].id)}, ${signed(best[best.length - 1].cash)}.</p>` : ''}`;
    open(`${BLPress.front(r, { place: placeName, car: name, money, art: (id) => A.car(E.spec(id)) }, news, accounts)}
      <div class="row startbar">${btn(s.over ? 'ending' : 'close', '', s.over ? 'See the verdict' : `On to ${E.label(s.turn)}`, 'primary')}</div>`, 'wide news');
    BLPress.fit(dlg.querySelector('.paper'));
  }
  function endingDialog() {
    const o = s.over, val = (t, n) => t.money ? money(n) : num(n);
    open(`<div class="end ${o.won ? 'won' : 'lost'}">${A.plughole('big', o.won ? '#1c3f8b' : '#7d8288')}<h2>${o.won ? 'British Leyland lives' : 'Down the plughole'}</h2>
      <p>${o.won ? 'Mrs Thatcher reads your accounts twice, looking for the trick. There is a stable of cars people want and more on the way. The 1980s are yours.' : 'Mrs Thatcher closes the folder. The factories will make nice retail parks.'}</p>
      <table>${o.tests.map(t => `<tr class="${t.ok ? 'pos' : 'neg'}"><td>${t.ok ? 'Passed' : 'Failed'}</td><td>${t.name}</td><td>${val(t, t.got)}</td><td>${t.max ? 'no more than' : 'needed'} ${val(t, t.need)}</td></tr>`).join('')}</table>
      <p>${o.passed} of 5 passed. You needed ${s.cfg.win.passes}.</p><div class="row">${btn('intro', '', 'Play again', 'primary')}${btn('close', '', 'Look around', 'quiet')}</div></div>`, 'wide');
  }
  function intro() {
    const saved = load(), w = D.CONFIG.win;
    open(`<div class="intro"><div class="ttl">${A.plughole('big')}<h1>British Leyland Boss</h1></div><p class="lead">It is January 1970 and you are the new chairman. Congratulations, and sorry.</p>
      <p>You have £50 million, seven factories, 21 cars and a great many shop stewards. Each turn brings five decisions at most: cars, unions, managers, Ministers, and the odd American celebrity. In twenty turns Mrs Thatcher arrives with an axe. Pass ${w.passes} of these 5 tests and she puts it away:</p>
      <ul><li>£${w.cash / 1e6}m in the bank</li><li>${w.models} profitable cars in production</li><li>${w.modern} of them launched in the last 3 years</li><li>${w.pipeline} new designs on the way</li><li>No more than ${w.bailouts} government bailout</li></ul>
      <fieldset><legend>Difficulty</legend>${Object.keys(D.RULESETS).map(k => `<label class="perk"><input type="radio" name="rules" data-act="rules" data-id="${k}" ${k === rules ? 'checked' : ''}><span><b>${D.RULESETS[k].name}</b><br>${D.RULESETS[k].blurb}</span></label>`).join('')}</fieldset>
      <div class="row startbar">${saved && !saved.over ? btn('resume', '', `Resume ${E.label(saved.turn)}`, 'primary') : ''}${btn('new', '', 'Start in 1970', saved && !saved.over ? '' : 'primary')}</div></div>`);
  }

  // --- actions ---
  const ACT = {
    close, intro, ending: endingDialog, site: (id) => siteDialog(id), model: (id) => modelDialog(id), project: (id) => projectDialog(id),
    pick: (id) => pickDialog(id), launch: (id) => launchDialog(id), dogs: dogsDialog, posts: postsDialog,
    zoom(how) { if (how === 'in') BLMap.zoom(.7); else if (how === 'out') BLMap.zoom(1 / .7); else BLMap.show(how); }, menu: intro, rules(id) { rules = id; },
    new() { s = E.newGame(null, D.RULESETS[rules].set); close(); render(); },
    resume() { s = load(); close(); render(); },
    choose(id, el) { K.choose(s, +id, el.dataset.k); render(); },
    start(id, el) { E.startProject(s, id, el.dataset.site, { us: !!($(`#us-${id}`) || {}).checked, eu: $(`#eu-${id}`).checked }); close(); render(); toast(`Work begins on the ${E.spec(id).name}.`); },
    cancel(id) { E.cancelProject(s, id); close(); render(); toast(`${E.spec(id).name} cancelled.`); },
    place(id, el) { E.launch(s, id, el.dataset.f, el.dataset.old || null); close(); render(); toast(`${E.spec(id).name} goes into production at ${placeName(el.dataset.f)}.`); },
    manager: (id) => managerDialog(id),
    hire(i, el) { E.changeManager(s, el.dataset.f, i === '' ? null : +i); close(); render(); toast(`${s.managerMove.in} takes over at ${placeName(el.dataset.f)}.`); },
    retire(id) { E.retire(s, id); close(); render(); toast(`The ${E.spec(id).name} is no more.`); },
    end() { if (E.pending(s).length) { const next = $('.todo'); if (next) next.scrollIntoView({ behavior: 'smooth', block: 'center' }); toast('Something in your in-tray still needs an answer.'); return; } const r = E.endTurn(s); render(); $('.tray').scrollTop = 0; reportDialog(r); }
  };
  function fire(e) {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    if (el.tagName === 'INPUT' && e.type === 'click') return; // inputs fire on change
    try { ACT[el.dataset.act](el.dataset.id, el); } catch (err) { console.error(err); toast(err.message); }
  }
  document.addEventListener('click', fire);
  document.addEventListener('change', fire);
  document.addEventListener('toggle', e => { const f = e.target.dataset && e.target.dataset.fold; if (f) folds[f] = e.target.open; }, true);
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g.site')) { e.preventDefault(); fire(e); } });
  dlg.addEventListener('cancel', e => { if (!s) e.preventDefault(); });

  BLMap.attach($('#app'));
  const kept = load(); // draw something behind the title card without touching the save
  s = kept || E.newGame(1, D.RULESETS.hard.set);
  if (kept) render(); else { render(); try { localStorage.removeItem(SAVE); } catch (e) {} }
  intro();
})();

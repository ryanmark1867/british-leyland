/* British Leyland — the map, drawn like the London Underground's: right angles, 45 degrees and no apology to geography.
 * Site positions (x, y) are in data.js on the same grid. Scroll, drag, pinch or use the buttons to move about. */
(function (root) {
  'use strict';
  const D = root.BLData, E = root.BLEngine;
  const HOME = { x: 2, y: 42, w: 776, h: 644 }, ALL = { x: -300, y: -1040, w: 1200, h: 2150 };
  const GB = 'M-190,930 L-190,880 L-150,840 V790 L-80,720 V655 L-40,615 H60 L90,585 H150 L165,570 L145,550 H60 L30,560 H-60 L-100,520 H-220 L-260,480 V440 L-230,410 H-160 L-90,340 V260 L-120,230 H-240 L-180,170 L-220,130 L-180,90 L-130,110 H60 L80,90 V30 L90,20 V-80 L130,-120 V-220 L210,-300 L170,-340 H60 V-400 L100,-440 L20,-520 V-600 L60,-640 V-850 L130,-920 H310 V-840 L230,-760 H370 L430,-700 V-600 L330,-500 H420 L460,-460 V-410 L530,-340 V-250 L640,-140 V-60 L600,-20 H650 L690,20 V110 L640,160 V185 H680 L700,165 H800 L860,225 V420 L800,480 V510 L760,550 H690 L680,560 L690,570 H760 L810,620 V670 L760,720 H700 L670,750 H560 L540,730 H330 L300,760 H190 L160,790 H110 L60,840 H-20 L-90,910 V940 L-120,970Z';
  // Railways: always running, and all drawn alike (a dark line with pale sleepers).
  const RAIL = [
    [[620, 560], [430, 370], [430, 340], [390, 300], [320, 300], [110, 90]],
    [[170, 150], [170, -230], [240, -300], [240, -470]],
    [[620, 560], [620, 400], [460, 240], [460, 130], [400, 70], [400, -60]],
    [[620, 560], [580, 600], [150, 600], [-140, 890]],
    [[170, 600], [80, 510], [-60, 510]],
    [[320, 300], [250, 370], [250, 600]],
    [[250, 370], [150, 270], [150, 130]],
    [[500, 600], [420, 520], [420, 460], [350, 390], [350, 330], [320, 300]],
    [[620, 560], [720, 460], [720, 250], [780, 190]],
    [[620, 400], [560, 340], [560, -60], [480, -140], [480, -380], [390, -470], [240, -470]]
  ];
  // Motorways, with the turn by which each stretch is open (0 = 1H 1970). Dates and routes are approximate.
  // They run beside a railway where one goes the same way: side = pixels to the left (-) or right (+) of it.
  const ROADS = [
    ['M1', 0, [[620, 560], [620, 400], [460, 240], [460, 130], [400, 70], [400, -60]], -7, [540, 320]],
    ['M6', 0, [[230, 210], [170, 150], [170, -60]], -7, [170, 60]],
    ['M6', 4, [[430, 340], [390, 300], [320, 300], [230, 210]], 7],
    ['M5', 0, [[320, 300], [250, 370], [250, 440]], 7, [250, 425]],
    ['M5', 3, [[250, 440], [250, 600]], 7],
    ['M5', 14, [[250, 600], [150, 600], [60, 690], [-20, 770]], 7],
    ['M4', 0, [[620, 560], [580, 600], [545, 600]], -7, [590, 590]],
    ['M4', 4, [[545, 600], [170, 600], [80, 510], [0, 510]], -7],
    ['M3', 5, [[620, 560], [620, 610], [560, 670]], 0, [620, 625]],
    ['M40', 8, [[560, 500], [460, 500], [420, 460]], 0, [495, 500]],
    ['M62', 13, [[110, 90], [160, 40], [480, 40]], 0, [290, 40]],
    ['M11', 19, [[620, 560], [720, 460], [720, 360]], 7, [720, 420]]
  ];
  const TOWNS = [['London', 620, 560, 'r'], ['Bristol', 170, 600, 'b'], ['Leeds', 400, -60, 'l'], ['Glasgow', 240, -470, 'l'], ['Edinburgh', 390, -470, 'r'], ['Newcastle', 480, -300, 'l'], ['York', 560, -60, 'r'], ['Penzance', -140, 890, 'r'], ['Swansea', -60, 510, 't']];

  // Shift a line sideways by d, keeping the corners square, so that two can share a route.
  function beside(p, d) {
    if (!d) return p;
    const n = p.slice(1).map((b, i) => { const a = p[i], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [-y / l * d, x / l * d]; });
    return p.map((q, i) => { const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], k = 2 * d * d / ((a[0] + b[0]) ** 2 + (a[1] + b[1]) ** 2); return [q[0] + (a[0] + b[0]) * k, q[1] + (a[1] + b[1]) * k]; });
  }
  const far = () => (view.w > 1050 ? 'far' : ''); // too small to read: bigger names, less detail
  const path = (p) => 'M' + p.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('L');
  // Supply routes bend once, like everything else here.
  const link = (a, b) => { const x = b.x - a.x, y = b.y - a.y, m = Math.min(Math.abs(x), Math.abs(y)); return `M${a.x},${a.y}l${Math.sign(x) * m},${Math.sign(y) * m}L${b.x},${b.y}`; };
  const LABEL = { l: [-1, 0, 'end'], r: [1, 0, 'start'], t: [0, -1, 'middle'], b: [0, 1, 'middle'], bl: [-.8, .9, 'end'], br: [.8, .9, 'start'], tr: [.8, -1, 'start'] };
  function label(name, sub, side, r) {
    const [dx, dy, anchor] = LABEL[side], x = dx * (r + 6), y = dy * (r + 9) + 4 - (sub ? (dy < 0 ? 12 : dy ? 0 : 5) : 0);
    return `<text x="${x}" y="${y}" text-anchor="${anchor}"><tspan class="nm">${name}</tspan>${sub ? `<tspan class="sb" x="${x}" dy="13">${sub}</tspan>` : ''}</text>`;
  }
  // Each kind of site has its own outline as well as its own colour: square works, round supplier, diamond house.
  const MARK = {
    factory: [21, '<rect class="stop" x="-20" y="-20" width="40" height="40" rx="6"/><path class="ic" d="M-14,12 V-1 L-6,-7 V-1 L2,-7 V-1 H5 L6,-14 H11 L12,-1 H14 V12Z"/>'],
    supplier: [14, '<circle class="stop" r="14"/><path class="ic" fill-rule="evenodd" d="M-2,-9.5 H2 L2.6,-6.9 L4.6,-6 L6.9,-7.4 L9.5,-4.6 L7.4,-2.2 L8,0 L7.4,2.2 L9.5,4.6 L6.9,7.4 L4.6,6 L2.6,6.9 L2,9.5 H-2 L-2.6,6.9 L-4.6,6 L-6.9,7.4 L-9.5,4.6 L-7.4,2.2 L-8,0 L-7.4,-2.2 L-9.5,-4.6 L-6.9,-7.4 L-4.6,-6 L-2.6,-6.9Z M3.2,0 A3.2,3.2 0 1 0 -3.2,0 A3.2,3.2 0 1 0 3.2,0Z"/>'],
    house: [24, '<path class="stop" d="M0,-27 L27,0 L0,27 L-27,0Z" stroke-linejoin="round"/><path class="ic" d="M-5,-14 H5 V-11 H3.5 V-4 L11,9 Q12,12 9,12 H-9 Q-12,12 -11,9 L-3.5,-4 V-11 H-5Z"/>']
  };
  const mark = (kind, cls) => `<svg class="mk" viewBox="${kind === 'supplier' ? '-20 -20 40 40' : '-29 -29 58 58'}" aria-hidden="true"><g class="site ${kind} ${cls || ''}">${MARK[kind][1]}</g></svg>`; // for the key
  function site(kind, x, cls, sub) {
    const [r, art] = MARK[kind];
    return `<g class="site ${kind} ${cls}" data-act="site" data-id="${x.id}" tabindex="0" role="button" aria-label="${x.name}${sub ? ', ' + sub : ''}" transform="translate(${x.x},${x.y})">` +
      `${art}${label(x.name, sub, x.side, r)}</g>`;
  }
  function render(s) {
    const strike = (id) => s.unions[id] && s.unions[id].struck > 0, t = Math.min(s.turn, 19), out = s.supplierStrike && s.supplierStrike.id;
    const open = ROADS.filter(r => r[1] <= t), plan = ROADS.filter(r => r[1] > t), shown = {};
    const line = (r) => path(beside(r[2], r[3]));
    const shields = open.concat(plan).filter(r => r[4] && !shown[r[0]] && (shown[r[0]] = 1)).map(r =>
      `<g class="shield ${r[1] > t ? 'soon' : ''}" transform="translate(${r[4][0]},${r[4][1]})"><rect x="-14" y="-8" width="28" height="16" rx="3"/><text y="4.2" text-anchor="middle">${r[0]}</text></g>`).join('');
    const v = view;
    return `<svg id="map" class="${far()}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" preserveAspectRatio="xMidYMid meet" aria-label="Map of the factories, drawn like the London Underground map">` +
      `<path d="${GB}" class="coast"/><path d="${GB}" class="land"/>` +
      `<path class="rail" d="${RAIL.map(path).join('')}"/><path class="ties" d="${RAIL.map(path).join('')}"/>` +
      `<path class="plan" d="${plan.map(line).join('')}"/><path class="mway" d="${open.map(line).join('')}"/><path class="mwayc" d="${open.map(line).join('')}"/>${shields}` +
      D.SUPPLIERS.map(x => ['case', ''].map(k => `<path class="link ${k} ${out === x.id ? 'cut' : ''}" data-from="${x.id}" data-to="${x.feeds}" d="${link(x, E.FACTORY[x.feeds])}"/>`).join('')).join('') +
      TOWNS.map(x => `<g class="town" transform="translate(${x[1]},${x[2]})"><circle r="8"/>${label(x[0], '', x[3], 8)}</g>`).join('') +
      D.SUPPLIERS.map(x => site('supplier', x, (s.suppliers[x.id].owned ? 'owned ' : '') + (out === x.id || strike(x.id) ? 'alert' : ''), '')).join('') +
      D.RESEARCH.map(x => site('house', x, '', `${s.projects.filter(p => p.site === x.id).length} of ${s.cfg.sitesCapacity} projects`)).join('') +
      D.FACTORIES.map(x => site('factory', x, strike(x.id) ? 'alert' : '', strike(x.id) ? 'ON STRIKE' : `${E.modelsAt(s, x.id).length} of ${s.cfg.slotsPerFactory} models`)).join('') + `</svg>`;
  }

  // --- moving about: the view survives redraws ---
  let view = { ...HOME }, dragged = false;
  const el = () => root.document.getElementById('map');
  function set(v) {
    const w = Math.max(200, Math.min(ALL.w * 1.1, v.w)), h = v.h * w / v.w, mid = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
    const cx = mid(v.x + v.w / 2, ALL.x + 150, ALL.x + ALL.w - 150), cy = mid(v.y + v.h / 2, ALL.y + 150, ALL.y + ALL.h - 150);
    view = { x: cx - w / 2, y: cy - h / 2, w, h };
    apply();
  }
  function apply() { const m = el(); m.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`); m.setAttribute('class', far()); }
  function at(px, py) { const m = el().getScreenCTM().inverse(); return [m.a * px + m.e, m.d * py + m.f]; }
  function zoom(k, px, py) { // k < 1 zooms in; the point under the cursor stays put
    k = Math.max(200 / view.w, Math.min(ALL.w * 1.1 / view.w, k));
    const [x, y] = px == null ? [view.x + view.w / 2, view.y + view.h / 2] : at(px, py);
    set({ x: x - (x - view.x) * k, y: y - (y - view.y) * k, w: view.w * k, h: view.h * k });
  }
  const show = (which) => { view = { ...(which === 'all' ? ALL : HOME) }; apply(); };
  function attach(app) { // listens on the app, which outlives each redraw of the map
    const on = (e) => e.target.closest && e.target.closest('#map'), pts = new Map();
    let from = null;
    app.addEventListener('wheel', e => { if (!on(e)) return; e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 30 : 1); zoom(Math.exp(Math.max(-120, Math.min(120, d)) * .0018), e.clientX, e.clientY); }, { passive: false });
    app.addEventListener('pointerdown', e => { if (!on(e) || (e.pointerType === 'mouse' && e.button)) return; if (!pts.size) dragged = false; pts.set(e.pointerId, [e.clientX, e.clientY]); from = [e.clientX, e.clientY]; });
    root.addEventListener('pointermove', e => {
      const was = pts.get(e.pointerId); if (!was || !el()) return;
      const now = [e.clientX, e.clientY];
      if (pts.size === 2) {
        const other = [...pts].find(p => p[0] !== e.pointerId)[1], gap = (a) => Math.hypot(a[0] - other[0], a[1] - other[1]);
        dragged = true; zoom(gap(was) / Math.max(1, gap(now)), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
      } else if (!dragged && Math.hypot(now[0] - from[0], now[1] - from[1]) < 5) return;
      dragged = true;
      const a = at(...was), b = at(...now), k = pts.size === 2 ? .5 : 1;
      set({ ...view, x: view.x - (b[0] - a[0]) * k, y: view.y - (b[1] - a[1]) * k });
      pts.set(e.pointerId, now);
    });
    ['pointerup', 'pointercancel'].forEach(n => root.addEventListener(n, e => pts.delete(e.pointerId)));
    app.addEventListener('click', e => { if (dragged && on(e)) { e.stopPropagation(); dragged = false; } }, true); // a drag is not a click
    const hint = (e, lit) => { const g = e.target.closest && e.target.closest('g.site'); if (g) app.querySelectorAll('.link').forEach(l => { if (l.dataset.from === g.dataset.id || l.dataset.to === g.dataset.id) l.classList.toggle('lit', lit); }); };
    app.addEventListener('mouseover', e => hint(e, true)); app.addEventListener('mouseout', e => hint(e, false));
    app.addEventListener('focusin', e => hint(e, true)); app.addEventListener('focusout', e => hint(e, false));
  }
  root.BLMap = { render, mark, zoom, show, attach };
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* British Leyland — vector artwork: the plughole, marque badges and side-profile cars.
 * To swap a drawing for a photograph, set `photo: 'img/mini.jpg'` on the model in data.js. */
(function (root) {
  'use strict';
  const D = root.BLData;
  const BLADE = 'M8,-75 Q36,-91 65,-92 Q111,-54 114,4 Q75,-58 8,-75Z';
  function plughole(cls, color) {
    const c = color || '#1c3f8b';
    return `<svg class="plug ${cls || ''}" viewBox="-140 -140 280 280" aria-hidden="true"><circle r="138" fill="${c}"/>` +
      `<g class="blades">` + [0, 90, 180, 270].map(a => `<path d="${BLADE}" fill="#fff" transform="rotate(${a})"/>`).join('') + `</g>` +
      `<circle r="62" fill="#fff"/><path fill="${c}" d="M-27,-41 H15 L14,-34 Q6,-33 4,-27 L-5,19 H14 Q28,18 34,-3 H43 L36,32 H-42 L-41,26 Q-33,24 -31,17 L-20,-27 Q-19,-33 -28,-35Z"/></svg>`;
  }
  function badge(marque) {
    const m = D.MARQUES[marque];
    return `<span class="badge" style="--mq:${m.color}">${m.name}</span>`;
  }

  // Line drawings from cars.js, all to the same scale on a 520 x 204 cm canvas, nose to the left.
  const INK = '#1a2132';
  function wheel(c, x, i, id) {
    const y = c.r, r = c.r, rim = r * .66, ring = (n, len, w) => Array.from({ length: n }, (_, k) => { const a = 2 * Math.PI * k / n;
      return `M${(x + Math.cos(a) * r * .16).toFixed(1)},${(y + Math.sin(a) * r * .16).toFixed(1)}L${(x + Math.cos(a) * len).toFixed(1)},${(y + Math.sin(a) * len).toFixed(1)}`; }).join('');
    const face = {
      h: `<circle cx="${x}" cy="${y}" r="${r * .44}" fill="#f3f5f6" stroke="${INK}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="${r * .14}" fill="#b9c0c6"/>`,
      s: `<circle cx="${x}" cy="${y}" r="${r * .43}" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="4 5"/><circle cx="${x}" cy="${y}" r="${r * .22}" fill="#f3f5f6" stroke="${INK}" stroke-width="1.2"/>`,
      w: `<path d="${ring(20, rim)}" stroke="${INK}" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="${r * .15}" fill="#f3f5f6" stroke="${INK}"/>`,
      r: `<path d="${ring(5, rim * .9)}" stroke="${INK}" stroke-width="6"/><circle cx="${x}" cy="${y}" r="${r * .22}" fill="#f3f5f6" stroke="${INK}"/>`,
      a: `<path d="${ring(8, rim * .92)}" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r * .16}" fill="#f3f5f6" stroke="${INK}"/>`
    }[c.s];
    const top = (c.top || [])[i] || 199;
    return `<clipPath id="${id}w${i}"><path d="M${x - 60},-4H${x + 60}V${top}H${x - 60}Z"/></clipPath><g clip-path="url(#${id}w${i})">` +
      `<g clip-path="url(#${id})"><circle cx="${x}" cy="${y + 1}" r="${r + 3.5}" fill="#11151f"/></g>` +
      `<circle cx="${x}" cy="${y}" r="${r - .5}" fill="#565d69" stroke="${INK}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="${rim}" fill="#cfd5d9" stroke="${INK}" stroke-width="1.2"/>${face}</g>` +
      (top < r * 2 + 5 ? `<path d="M${x - Math.sqrt((r + 3.5) ** 2 - (top - y - 1) ** 2)},${top}H${x + Math.sqrt((r + 3.5) ** 2 - (top - y - 1) ** 2)}" stroke="${INK}" stroke-width="2"/>` : '');
  }
  let uid = 0; // clip paths need ids unique to each copy of a drawing
  function car(m, cls) {
    if (m.photo) return `<img class="car ${cls || ''}" src="${m.photo}" alt="${m.name}">`;
    const c = root.BLCars[m.id], id = `c${++uid}`, [bh, bk, rh = bh, bw = 34] = c.p, [fx, fy, frx, fry] = c.f, [tx, ty, tw, th] = c.t;
    const dark = parseInt(m.paint.slice(1, 3), 16) * .3 + parseInt(m.paint.slice(3, 5), 16) * .59 + parseInt(m.paint.slice(5, 7), 16) * .11 < 82;
    const metal = bk === 'k' ? '#2a2e36' : '#eef1f3';
    const bumper = bk === 'n' ? '' : `<path d="M${bw},${bh} H8 Q1,${bh} 1,${bh + 5} Q1,${bh + 10} 8,${bh + 10} H${bw}Z M${c.L - bw},${rh} H${c.L - 8} Q${c.L - 1},${rh} ${c.L - 1},${rh + 5} Q${c.L - 1},${rh + 10} ${c.L - 8},${rh + 10} H${c.L - bw}Z" fill="${metal}" stroke="${INK}" stroke-width="1.6"/>`;
    const lamp = (x) => `<ellipse cx="${x}" cy="${fy}" rx="${frx}" ry="${fry}" fill="#fffbe8" stroke="${INK}" stroke-width="1.6"/>`;
    return `<svg class="car ${cls || ''}" viewBox="0 0 520 204" role="img" aria-label="${m.name}, side view" fill="none" stroke-linejoin="round" stroke-linecap="round">` +
      `<g transform="translate(${(520 - c.L) / 2},200) scale(1,-1)"><clipPath id="${id}"><path d="${c.b}"/></clipPath>` +
      `<path d="M-6,0H${c.L + 6}" stroke="${INK}" stroke-width="1.6" opacity=".45"/>` +
      `<path d="${c.b}" fill="${m.paint}"/>${c.v ? `<path d="${c.v}" fill="#f1ecdc"/>` : ''}` +
      `<g clip-path="url(#${id})"><path d="M0,0H520V38H0Z" fill="#000" opacity=".18"/></g>` +
      (c.k ? `<path d="${c.k}" fill="#2a2e36" stroke="${INK}" stroke-width="1.6"/>` : '') +
      `<path d="${c.g}" fill="#dbe7ea" stroke="${INK}" stroke-width="2"/>` +
      `<path d="${c.l}" stroke="${dark ? '#fff' : INK}" stroke-width="1.7" opacity="${dark ? .5 : .85}"/><path d="${c.b}" stroke="${INK}" stroke-width="3.2"/>` +
      `<path d="M${tx},${ty}h${tw}v${th}h${-tw}Z" fill="#c8281e" stroke="${INK}" stroke-width="1.2"/>` +
      (frx ? (c.quad ? lamp(fx + frx * 2.2) : '') + lamp(fx) : '') + bumper + c.w.map((x, i) => wheel(c, x, i, id)).join('') + `</g></svg>`;
  }
  root.BLArt = { plughole, badge, car };
})(typeof globalThis !== 'undefined' ? globalThis : this);

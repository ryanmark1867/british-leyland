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

  // Each body faces left on a 200 x 70 canvas; ground is y=60. b=body, g=glass, w=[front,rear] wheel x, r=wheel radius.
  const BODY = {
    mini:      { w: [54, 143], r: 9,  b: 'M34,50 L34,38 Q35,33 46,32 L68,30 L82,14 Q84,12 90,12 L146,12 Q152,12 155,18 L161,34 Q164,40 163,50Z', g: 'M75,30 L87,16 H110 V30Z M114,16 H143 Q147,16 149,20 L153,30 H114Z' },
    small:     { w: [46, 148], r: 10, b: 'M24,50 L24,38 Q26,33 40,32 L66,30 L82,14 Q85,12 92,12 L138,12 Q145,12 150,18 L160,29 L174,32 Q178,36 177,50Z', g: 'M74,30 L87,16 H110 V30Z M114,16 H136 Q141,16 144,20 L152,30 H114Z' },
    minor:     { w: [50, 146], r: 10, b: 'M26,50 Q24,34 42,31 Q58,27 70,29 L82,14 Q88,9 104,9 Q130,9 144,22 Q152,29 166,32 Q180,37 178,50Z', g: 'M77,28 L86,16 Q92,13 107,13 V28Z M111,13 Q128,14 138,28 H111Z' },
    fin:       { w: [44, 150], r: 10, b: 'M18,50 L18,36 Q20,31 34,31 L68,30 L84,13 H132 L148,29 L184,26 L181,38 L184,50Z', g: 'M75,29 L87,16 H107 V29Z M111,16 H130 L142,29 H111Z' },
    saloon:    { w: [42, 150], r: 10, b: 'M16,50 L15,36 Q17,31 32,31 L68,29 L86,13 Q88,12 94,12 H132 Q138,12 142,16 L156,29 L182,31 Q187,34 186,50Z', g: 'M76,29 L90,16 H110 V29Z M114,16 H132 Q136,16 138,18 L148,29 H114Z' },
    lowsaloon: { w: [42, 152], r: 11, b: 'M10,49 L11,37 Q14,32 30,32 Q56,28 74,29 L94,16 Q98,14 106,14 H132 Q142,15 152,24 L162,30 Q184,32 192,38 L190,49Z', g: 'M82,29 L98,18 H114 V29Z M118,18 H132 Q140,19 148,29 H118Z' },
    bigsaloon: { w: [42, 154], r: 11, b: 'M10,50 L10,34 Q12,29 30,28 L68,27 L84,11 Q88,9 96,9 H138 Q146,10 152,18 L160,27 L186,29 Q193,33 191,50Z', g: 'M75,26 L88,13 H111 V26Z M115,13 H137 Q143,14 146,19 L151,26 H115Z' },
    hatch:     { w: [44, 150], r: 10, b: 'M22,50 L21,36 Q23,32 38,31 L64,29 L82,13 Q85,11 92,11 H140 Q147,11 152,17 L170,32 Q175,37 174,50Z', g: 'M72,29 L87,15 H107 V29Z M111,15 H134 V29 H111Z M138,15 Q143,15 147,19 L156,29 H138Z' },
    allegro:   { w: [46, 148], r: 10, b: 'M24,50 Q21,38 28,34 Q44,30 66,29 L84,14 Q90,11 102,11 H128 Q142,12 154,25 Q172,31 175,38 Q177,45 175,50Z', g: 'M74,29 L88,16 Q92,15 108,15 V29Z M112,15 H128 Q138,16 147,29 H112Z' },
    fastback:  { w: [42, 154], r: 11, b: 'M12,48 L14,38 Q28,33 66,31 L90,14 Q95,12 104,12 H122 Q134,13 150,21 L184,31 Q190,34 188,48Z', g: 'M75,31 L93,16 H112 V30Z M116,16 H124 Q136,17 148,24 L158,30 H116Z' },
    wedgesaloon:{ w: [44, 152], r: 10, b: 'M12,46 L14,40 L66,30 L88,12 Q91,11 98,11 H134 L160,24 L182,25 Q186,28 185,50 H16Z', g: 'M75,29 L91,14 H110 V28Z M114,14 H132 L150,25 L148,27 H114Z' },
    wedge:     { w: [48, 150], r: 10, b: 'M16,46 L18,42 L72,31 L94,17 H128 L138,28 L178,27 Q182,30 181,49 H20Z', g: 'M81,30 L97,19 H124 V29Z' },
    coupe:     { w: [46, 152], r: 10, b: 'M16,49 L17,37 Q26,33 74,31 L92,16 Q96,14 104,14 H120 Q136,16 156,30 L180,33 Q184,37 182,49Z', g: 'M82,31 L96,18 H114 V30Z M118,18 Q132,20 145,30 H118Z' },
    roadster:  { w: [48, 150], r: 10, b: 'M18,49 L18,37 Q22,33 50,32 L84,31 L93,18 L96,18 L92,32 H132 Q160,30 178,35 Q182,39 180,49Z', g: 'M86,31 L94,19 L97,19 L94,31Z M100,32 Q101,26 107,26 Q112,26 113,32Z M118,32 Q119,26 125,26 Q130,26 131,32Z' },
    etype:     { w: [52, 158], r: 11, b: 'M4,44 Q10,37 40,34 Q66,30 96,31 L110,18 Q116,15 126,16 Q152,20 174,34 Q188,38 192,44 L186,49 H14Z', g: 'M102,31 L113,20 H126 V31Z M130,20 Q146,22 160,33 L130,31Z' },
    landrover: { w: [48, 140], r: 12, b: 'M26,48 L26,28 H72 L77,8 H164 V48Z', g: 'M78,26 L82,12 H102 V26Z M108,12 H130 V26 H108Z M136,12 H158 V26 H136Z' },
    rangerover:{ w: [46, 146], r: 12, b: 'M20,48 L20,28 Q21,26 26,26 L70,25 L83,8 H168 L174,26 L175,48Z', g: 'M77,25 L87,11 H108 V25Z M112,11 H138 V25 H112Z M142,11 H164 L168,25 H142Z' }
  };
  function car(m, cls) {
    if (m.photo) return `<img class="car ${cls || ''}" src="${m.photo}" alt="${m.name}">`;
    const a = BODY[m.art];
    const wheel = (x) => `<circle cx="${x}" cy="${60 - a.r}" r="${a.r + 2.5}" fill="#14171c"/><circle cx="${x}" cy="${60 - a.r}" r="${a.r}" fill="#24272d"/>` +
      `<circle cx="${x}" cy="${60 - a.r}" r="${a.r * .58}" fill="#c9ced3"/><circle cx="${x}" cy="${60 - a.r}" r="${a.r * .2}" fill="#6d747c"/>`;
    const id = 'c' + m.id;
    return `<svg class="car ${cls || ''}" viewBox="0 0 200 66" role="img" aria-label="${m.name}, side view">` +
      `<defs><clipPath id="${id}"><path d="${a.b}"/></clipPath></defs>` +
      `<ellipse cx="100" cy="61" rx="86" ry="3" fill="#000" opacity=".18"/>` +
      `<path d="${a.b}" fill="${m.paint}"/><g clip-path="url(#${id})"><rect y="41" width="200" height="12" fill="#000" opacity=".2"/>` +
      `<rect y="35" width="200" height="1.6" fill="#fff" opacity=".55"/></g>` +
      `<path d="${a.b}" fill="none" stroke="#10131a" stroke-opacity=".55" stroke-width="1"/>` +
      `<path d="${a.g}" fill="#24394a"/><path d="${a.g}" fill="none" stroke="#e8ecef" stroke-width=".9"/>` +
      a.w.map(wheel).join('') + `</svg>`;
  }
  root.BLArt = { plughole, badge, car };
})(typeof globalThis !== 'undefined' ? globalThis : this);

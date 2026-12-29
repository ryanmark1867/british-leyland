/* Portraits of the factory managers, in the same ink as faces.js but built from a kit: each person below is a
 * recipe of head measurements, hair, nose, mouth, clothes and props. All invented. */
(function (root) {
  'use strict';
  const { K, p, ink, tint, dot, head, ear, eye, suit, neck } = root.BLFaces.pen;
  const SKIN = { pale: ['#f3cdb3', '#d8a38a'], pink: ['#f0b89c', '#d38c72'], tan: ['#e3ae82', '#c18658'], olive: ['#d6a57c', '#ad7c57'], brown: ['#a9704a', '#825033'], deep: ['#7d5138', '#5c3827'] };
  const HAIR = { black: ['#26222b', '#575266'], brown: ['#6d4526', '#a17246'], ginger: ['#c4622a', '#eb9a5c'], blond: ['#dcb259', '#a97e2c'], grey: ['#a3a7b0', '#d3d6dc'], white: ['#ebecee', '#b4b9c5'], auburn: ['#8c3f22', '#c0714b'], sand: ['#b48a52', '#7e5a2b'] };

  // h = head: w half width at the temples, j half width of the jaw, t top, c chin, q how square the chin is
  const skull = ({ w, j, t, c, q = .55 }) => { const L = (x) => 100 - x, R = (x) => 100 + x, m = c - 26;
    return `M${L(w)} 90C${L(w + 3)} ${t + 18} ${L(w * .62)} ${t} 100 ${t}S${R(w + 3)} ${t + 18} ${R(w)} 90C${R(w)} 108 ${R(j + 5)} ${m - 16} ${R(j)} ${m}C${R(j - 6)} ${c - 6} ${R(j * q)} ${c} 100 ${c}S${L(j - 6)} ${c - 6} ${L(j)} ${m}C${L(j + 5)} ${m - 16} ${L(w)} 108 ${L(w)} 90Z`; };

  // Each hairstyle returns [behind the head, in front of it]. a = colour, b = strands.
  const HAIRDO = {
    tufts: (h, a) => ['', [-1, 1].map(s => { const x = (n) => 100 + s * n; return p(`M${x(h.w - 5)} 100C${x(h.w + 9)} 102 ${x(h.w + 15)} 88 ${x(h.w + 9)} 78C${x(h.w + 13)} 66 ${x(h.w + 3)} 56 ${x(h.w - 7)} 60C${x(h.w - 2)} 74 ${x(h.w - 1)} 88 ${x(h.w - 5)} 100Z`, a, 3); }).join('') + tint(`M${88} ${h.t + 12}Q100 ${h.t + 7} 114 ${h.t + 12}`, '#ffffff', 3.5)],
    comb: (h, a) => { const s = HAIRDO.tufts(h, a); return ['', s[1] + ink(`M${100 - h.w} 66C${100 - h.w * .6} ${h.t - 3} ${100 + h.w * .5} ${h.t - 2} ${100 + h.w} 62M${100 - h.w + 1} 72C${100 - h.w * .5} ${h.t + 8} ${100 + h.w * .5} ${h.t + 6} ${100 + h.w} 70M${100 - h.w + 3} 60C${100 - h.w * .5} ${h.t - 8} ${100 + h.w * .3} ${h.t - 6} ${100 + h.w - 8} 52`, 2.6)]; },
    side: (h, a, b) => ['', p(`M${100 - h.w - 3} 94C${100 - h.w - 14} 60 ${100 - h.w + 2} ${h.t - 10} 92 ${h.t - 13}C${100 + h.w * .7} ${h.t - 18} ${100 + h.w + 14} ${h.t + 22} ${100 + h.w + 3} 94L${100 + h.w - 5} 76C${100 + h.w - 6} 66 ${100 + h.w - 14} 60 ${100 + h.w - 18} 56C112 66 84 62 ${100 - h.w + 20} 50C${100 - h.w + 12} 58 ${100 - h.w + 6} 66 ${100 - h.w + 5} 78Z`, a, 3.4) + tint(`M${100 - h.w + 18} 44C96 ${h.t + 20} 118 ${h.t + 22} ${100 + h.w - 14} 48M${100 - h.w + 22} 34C100 ${h.t - 1} 120 ${h.t + 4} ${100 + h.w - 10} 38`, b, 3)],
    slick: (h, a, b) => ['', p(`M${100 - h.w - 3} 92C${100 - h.w - 11} 48 ${100 - h.w * .6} ${h.t - 9} 100 ${h.t - 9}S${100 + h.w + 11} 48 ${100 + h.w + 3} 92L${100 + h.w - 5} 72C${100 + h.w - 12} 54 116 46 100 58C84 46 ${100 - h.w + 12} 54 ${100 - h.w + 5} 72Z`, a, 3.4) + tint(`M84 47C80 40 82 34 86 ${h.t}M100 50V${h.t + 1}M116 47C120 40 118 34 114 ${h.t}M${100 - h.w + 10} 56Q${100 - h.w + 8} 44 ${100 - h.w + 18} 34`, b, 3)],
    crew: (h, a, b) => ['', p(`M${100 - h.w - 1} 84L${100 - h.w - 3} 52C${100 - h.w + 6} ${h.t - 4} 80 ${h.t - 8} 100 ${h.t - 8}S${100 + h.w - 6} ${h.t - 4} ${100 + h.w + 3} 52L${100 + h.w + 1} 84L${100 + h.w - 8} 58Q100 44 ${100 - h.w + 8} 58Z`, a, 3.4) + tint(`M78 ${h.t + 6}v7M90 ${h.t + 2}v7M102 ${h.t + 1}v7M114 ${h.t + 3}v7M126 ${h.t + 8}v7`, b, 2.6)],
    mop: (h, a, b) => [p(`M${100 - h.w - 12} 128C${100 - h.w - 22} 60 ${100 - h.w} ${h.t - 14} 100 ${h.t - 14}S${100 + h.w + 22} 60 ${100 + h.w + 12} 128C${100 + h.w} 140 ${100 - h.w} 140 ${100 - h.w - 12} 128Z`, a, 3.4), p(`M${100 - h.w - 6} 112C${100 - h.w - 18} 58 ${100 - h.w + 4} ${h.t - 12} 100 ${h.t - 12}S${100 + h.w + 18} 58 ${100 + h.w + 6} 112C${100 + h.w - 2} 98 ${100 + h.w - 4} 88 ${100 + h.w - 7} 78C112 84 90 70 86 64C82 76 ${100 - h.w + 14} 80 ${100 - h.w + 6} 80C${100 - h.w + 4} 92 ${100 - h.w + 2} 102 ${100 - h.w - 6} 112Z`, a, 3.4) + tint(`M${100 - h.w + 6} 60C${100 - h.w + 12} 42 86 ${h.t + 4} 102 ${h.t + 4}M110 ${h.t + 12}C124 ${h.t + 16} ${100 + h.w - 4} 48 ${100 + h.w + 1} 64`, b, 3.4)],
    quiff: (h, a, b) => ['', p(`M${100 - h.w - 3} 104L${100 - h.w - 7} 66C${100 - h.w - 22} 40 ${100 - h.w + 4} 8 88 10C128 -2 ${100 + h.w + 16} 26 ${100 + h.w + 5} 66L${100 + h.w + 3} 104L${100 + h.w - 7} 70C${100 + h.w - 12} 56 124 50 116 54C96 66 ${100 - h.w + 16} 58 ${100 - h.w + 16} 44C${100 - h.w + 6} 54 ${100 - h.w + 6} 66 ${100 - h.w + 6} 74Z`, a, 3.4) + tint(`M${100 - h.w + 8} 34C72 18 104 14 124 24M88 46C104 46 120 40 128 30`, b, 3.6)],
    curls: (h, a, b) => { const r = 100, pts = []; for (let i = 0; i <= 10; i++) { const g = Math.PI * (1.08 + i * .084); pts.push([r + Math.cos(g) * (h.w + 5), 82 + Math.sin(g) * (84 - h.t)]); }
      return [pts.map(q => dot(q[0].toFixed(1), q[1].toFixed(1), 17, a, 3.4)).join('') + pts.map(q => dot(q[0].toFixed(1), q[1].toFixed(1), 14.6, a)).join(''), p(`M${100 - h.w - 1} 82C${100 - h.w} 46 80 ${h.t + 2} 100 ${h.t + 2}S${100 + h.w} 46 ${100 + h.w + 1} 82C${100 + h.w - 10} 78 ${100 + h.w - 8} 66 ${100 + h.w - 18} 66C122 56 112 64 106 58C98 52 90 62 80 58C72 58 72 68 ${100 - h.w + 14} 68C${100 - h.w + 6} 72 ${100 - h.w + 8} 80 ${100 - h.w - 1} 82Z`, a) + ink(`M${100 + h.w + 1} 82C${100 + h.w - 10} 78 ${100 + h.w - 8} 66 ${100 + h.w - 18} 66C122 56 112 64 106 58C98 52 90 62 80 58C72 58 72 68 ${100 - h.w + 14} 68C${100 - h.w + 6} 72 ${100 - h.w + 8} 80 ${100 - h.w - 1} 82`, 3) + tint(`M70 40q8-8 14 0M96 32q8-8 14 0M120 42q8-7 13 2M58 60q4-9 11-5`, b, 3)]; },
    set: (h, a, b) => { const x = h.w; // the weekly shampoo and set
      return [p(`M${100 - x - 8} 120C${100 - x - 26} 112 ${100 - x - 24} 92 ${100 - x - 14} 86C${100 - x - 28} 68 ${100 - x - 14} 46 ${100 - x + 2} 46C${100 - x + 2} 22 74 12 90 18C104 4 130 12 134 24C${100 + x + 6} 24 ${100 + x + 16} 44 ${100 + x + 8} 56C${100 + x + 26} 64 ${100 + x + 24} 84 ${100 + x + 14} 90C${100 + x + 26} 100 ${100 + x + 18} 120 ${100 + x + 6} 120Z`, a, 3.4), p(`M${100 - x - 3} 100C${100 - x - 12} 72 ${100 - x + 2} 34 84 32C104 22 ${100 + x + 2} 32 ${100 + x + 3} 100C${100 + x - 4} 84 ${100 + x - 6} 72 ${100 + x - 18} 66C120 70 106 64 100 54C92 68 74 70 ${100 - x + 14} 68C${100 - x + 6} 78 ${100 - x + 4} 88 ${100 - x - 3} 100Z`, a, 3) + tint(`M${100 - x + 6} 56C64 42 78 38 88 42M104 38C118 36 130 44 134 54M${100 - x - 10} 76q-4 10 4 16M${100 + x + 10} 76q5 8-3 16M80 26q10-8 18 0M112 24q9-5 14 4`, b, 3.4)]; },
    hive: (h, a, b) => { const x = h.w; return [p(`M${100 - x - 9} 116C${100 - x - 20} 60 ${100 - x} -2 100 -2S${100 + x + 20} 60 ${100 + x + 9} 116Q100 128 ${100 - x - 9} 116Z`, a, 3.4), p(`M${100 - x - 5} 110C${100 - x - 14} 60 ${100 - x + 6} 6 100 4S${100 + x + 14} 60 ${100 + x + 5} 110C${100 + x - 3} 92 ${100 + x - 4} 78 ${100 + x - 12} 70C118 70 90 62 84 50C80 62 ${100 - x + 10} 70 ${100 - x + 8} 76C${100 - x + 4} 86 ${100 - x + 3} 98 ${100 - x - 5} 110Z`, a, 3) + tint(`M${100 - x + 2} 50C70 34 ${100 + x - 20} 34 ${100 + x - 2} 50M${100 - x + 8} 34C78 20 122 20 ${100 + x - 8} 34M78 16Q100 8 122 16`, b, 3)]; },
    bob: (h, a, b) => { const x = h.w; return [p(`M${100 - x - 20} 146C${100 - x - 16} 110 ${100 - x - 16} 12 100 14S${100 + x + 16} 110 ${100 + x + 20} 146C${100 + x + 4} 152 ${100 - x - 4} 152 ${100 - x - 20} 146Z`, a, 3.4), p(`M${100 - x - 6} 134C${100 - x - 18} 60 ${100 - x} 16 100 16S${100 + x + 18} 60 ${100 + x + 6} 134C${100 + x - 2} 116 ${100 + x - 2} 96 ${100 + x - 6} 76Q100 66 ${100 - x + 6} 76C${100 - x + 2} 96 ${100 - x + 2} 116 ${100 - x - 6} 134Z`, a, 3) + tint(`M${100 - x + 2} 56C${100 - x + 10} 36 84 26 98 26M80 70V56M100 68V52M120 70V56`, b, 3)]; },
    bun: (h, a, b) => [dot(100, 23, 20, a, 3.4) + tint('M89 17q11-9 21 0', b, 3), HAIRDO.slick(h, a, b)[1]],
    scarf: (h, a, b, c = '#3c7fa0') => { const x = h.w; return [p(`M${100 - x - 8} 128C${100 - x - 24} 40 74 10 100 10S${100 + x + 24} 40 ${100 + x + 8} 128L118 178H82Z`, c, 3.4), p(`M${100 - x + 4} 78C${100 - x + 10} 56 80 58 90 64C98 56 110 56 116 64C126 56 ${100 + x - 8} 60 ${100 + x - 4} 78L${100 + x} 50 100 30 ${100 - x} 50Z`, a, 2.6) + p(`M${100 - x - 5} 124C${100 - x - 18} 50 72 14 100 14S${100 + x + 18} 50 ${100 + x + 5} 124C${100 + x} 90 ${100 + x - 2} 52 100 50S${100 - x} 90 ${100 - x - 5} 124Z`, c, 3) + [[66, 38], [88, 28], [112, 28], [134, 38], [100, 40], [52, 62], [148, 62]].map(q => dot(q[0], q[1], 3.4, '#fff')).join('')]; },
    cap: (h, a) => ['', HAIRDO.tufts(h, a)[1].split('<path d="M88')[0] + p(`M${100 - h.w - 12} 66C${100 - h.w - 16} 34 66 14 102 14S${100 + h.w + 18} 38 ${100 + h.w + 12} 64Q100 44 ${100 - h.w - 12} 66Z`, '#7c705a', 3.4) + p(`M${100 - h.w - 4} 66C70 48 130 46 ${100 + h.w + 6} 62C${100 + h.w + 10} 74 ${100 + h.w} 76 ${100 + h.w - 8} 74Q100 60 ${100 - h.w + 4} 78C${100 - h.w - 8} 80 ${100 - h.w - 10} 72 ${100 - h.w - 4} 66Z`, '#5f5544', 3) + ink('M100 15V46M72 22Q66 36 66 50M130 22Q138 36 138 48', 2)],
    bowler: (h, a) => ['', HAIRDO.tufts(h, a)[1].split('<path d="M88')[0] + p(`M${100 - h.w - 2} 60C${100 - h.w - 2} 4 ${100 + h.w + 2} 4 ${100 + h.w + 2} 60Z`, '#2a2c36', 3.4) + p(`M${100 - h.w - 18} 58C${100 - h.w - 26} 72 ${100 - h.w - 4} 74 100 70S${100 + h.w + 26} 72 ${100 + h.w + 18} 58C${100 + h.w} 66 ${100 - h.w} 66 ${100 - h.w - 18} 58Z`, '#2a2c36', 3.4) + tint(`M${100 - h.w + 10} 40C${100 - h.w + 16} 26 78 18 90 17`, '#6a6e80', 4) + tint(`M${100 - h.w} 56Q100 64 ${100 + h.w} 56`, '#5a5e70', 3)]
  };
  const NOSE = { // s = skin
    blob: (s) => p('M93 104C80 110 78 126 92 127Q100 133 108 127C122 126 120 110 107 104Z', s) + ink('M91 108C78 114 80 128 92 127Q100 133 108 127C120 128 122 114 109 108', 3),
    long: (s) => p('M95 92L88 122Q92 134 104 131Q114 130 112 122L105 92Z', s) + ink('M96 92C96 108 86 116 87 125C89 132 96 130 99 130Q106 134 113 126', 3),
    beak: (s) => p('M97 86C82 100 76 118 84 126Q94 132 110 126L106 90Z', s) + ink('M98 84C84 98 74 118 83 126C89 129 93 125 97 128Q105 131 110 125', 3),
    button: () => ink('M92 118Q90 126 97 126Q101 129 105 126Q112 126 109 118', 3),
    snub: () => ink('M98 104C96 112 90 116 92 122C95 126 99 123 102 126C107 126 111 124 109 119', 3),
    broad: (s) => p('M94 100C92 112 80 114 82 124Q86 132 100 130Q114 132 118 124C120 114 108 112 106 100Z', s) + ink('M94 100C93 112 80 114 82 124C85 130 92 127 95 128Q100 132 105 128C108 127 115 130 118 124C120 116 112 113 109 108', 3)
  };
  const MOUTH = {
    grim: () => ink('M80 146Q100 141 120 146M93 155Q100 158 107 155', 3.2), smile: () => ink('M76 140Q100 158 124 140M73 137L78 141M127 137L122 141', 3.2),
    smirk: () => ink('M82 147C96 150 112 148 122 138M124 133Q128 139 124 143', 3.2), small: () => ink('M90 146Q100 150 110 146M94 154Q100 156 106 154', 3),
    grin: () => p('M72 134Q100 142 128 134C125 152 114 158 100 158S75 152 72 134Z', '#fffdf6', 3) + ink('M77 145Q100 151 123 145M88 138V154M100 139V157M112 138V154', 1.4),
    gap: () => p('M76 136Q100 142 124 136C121 152 112 157 100 157S79 152 76 136Z', '#6d2422', 3) + p('M80 138Q100 143 120 138L118 145Q100 148 82 145Z', '#fffdf6', 1.4) + p('M96 140H106V147H96Z', '#6d2422'),
    oh: () => p('M91 142Q100 136 109 142Q112 154 100 156Q88 154 91 142Z', '#6d2422', 3), wobble: () => ink('M80 147Q86 140 92 145T104 144T120 148', 3.4),
    lips: (s, c = '#b5383c') => p('M80 143C88 137 95 138 100 141C105 138 112 137 120 143C112 154 88 154 80 143Z', c, 2.6) + ink('M83 143.500Q100 148 117 143.500', 2),
    beam: (s, c = '#b5383c') => p('M74 136C88 134 112 134 126 136C122 156 78 156 74 136Z', c, 3) + p('M80 138.500Q100 141 120 138.500C117 148 83 148 80 138.500Z', '#fffdf6', 1.2), purse: (s, c = '#b5383c') => p('M90 142Q95 138 100 141Q105 138 110 142Q106 152 100 151Q94 152 90 142Z', c, 2.6) + ink('M84 138L86 142M116 138L114 142M100 141V150', 1.8)
  };
  const TASH = {
    walrus: (a) => p('M100 128C86 124 70 132 66 152C78 158 90 154 100 150C110 154 122 158 134 152C130 132 114 124 100 128Z', a, 3) + ink('M80 138L76 150M92 136L90 149M108 136L110 149M120 138L124 150', 1.8),
    raf: (a) => p('M100 132C86 126 74 134 60 134C48 134 42 126 42 118C34 132 44 146 62 146C78 146 90 142 100 138C110 142 122 146 138 146C156 146 166 132 158 118C158 126 152 134 140 134C126 134 114 126 100 132Z', a, 3),
    pencil: (a) => tint('M80 138Q90 133 98 137M102 137Q110 133 120 138', K, 4), chevron: (a) => p('M100 129Q84 128 74 144Q88 142 100 141Q112 142 126 144Q116 128 100 129Z', a, 2.8),
    beard: (a, h) => p(`M${100 - h.w + 1} 98C${100 - h.w + 6} 126 76 128 84 132Q100 124 116 132C124 128 ${100 + h.w - 6} 126 ${100 + h.w - 1} 98C${100 + h.w + 5} 150 126 ${h.c + 14} 100 ${h.c + 14}S${100 - h.w - 5} 150 ${100 - h.w + 1} 98Z`, a, 3) + ink('M84 164L82 172M100 166V176M116 164L118 172M66 142L70 150M134 142L130 150', 2)
  };
  const GLASS = {
    round: () => [77, 124].map(x => `<circle cx="${x}" cy="98" r="18" fill="#eaf3f5" fill-opacity=".45" stroke="${K}" stroke-width="4"/>`).join('') + ink('M95 96Q100 91 106 96', 4),
    square: () => [55, 104].map(x => `<rect x="${x}" y="82" width="41" height="31" rx="6" fill="#eaf3f5" fill-opacity=".45" stroke="${K}" stroke-width="5"/>`).join('') + ink('M96 93H104', 5),
    cat: (c) => [['M60 92L48 78C66 80 84 82 95 88C97 106 88 114 77 114C66 114 60 106 60 92Z'], ['M140 92L152 78C134 80 116 82 105 88C103 106 112 114 123 114C134 114 140 106 140 92Z']].map(d => `<path d="${d}" fill="#eaf3f5" fill-opacity=".45" stroke="${c || '#8c2f4b'}" stroke-width="5.500"/>`).join('') + tint('M95 92Q100 88 105 92', c || '#8c2f4b', 5),
    half: () => p('M60 108H92Q92 122 76 122T60 108ZM108 108H140Q140 122 124 122T108 108Z', '#eaf3f5', 3, 'fill-opacity=".6"') + ink('M92 110Q100 105 108 110', 3),
    avi: () => p('M56 86H94C97 104 88 116 76 115C62 114 55 102 56 86ZM106 86H144C145 102 138 114 124 115C112 116 103 104 106 86Z', '#8a6a3c', 0, 'opacity=".55"') + tint('M56 86H94C97 104 88 116 76 115C62 114 55 102 56 86ZM106 86H144C145 102 138 114 124 115C112 116 103 104 106 86ZM94 88H106M70 80H130', '#8d7430', 3)
  };
  const BROW = { flat: ['M62 82Q76 76 92 81', 'M108 81Q124 76 139 82'], up: ['M61 80Q76 66 92 76', 'M108 76Q124 66 139 80'], cross: ['M62 77L92 86', 'M108 86L139 77'], sad: ['M60 86Q74 76 90 75', 'M110 75Q126 76 140 86'], one: ['M62 85Q76 80 92 85', 'M108 76Q124 64 139 76'] };
  // y = 162 collar. Each returns the drawing below the chin.
  const WEAR = {
    suit: (c) => suit(c[0], c[1], c[3] || '#fbf6e9', c[2], { y: 162, n: 27 }),
    coat: (c) => suit(c[0] || '#a98350', c[1] || '#8b6a3e', '#f3efe2', c[2] || '#3d5a45', { y: 162, n: 27 }) + p('M140 188H166V206H140Z', c[1] || '#8b6a3e', 2.6) + tint('M147 188V178M154 188V176M161 188V180', '#c23b22', 4.5) + ink('M147 178V176M154 176V174', 3),
    polo: (c) => p('M4 204C8 178 42 172 68 166H132C158 172 192 178 196 204Z', c[0], 3.4) + p('M68 150Q100 172 132 150L136 172Q100 192 64 172Z', c[1], 3) + ink('M80 164V178M92 168V182M108 168V182M120 164V178', 1.8),
    cardi: (c) => p('M4 204C8 178 42 172 72 164L100 198 128 164C158 172 192 178 196 204Z', c[0], 3.4) + p('M74 162L100 196 126 162L118 204H82Z', c[1], 2.6) + p('M74 160L62 174 84 190 98 180ZM126 160L138 174 116 190 102 180Z', c[1], 2.6) + (c[2] ? [[72, 172], [79, 180], [88, 186], [98, 188.500], [109, 187], [119, 181], [127, 173]].map(q => dot(q[0], q[1], 4.8, c[2], 1.8)).join('') : ''),
    bow: (c) => p('M4 204C8 178 42 172 72 162Q100 184 128 162C158 172 192 178 196 204Z', c[0], 3.4) + p('M100 180C84 164 62 168 64 182C66 196 88 194 100 182C112 194 134 196 136 182C138 168 116 164 100 180Z', c[1], 3) + p('M94 186L84 206H98L100 188 102 206H116L106 186Z', c[1], 2.6) + dot(100, 182, 7, c[1], 2.8),
    golf: (c) => p('M4 204C8 178 42 172 72 162L100 192 128 162C158 172 192 178 196 204Z', c[0], 3.4) + p('M74 160L60 172 82 192 100 184ZM126 160L140 172 118 192 100 184Z', '#fbf6e9', 2.8) + p('M34 178L46 192 34 208 22 192ZM166 178L178 192 166 208 154 192ZM64 188L74 200 64 214 54 200ZM136 188L146 200 136 214 126 200Z', c[1], 1.8),
    army: () => suit('#6b6a45', '#565536', '#d8cfa6', '#4a2f22', { y: 162, n: 27 }) + p('M136 184H166V194H136Z', '#b3261e', 2) + p('M146 184H156V194H146Z', '#e0ab2e', 1.6),
    boiler: (c) => p('M4 204C8 178 42 172 72 164L100 190 128 164C158 172 192 178 196 204Z', c[0], 3.4) + p('M72 160L58 174 80 196 100 184ZM128 160L142 174 120 196 100 184Z', c[1], 3) + p('M100 184V206', '', 2.6) + p('M136 186H166V206H136Z', c[1], 2.4) + tint('M146 190V178', '#e0ab2e', 5)
  };
  const EXTRA = {
    pencil: (h) => `<g transform="translate(${100 + h.w + 2} 84) rotate(-62)">${p('M-22 -4H14L24 0 14 4H-22Z', '#e8b33a', 2.6)}${p('M14 -4L24 0 14 4Z', '#f3d9b0', 2)}</g>`,
    pipe: () => p('M118 144L150 156V146H174V168C174 180 150 180 148 166L116 150Z', '#5a321c', 3) + tint('M162 138C154 128 170 120 162 110', '#ffffff', 5), fag: () => `<path d="M114 146L144 154" stroke="${K}" stroke-width="8.500"/><path d="M115 146L142 153" stroke="#fffdf6" stroke-width="4.500"/><path d="M139 152L144 154" stroke="#e5602e" stroke-width="5.500"/>` + tint('M150 150C162 138 148 128 160 114', '#ffffff', 4.5),
    freckles: () => [[62, 112], [69, 117], [60, 120], [132, 112], [139, 117], [130, 121], [73, 110]].map(q => dot(q[0], q[1], 1.9, '#a8623c')).join(''), sweat: () => p('M150 40C158 52 158 58 150 60C142 58 142 52 150 40Z', '#a9daf0', 2.4),
    ears: (h) => [-1, 1].map(s => dot(100 + s * (h.w + 9), 122, 5.5, '#f0c14b', 2.2)).join('')
  };
  const H = (w, j, t, c, q) => ({ w, j, t, c, q });
  const long = H(43, 33, 26, 172, .5), round = H(56, 54, 34, 166, .7), square = H(51, 48, 32, 168, .85), pear = H(46, 58, 34, 170, .75), egg = H(50, 36, 22, 162, .5), sharp = H(50, 28, 30, 170, .35), small = H(45, 38, 38, 160, .6), wide = H(60, 50, 40, 164, .7);

  /* name: [background, skin, head, hairstyle, hair colour, nose, mouth, brows, [clothes, colours], more]
   * more: tash, glass, extra, lid (0 to 1), cheeks, lipstick, scarf */
  const N = '#2f3a56', N2 = '#242d45';
  const STAFF = {
    'Clive Pobjoy': ['#d9a441', 'pink', pear, 'comb', 'brown', 'blob', 'wobble', 'sad', ['suit', '#8a6f4a', '#6f5838', '#b8542a'], { lid: .3, extra: 'sweat', cheeks: 1 }],
    'Gordon Splint': ['#6f9e7c', 'tan', square, 'side', 'sand', 'long', 'smirk', 'one', ['golf', '#d8c24a', '#2f6d46'], { lid: .5 }],
    'Enid Marchbanks': ['#b9748c', 'pale', small, 'set', 'grey', 'snub', 'lips', 'up', ['cardi', '#4f7a8c', '#f8f1e2', '#fffdf6'], { glass: 'cat', lid: .3 }],
    'Rex Thrupp': ['#7d8fb5', 'tan', square, 'quiff', 'black', 'broad', 'grin', 'one', ['suit', '#5b4a86', '#473a6a', '#e0ab2e'], { lid: .4 }],
    'Barry Dodds': ['#c7785a', 'pink', round, 'mop', 'ginger', 'button', 'gap', 'up', ['boiler', '#4a72a0', '#5f88b6'], { lid: .15, extra: 'freckles' }],
    'Hugo Fennimore-Gore': ['#8c7fb0', 'pale', long, 'slick', 'sand', 'beak', 'smirk', 'one', ['suit', N, N2, '#a3262a'], { lid: .6 }],
    'Arthur Clegg': ['#9aa36a', 'pink', round, 'cap', 'grey', 'blob', 'small', 'flat', ['coat'], { tash: 'chevron', lid: .4, cheeks: 1 }],
    'Nigel Ormerod': ['#6d9bb0', 'pale', egg, 'side', 'brown', 'long', 'wobble', 'sad', ['suit', '#7d7f86', '#66686f', '#3d6a8a'], { glass: 'square', lid: .15 }],
    'Maureen Tickle': ['#e0a04c', 'pink', round, 'hive', 'auburn', 'button', 'beam', 'up', ['bow', '#c65a80', '#f6e3b8'], { lid: .25, cheeks: 1, extra: 'ears' }],
    'Basil Crump': ['#8fa3a8', 'pink', wide, 'tufts', 'white', 'broad', 'grim', 'cross', ['suit', '#7a6a4a', '#645639', '#6b2f23'], { tash: 'walrus', lid: .45 }],
    'Desmond Prewitt': ['#d98a4a', 'brown', long, 'curls', 'black', 'broad', 'smile', 'flat', ['polo', '#7a2f38', '#94424c'], { lid: .4, tash: 'pencil' }],
    'Sheila Hargreave': ['#5f8f8a', 'tan', sharp, 'bob', 'black', 'long', 'lips', 'cross', ['suit', '#a3432f', '#873523', ''], { lid: .5, lip: '#8e2436' }],
    'Ron Battersby': ['#b3654f', 'tan', square, 'crew', 'grey', 'broad', 'grim', 'cross', ['boiler', '#5e6675', '#737c8c'], { lid: .5, extra: 'fag' }],
    'Giles Wetherby-Hume': ['#7f9f6a', 'pale', sharp, 'side', 'blond', 'beak', 'smile', 'up', ['suit', '#9a7b4f', '#7f633c', '#2f6d46'], { lid: .55 }],
    'Ken Ollerenshaw': ['#8a9cc0', 'olive', pear, 'comb', 'black', 'blob', 'small', 'flat', ['coat', '#7d8a94', '#69757e', '#a3262a'], { glass: 'square', lid: .35, extra: 'pencil' }],
    'Doreen Sproat': ['#a98cc0', 'pale', wide, 'scarf', 'brown', 'blob', 'purse', 'cross', ['cardi', '#8f9a58', '#f3e6cf', ''], { lid: .45, cheeks: 1, scarf: '#b8433a' }],
    'Trevor Blunt': ['#c9973f', 'pink', wide, 'crew', 'ginger', 'button', 'grim', 'cross', ['suit', '#4a5a4a', '#3a483a', '#d98a2c'], { lid: .5 }],
    'Percy Lushington': ['#b86a78', 'pink', egg, 'tufts', 'ginger', 'blob', 'smile', 'up', ['suit', '#5a2f4a', '#47243a', '#e0ab2e'], { lid: .62, cheeks: 2 }],
    'Stan Micklethwaite': ['#7a8f9e', 'tan', long, 'cap', 'white', 'long', 'gap', 'sad', ['coat', '#a98350', '#8b6a3e', '#33506b'], { lid: .45 }],
    'Audrey Penhaligon': ['#6fa3a0', 'pale', long, 'bun', 'grey', 'long', 'purse', 'up', ['bow', '#3f4f74', '#f4ead2'], { glass: 'half', lid: .4 }],
    'Colin Grubb': ['#a5a04e', 'pale', small, 'mop', 'brown', 'snub', 'oh', 'sad', ['polo', '#c77a2e', '#dc9448'], { glass: 'round', lid: .1 }],
    'Humphrey Tolliver': ['#c08a5a', 'pink', round, 'bowler', 'grey', 'blob', 'small', 'up', ['suit', '#33363f', '#25272e', '#7d8288'], { tash: 'raf', lid: .4, cheeks: 1 }],
    'Derek Spode': ['#5f86a8', 'olive', square, 'slick', 'black', 'broad', 'smirk', 'flat', ['suit', '#a0703a', '#855a2b', '#5a2f23'], { glass: 'avi', lid: .5, tash: 'chevron' }],
    'Pauline Ramsbottom': ['#cf7f5a', 'tan', pear, 'curls', 'auburn', 'snub', 'beam', 'flat', ['cardi', '#5a7f4a', '#f6efdc', '#e0ab2e'], { lid: .35, cheeks: 1 }],
    'Roy Cheeseman': ['#e0b84e', 'pink', round, 'side', 'blond', 'button', 'grin', 'up', ['suit', '#3f7a86', '#30626d', '#f0d9a0'], { lid: .2, cheeks: 1 }],
    'Lionel Farthing': ['#94a58a', 'pale', sharp, 'comb', 'grey', 'beak', 'grim', 'sad', ['suit', '#4b4f58', '#3b3f47', '#7d8288'], { glass: 'half', lid: .5 }],
    'Winifred Oakes': ['#d0a05a', 'deep', round, 'set', 'black', 'broad', 'beam', 'up', ['cardi', '#c98a2e', '#fbf3e0', '#fffdf6'], { lid: .3, lip: '#a83244' }],
    'Norman Twelvetrees': ['#6f8f6a', 'tan', long, 'tufts', 'brown', 'long', 'small', 'flat', ['suit', '#6b5a3c', '#55472e', '#8a9a3b'], { tash: 'beard', lid: .4, extra: 'pipe' }],
    'Cyril Bagshaw': ['#a87a9a', 'pink', small, 'comb', 'white', 'broad', 'gap', 'up', ['cardi', '#7a5a3c', '#e6edf3', ''], { glass: 'round', lid: .25 }],
    'Jean Hollis': ['#7fa7c4', 'pale', egg, 'bob', 'blond', 'snub', 'smile', 'flat', ['polo', '#3f6d5a', '#52836f'], { lid: .3, extra: 'freckles' }],
    'Malcolm Pratt': ['#c0705f', 'pale', egg, 'mop', 'sand', 'blob', 'gap', 'one', ['suit', '#b58a3c', '#98722c', '#7a2f38'], { lid: .2 }],
    'Eric Dunmow': ['#8fb0a0', 'olive', wide, 'crew', 'brown', 'long', 'small', 'sad', ['coat', '#5e7d9a', '#4c6881', '#33363f'], { lid: .55, extra: 'pencil' }],
    'Beryl Stoat': ['#b58a5a', 'pink', sharp, 'set', 'auburn', 'beak', 'purse', 'cross', ['suit', '#6b4a7c', '#573a66', ''], { glass: 'cat', gc: '#2f3a56', lid: .5 }],
    'Vernon Quill': ['#7c86b0', 'pale', long, 'side', 'black', 'beak', 'grim', 'one', ['suit', '#26222b', '#1b181f', '#7a2f38'], { tash: 'pencil', lid: .55 }],
    'Hamish McCorkle': ['#4f7f8c', 'pink', square, 'quiff', 'ginger', 'broad', 'small', 'cross', ['golf', '#3f5a86', '#b3403a'], { tash: 'beard', lid: .4 }],
    'Gwyn Prosser': ['#a86a50', 'olive', small, 'curls', 'brown', 'snub', 'grin', 'up', ['suit', '#5a6a3c', '#48562e', '#b3261e'], { lid: .3 }],
    'Monty Addlestone': ['#9a8f5a', 'pink', square, 'slick', 'grey', 'beak', 'smile', 'one', ['army'], { tash: 'raf', lid: .45, cheeks: 1 }],
    'Toby Pelham': ['#e39a7a', 'pale', small, 'mop', 'blond', 'button', 'grin', 'up', ['suit', '#d9d3c0', '#bfb89f', '#c65a80', '#cfe3ee'], { lid: .05, cheeks: 1 }]
  };

  function draw(name) {
    const [bg, tone, h, style, hue, nose, mouth, brows, wear, m] = STAFF[name], [s, d] = SKIN[tone], [a, b] = HAIR[hue], [back, front] = HAIRDO[style](h, a, b, m.scarf), R = 100 + h.w;
    const glad = mouth === 'beam' || mouth === 'lips' || mouth === 'purse', lash = glad ? ink('M64 92L58 87M137 92L143 87', 2.6) : '', bw = hue === 'white' ? '#cfd2d8' : a;
    const cheeks = m.cheeks ? dot(66, 122, 10 + m.cheeks * 2, m.cheeks > 1 ? '#dd5f50' : '#e58772') + dot(136, 122, 10 + m.cheeks * 2, '#c25f4d') : '';
    const look = [3, -3, 0, 2][name.length % 4], open = m.lid < .2 ? 10.5 : 8.5;
    const face = NOSE[nose](s), hairyMouth = m.tash === 'walrus';
    return [bg, back + neck(72, 128, 160, s, d) + WEAR[wear[0]](wear.slice(1)) + (style === 'scarf' || style === 'bob' ? '' : ear(100 - h.w + 1, 102, -1, s) + ear(R - 1, 102, 1, d)) +
      head(name.replace(/\W/g, ''), skull(h), s, d, `M${100 + h.w * .5} 10C${100 + h.w * .72} 60 ${100 + h.w * .5} 90 ${100 + h.w * .66} 116C${100 + h.w * .7} 142 ${100 + h.w * .2} 164 96 182H190V10Z`, cheeks) +
      (m.tash === 'beard' ? TASH.beard(a, h) : '') + front + eye(77, 98, { skin: s, lid: m.lid, look, w: 12, open, bag: m.lid > .4 ? 4 : 0 }) + eye(124, 98, { skin: d, lid: m.lid, look, w: 12, open, bag: m.lid > .4 ? 4 : 0 }) + lash +
      BROW[brows].map(q => tint(q, K, glad ? 4 : 8) + (glad ? '' : tint(q, bw, 4.2))).join('') + face + (m.glass ? GLASS[m.glass](m.gc) : '') + (hairyMouth ? '' : MOUTH[mouth](s, m.lip)) + (m.tash && m.tash !== 'beard' ? TASH[m.tash](a, h) : '') + (m.extra ? EXTRA[m.extra](h) : '')];
  }
  root.BLFaces.staff = (name, cls) => STAFF[name] ? root.BLFaces.card(name, () => draw(name), cls || 'sm') : '';
  root.BLFaces.STAFF = STAFF;
})(typeof globalThis !== 'undefined' ? globalThis : this);

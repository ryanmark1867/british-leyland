/* British Leyland — game data.
 * Classic script (no modules) so index.html works when opened straight from disk.
 * Sources for the 1970s production figures are in docs/SALES-SOURCES.md. */
(function (root) {
  'use strict';

  // Everything a designer might want to tune lives here. SPEC = taken from the brief.
  const CONFIG = {
    startCash: 50e6,            // SPEC
    turns: 20,                  // SPEC: 1H 1970 .. 2H 1979
    slotsPerFactory: 3,         // SPEC
    devTurns: 4,                // SPEC: 2 years
    devCostPerTurn: 500e3,      // SPEC
    usAdaptation: 0.20,         // SPEC
    euAdaptation: 0.10,         // SPEC
    factoryCostPerTurn: 500e3,  // SPEC, scales with pay
    startPay: 33,               // SPEC
    profitPerCar: 500,          // SPEC
    lossPerCar: 100,            // SPEC
    recallCost: 250e3,          // SPEC
    recallChance: 0.20,         // SPEC (rolled per model per turn)
    recallSalesHit: 0.20,       // SPEC
    strikeChance: 0.50,         // SPEC
    bolshieMin: 0.05,           // SPEC
    bolshieMax: 0.25,           // SPEC
    bolshieMode: 'points',      // 'points': inflation + 5..25 points. 'multiplier': inflation x 1.05..1.25
    supplierPrice: 1e6,         // SPEC
    newSales: { mass: 100e3, sports: 50e3, luxury: 20e3 }, // SPEC, per year
    split: { uk: 0.70, us: 0.15, eu: 0.15 },               // SPEC
    ageLimit: 3,                // SPEC
    ageDecay: 0.25,             // SPEC
    bailoutLoss: 50e6,          // SPEC
    politicsChance: 0.20,       // SPEC, per year
    politicsHit: 0.20,          // SPEC
    // --- Not in the brief: draft assumptions ---
    variedCars: true,           // new cars use their own FORECASTS; false = the brief's flat figures
    rivals: true,               // rival launches take sales
    rivalYears: 3,              // how long a rival launch hurts
    rivalModernShield: 0.5,     // your cars launched in the last 3 years lose only this share of the hit
    rivalCap: 0.5,              // most that rivals can take from one car in one market
    managers: true,             // each factory has a manager with two skills, 1 to 5; 3 = the brief's own odds
    managerStrike: 0.08,        // strike chance per point of union skill away from 3
    managerRecall: 0.06,        // recall chance per point of line skill away from 3
    managerOutput: [0, 0.88, 0.94, 1, 1.03, 1.06], // output by line skill
    managerSalary: 5e3,         // per skill point on the CV, per turn
    managerPayoff: 500e3,       // cost of sacking one
    poachChance: 0.25,          // per year, that a rival hires away one of your good managers
    sitesCapacity: 2,           // projects per stately home
    ownedSupplierCost: 100e3,   // running cost per turn of a supplier you own, scales with pay
    threeDayWeekOutput: 0.87,   // 1H 1974: two months of six at 3/5 output
    // --- The in-tray: at most five decisions a turn (js/desk.js) ---
    desk: false,                // both difficulty settings switch it on; false = every demand comes to you
    payLines: { tight: 0.06, fair: 0.12, generous: 0.20 }, // managers settle up to inflation plus this
    haggle: [1, 1, 0.94, 0.87, 0.80, 0.72], // share of a demand the manager ends up paying, by union skill
    managedStrike: 0.5,         // a manager's refusal starts a strike this much less often than yours
    supplierChance: 0.35,       // per turn, that a supplier strike reaches your desk
    grant: 6e6,                 // what a contented Minister hands over
    starRisk: 0.35,             // per turn, that a signed celebrity disgraces themselves
    win: { cash: 50e6, models: 8, modern: 3, pipeline: 2, bailouts: 1, passes: 4 }
  };

  const RULESETS = {
    hard:  { name: 'Hard times', blurb: 'Each profitable car makes £120. New cars differ, rivals take sales, and your factory managers may be idiots.', set: { desk: true, profitPerCar: 120, factoryCostPerTurn: 1e6, bolshieMax: 0.15, managedStrike: 1, payLines: { tight: 0.05, fair: 0.10, generous: 0.16 } } },
    brief: { name: 'As briefed', blurb: 'The gentler game, on the brief’s own figures. Each profitable car makes £500, new cars in a class are all alike, and there are no rivals or managers.', set: { desk: true, variedCars: false, rivals: false, managers: false } }
  };

  // UK retail price inflation, annual %.
  const INFLATION = { 1970: 6.4, 1971: 9.4, 1972: 7.1, 1973: 9.2, 1974: 16.0, 1975: 24.2, 1976: 16.5, 1977: 15.8, 1978: 8.3, 1979: 13.4 };

  // Not in the brief: what each perk costs and how far it lowers the demand.
  const BENEFITS = {
    tea:     { name: 'Extra tea breaks',            cut: 0.03, cost: 0,     output: 0.03, blurb: '3 points off demands, 3% off output' },
    butlins: { name: 'Weekly trips to Butlins',     cut: 0.05, cost: 100e3, output: 0,    blurb: '5 points off demands, £100K a turn' },
    beer:    { name: 'Beer and sandwiches',         cut: 0.03, cost: 50e3,  output: 0,    blurb: '3 points off demands, £50K a turn' }
  };

  const MARQUES = {
    austin:   { name: 'Austin',     color: '#7a1f2b' },
    morris:   { name: 'Morris',     color: '#1c4f8f' },
    mg:       { name: 'MG',         color: '#8a1a1a' },
    healey:   { name: 'Austin-Healey', color: '#7a1f2b' },
    triumph:  { name: 'Triumph',    color: '#1f5f8b' },
    jaguar:   { name: 'Jaguar',     color: '#23402f' },
    rover:    { name: 'Rover',      color: '#5a4412' },
    landrover:{ name: 'Land Rover', color: '#1f5a36' },
    leyland:  { name: 'Leyland',    color: '#1c3f8b' }
  };

  // x, y = position on the map's own grid (see map.js); side = where the label goes.
  const FACTORIES = [
    { id: 'longbridge', name: 'Longbridge', town: 'Birmingham', x: 250, y: 370, side: 'l' },
    { id: 'cowley',     name: 'Cowley',     town: 'Oxford',     x: 420, y: 460, side: 'r' },
    { id: 'abingdon',   name: 'Abingdon',   town: 'Abingdon',   x: 420, y: 520, side: 'l' },
    { id: 'canley',     name: 'Canley',     town: 'Coventry',   x: 430, y: 340, side: 'r' },
    { id: 'speke',      name: 'Speke',      town: 'Liverpool',  x: 110, y: 90, side: 'bl' },
    { id: 'browns',     name: 'Browns Lane',town: 'Coventry',   x: 460, y: 240, side: 'l' },
    { id: 'solihull',   name: 'Solihull',   town: 'Solihull',   x: 320, y: 300, side: 'l' }
  ];

  // Each supplier can stop one factory. Component types are from the brief; the pairings are a draft assumption.
  const SUPPLIERS = [
    { id: 'dunlop',   name: 'Dunlop',      part: 'tyres',      feeds: 'longbridge', x: 150, y: 270, side: 'l' },
    { id: 'avon',     name: 'Avon',        part: 'tyres',      feeds: 'cowley',     x: 250, y: 600, side: 'b' },
    { id: 'lucas',    name: 'Lucas',       part: 'electrical', feeds: 'canley',     x: 230, y: 210, side: 'r' },
    { id: 'unipart',  name: 'Unipart',     part: 'electrical', feeds: 'cowley',     x: 500, y: 600, side: 'b' },
    { id: 'borg',     name: 'Borg-Warner', part: 'gearboxes',  feeds: 'browns',     x: 620, y: 400, side: 'r' },
    { id: 'laycock',  name: 'Laycock',     part: 'gearboxes',  feeds: 'speke',      x: 400, y: 70, side: 'r' },
    { id: 'girling',  name: 'Girling',     part: 'brakes',     feeds: 'solihull',   x: 80, y: 510, side: 't' },
    { id: 'lockheed', name: 'Lockheed',    part: 'brakes',     feeds: 'abingdon',   x: 350, y: 390, side: 'l' }
  ];

  const RESEARCH = [
    { id: 'chessers',  name: 'Chessers',      county: 'Buckinghamshire', x: 560, y: 500, side: 'bl' },
    { id: 'linkage',   name: 'Linkage Abbey', county: 'Norfolk',         x: 720, y: 250, side: 'l' },
    { id: 'dithering', name: 'Much Dithering', county: 'Somerset',       x: 110, y: 640, side: 'r' }
  ];

  /* Cars on sale in January 1970. since = year introduced. hist = thousands built each year from 1970.
   * grade: A = published yearly figures; B = published totals or anchor years, spread over the years by us;
   * C = estimate, no usable figures found. Sources and working: docs/SALES-SOURCES.md.
   * After hist runs out sales fall 25% a year. `pays` = profitable (brief: Land Rover, Jaguar, MG and Triumph
   * are the stars; "almost everything else" is a dog). paint = body colour; the drawings are in cars.js. */
  const M = (id, name, marque, cat, since, factory, pays, paint, grade, hist) =>
    ({ id, name, marque, cat, since, factory, pays, paint, grade, hist });
  const LEGACY = [
    M('mini',     'Mini',               'austin',   'mass',   1959, 'longbridge', false, '#c23b22', 'A', [278.9,318.5,306.9,295.2,255.3,200.3,203.6,212.3,196.8,165.5]),
    M('ado16',    '1100/1300',          'austin',   'mass',   1962, 'longbridge', false, '#8fb3c9', 'A', [204.3,199.8,134.1,82.8,17.2,4.9]),
    M('landcrab', '1800 "Landcrab"',    'austin',   'mass',   1964, 'longbridge', false, '#d8cfae', 'A', [38,40.3,31.9,35.2,22.6,6.4]),
    M('maxi',     'Maxi',               'austin',   'mass',   1969, 'cowley',     false, '#b98a2f', 'A', [30.9,47.6,68.7,65.1,44.6,35.4,36.9,32.5,38.6,27.5]),
    M('minor',    'Minor',              'morris',   'mass',   1948, 'cowley',     false, '#6c7f73', 'C', [40,15]),
    M('oxford',   'Oxford',             'morris',   'mass',   1959, 'cowley',     false, '#4a6b8a', 'B', [22,7.3]),
    M('mgb',      'MGB',                'mg',       'sports', 1962, 'abingdon',   true,  '#a51c1c', 'A', [35.7,39,34.3,32,29.2,27.3,28.6,28.7,27.4,23.4]),
    M('midget',   'Midget',             'mg',       'sports', 1961, 'abingdon',   true,  '#e07b1a', 'A', [15.5,16.3,15.9,14.6,13.5,13.8,16.7,14.3,14.3,9.8]),
    M('sprite',   'Sprite',             'healey',   'sports', 1958, 'abingdon',   true,  '#2f6d46', 'A', [1.1,1.1]),
    M('herald',   'Herald',             'triumph',  'sports', 1959, 'canley',     true,  '#dcdccf', 'B', [22,9.2]),
    M('spitfire', 'Spitfire',           'triumph',  'sports', 1962, 'canley',     true,  '#e3b81c', 'B', [16.3,17.1,17.1,17.1,17.1,16.7,16.7,16.7,16.7,16.7]),
    M('t2000',    '2000/2.5 PI',        'triumph',  'sports', 1963, 'canley',     true,  '#31536e', 'B', [27,30.5,27,28,25,23,20,8.5]),
    M('tr6',      'TR6',                'triumph',  'sports', 1969, 'speke',      true,  '#1f5f8b', 'B', [11.5,12.5,12.5,13.5,14.7,10.5,7.7]),
    M('gt6',      'GT6',                'triumph',  'sports', 1966, 'speke',      true,  '#7b2d5b', 'B', [4.9,4,4,4]),
    M('t1300',    '1300',               'triumph',  'sports', 1965, 'speke',      false, '#9a7b4f', 'B', [23.7]),
    M('xj6',      'XJ6',                'jaguar',   'luxury', 1968, 'browns',     true,  '#2c4a38', 'A', [21.8,27.5,20.2,22.9,32.8,20.2,21.5,19.4,24.3,11.7]),
    M('etype',    'E-Type',             'jaguar',   'luxury', 1961, 'browns',     true,  '#9c1c22', 'A', [6.4,3.4,4.3,5.1,1.9]),
    M('j420g',    '420G',               'jaguar',   'luxury', 1961, 'browns',     false, '#5b5f66', 'B', [0.8]),
    M('landrover','Land Rover',         'landrover','luxury', 1948, 'solihull',   true,  '#4d6b4a', 'A', [47.5,56.7,52.4,49.7,45.2,52.7,48.5,41.5,46.2,42.9]),
    M('p6',       'P6 2000/3500',       'rover',    'luxury', 1963, 'solihull',   true,  '#7a5230', 'B', [32,36.8,34.9,33,27,26,18,3]),
    M('p5b',      'P5B 3.5 Litre',      'rover',    'luxury', 1958, 'solihull',   false, '#2b2d33', 'B', [3.6,3.6,3.6,1.8])
  ];

  /* New projects. odds = chance the finished car makes money (draft assumption; the player sees only a verdict).
   * from = first turn index it can be started. real = reached production in the real world. */
  const P = (id, name, marque, cat, odds, from, real, paint, note) =>
    ({ id, name, marque, cat, odds, from, real, paint, note });
  const PROJECTS = [
    P('marina',    'Marina',          'morris',   'mass',   0.65, 0, true,  '#d98324', 'A Cortina fighter built out of old Minor parts. Quick and cheap.'),
    P('stag',      'Stag',            'triumph',  'sports', 0.60, 0, true,  '#6b2f23', 'A V8 grand tourer. Best not to ask about the cooling.'),
    P('rangerover','Range Rover',     'landrover','luxury', 0.95, 0, true,  '#c7a24a','Hose-out interior, V8 engine, goes anywhere. Looks like a winner.'),
    P('allegro',   'Allegro',         'austin',   'mass',   0.40, 0, true,  '#8a9a3b', 'The stylist drew a sleek one. Then the heater arrived. Square steering wheel.'),
    P('ninex',     '9X',              'austin',   'mass',   0.75, 0, false, '#3f7f8c', 'Issigonis wants to replace the Mini with something smaller, roomier and lighter.'),
    P('dolomite',  'Dolomite Sprint', 'triumph',  'sports', 0.75, 0, true,  '#e0a81c', 'Sixteen valves in a sensible suit. BMW ought to worry.'),
    P('ado21',     'ADO21',           'mg',       'sports', 0.65, 0, false, '#1f7a5c', 'A mid-engined MG wedge to succeed the MGB.'),
    P('p6bs',      'P6BS',            'rover',    'luxury', 0.60, 0, false, '#8c8f94', 'A mid-engined V8 Rover. Jaguar would rather you did not.'),
    P('p8',        'P8',              'rover',    'luxury', 0.60, 0, false, '#3d4f6b', 'A big V8 saloon aimed at Mercedes. Also, awkwardly, at Jaguar.'),
    P('series3',   'Land Rover Series III','landrover','luxury',0.95,0,true,'#8b8f5a', 'The same Land Rover with a plastic grille. Farmers will cope.'),
    P('mgbv8',     'MGB GT V8',       'mg',       'sports', 0.70, 1, true,  '#c0561f', 'The Rover V8 dropped into an MGB GT. It fits. Mostly.'),
    P('p76',       'P76',             'leyland',  'mass',   0.55, 2, true,  '#b5651d', 'From the Australians: a big saloon with a boot that swallows a 44-gallon drum.'),
    P('xjs',       'XJ-S',            'jaguar',   'luxury', 0.75, 3, true,  '#3d5a45', 'Following the E-Type is a thankless job. Flying buttresses will not help.'),
    P('princess',  'Princess',       'leyland',  'mass',   0.55, 3, true,  '#a89b3c','A proper wedge, and it rides beautifully. Should have been a hatchback.'),
    P('tr7',       'TR7',             'triumph',  'sports', 0.55, 3, true,  '#d9b22b', 'The shape of things to come, says the advert.'),
    P('sd1',       'SD1',             'rover',    'luxury', 0.80, 4, true,  '#b03a2e', 'Ferrari Daytona looks at Solihull prices. Car of the Year material.'),
    P('sd2',       'SD2',             'triumph',  'sports', 0.60, 5, false, '#4f7d3a', 'A sharp hatchback to replace the Dolomite.'),
    P('lynx',      'Lynx',            'triumph',  'sports', 0.65, 7, false, '#7b8f2a', 'A stretched four-seat TR7 with the Rover V8.'),
    P('metro',     'ADO88',           'austin',   'mass',   0.80, 9, true,  '#c8202f', 'A supermini to take on the Fiesta. A British car to beat the world?'),
    P('xj40',      'XJ40',            'jaguar',   'luxury', 0.75, 9, false, '#51606e', 'The next XJ. Engineering says it will be ready when it is ready.'),
    P('broadside', 'Broadside',       'triumph',  'sports', 0.60, 12, false,'#a33b6b', 'A TR7 derivative for both MG and Triumph, pleasing neither.'),
    P('ado74',     'ADO74',           'austin',   'mass',   0.60, 4, false, '#5a8f9c', 'A supermini to answer the Fiat 127. Needs a new engine, naturally.'),
    P('rr4',       'Range Rover Four-Door','landrover','luxury',0.90,10,true,'#4a5a3c','Two extra doors. Customers have been asking since the day it was launched.'),
    P('maestro',   'LM10 Maestro',    'austin',   'mass',   0.60, 12, true, '#2f5fa0', 'A family hatchback to face the Golf, only somewhat later than the Golf.'),
    P('ninety',    'Land Rover Ninety','landrover','luxury',0.95, 13, true, '#a9a184', 'Coil springs at last. Your spine will thank you.'),
    P('montego',   'LM11 Montego',    'austin',   'mass',   0.55, 14, true, '#8c2f39', 'The Maestro with a boot, for the company-car park.'),
    P('xj41',      'XJ41',            'jaguar',   'luxury', 0.65, 14, false,'#2f3f36', 'The true E-Type successor, provided nobody keeps adding weight.')
  ];

  /* Sales forecast, uncertainty and cost for each project: draft design values, not historical figures.
   * [cars a year in thousands, how far out the forecast may be (0.2 = 20% either way), development cost in £K a turn]
   * Each class averages close to the brief: 100K mass market, 50K sports, 20K luxury. */
  const FORECASTS = {
    marina:    [120, 0.15, 350],  allegro:  [110, 0.35, 600],  ninex:    [130, 0.40, 900],
    p76:       [45,  0.35, 450],  princess: [75,  0.30, 600],  ado74:    [110, 0.35, 800],
    metro:     [150, 0.20, 1000], maestro:  [110, 0.30, 800],  montego:  [90,  0.25, 550],
    stag:      [25,  0.30, 500],  dolomite: [45,  0.20, 400],  ado21:    [55,  0.35, 650],
    mgbv8:     [20,  0.25, 250],  tr7:      [75,  0.35, 600],  sd2:      [70,  0.30, 600],
    lynx:      [40,  0.30, 450],  broadside:[55,  0.35, 450],
    rangerover:[22,  0.15, 500],  p6bs:     [8,   0.40, 600],  p8:       [18,  0.35, 800],
    series3:   [40,  0.10, 250],  xjs:      [12,  0.25, 500],  sd1:      [35,  0.25, 700],
    rr4:       [20,  0.10, 300],  ninety:   [30,  0.10, 500],  xj40:     [25,  0.25, 900],
    xj41:      [10,  0.35, 750]
  };

  /* Rival launches. turn = when it goes on sale (approximate real dates). take = share of your sales it
   * removes in one class and market; the actual figure varies by a quarter either way. Shares are draft values. */
  const R = (turn, maker, car, cat, market, take) => ({ id: `r${turn}${car.replace(/\W/g, '')}`, turn, maker, car, cat, market, take });
  const RIVALS = [
    R(1,  'Ford',     'Cortina Mk III', 'mass',   'uk', 0.12),
    R(1,  'Datsun',   '240Z',           'sports', 'us', 0.25),
    R(3,  'Fiat',     '127',            'mass',   'eu', 0.20),
    R(4,  'Ford',     'Granada',        'luxury', 'uk', 0.10),
    R(4,  'Renault',  '5',              'mass',   'eu', 0.20),
    R(6,  'Honda',    'Civic',          'mass',   'us', 0.25),
    R(7,  'Datsun',   'Sunny',          'mass',   'uk', 0.08),
    R(8,  'Ford',     'Capri II',       'sports', 'uk', 0.12),
    R(9,  'Volkswagen','Golf',          'mass',   'eu', 0.25),
    R(10, 'Vauxhall', 'Chevette',       'mass',   'uk', 0.08),
    R(11, 'BMW',      '3 Series',       'luxury', 'eu', 0.25),
    R(12, 'Porsche',  '924',            'sports', 'us', 0.25),
    R(13, 'Ford',     'Fiesta',         'mass',   'uk', 0.12),
    R(14, 'Ford',     'Granada Mk II',  'luxury', 'uk', 0.10),
    R(15, 'Opel',     'Manta',          'sports', 'eu', 0.20),
    R(17, 'Mazda',    'RX-7',           'sports', 'us', 0.25),
    R(18, 'Datsun',   'Cherry',         'mass',   'uk', 0.10)
  ];

  // Factory managers. All invented. The opening seven are [name, union skill, line skill].
  const FIRST_MANAGERS = {
    longbridge: ['Clive Pobjoy', 1, 2], cowley: ['Gordon Splint', 2, 1], abingdon: ['Enid Marchbanks', 4, 3],
    canley: ['Rex Thrupp', 2, 3], speke: ['Barry Dodds', 1, 1], browns: ['Hugo Fennimore-Gore', 2, 4], solihull: ['Arthur Clegg', 3, 3]
  };
  const MANAGER_NAMES = ['Nigel Ormerod', 'Maureen Tickle', 'Basil Crump', 'Desmond Prewitt', 'Sheila Hargreave', 'Ron Battersby', 'Giles Wetherby-Hume',
    'Ken Ollerenshaw', 'Doreen Sproat', 'Trevor Blunt', 'Percy Lushington', 'Stan Micklethwaite', 'Audrey Penhaligon', 'Colin Grubb', 'Humphrey Tolliver',
    'Derek Spode', 'Pauline Ramsbottom', 'Roy Cheeseman', 'Lionel Farthing', 'Winifred Oakes', 'Norman Twelvetrees', 'Cyril Bagshaw', 'Jean Hollis', 'Malcolm Pratt',
    'Eric Dunmow', 'Beryl Stoat', 'Vernon Quill', 'Hamish McCorkle', 'Gwyn Prosser', 'Monty Addlestone'];

  // Not in the brief: three cars already in the works, matching what BL really had coming in 1970-71.
  const PIPELINE = [
    { id: 'rangerover', site: 'chessers',  turnsLeft: 1, us: false, eu: true },
    { id: 'stag',       site: 'chessers',  turnsLeft: 1, us: true,  eu: true },
    { id: 'marina',     site: 'linkage',   turnsLeft: 2, us: true,  eu: true }
  ];

  // One headline per turn. Colour only: no effect on the numbers.
  const NEWS = [
    'Range Rover spotted under a tarpaulin near Solihull',
    'Ford’s Cortina outsells everything you make',
    'Decimal currency arrives. Shop stewards ask for the old sort',
    'Datsun opens another forty dealers',
    'Miners walk out. The lights go out',
    'VAT on the way, says the Chancellor',
    'Britain joins the Common Market. So do Renault and Fiat',
    'Oil price quadruples. V8s suddenly less amusing',
    'Three-day week: factories work by candlelight',
    'Volkswagen shows a hatchback called the Golf',
    'Inflation passes 20 per cent',
    'Lord Ryder’s report recommends more money and more meetings',
    'Ford unveils the Fiesta',
    'Chancellor turns back at Heathrow and rings the IMF',
    'Red Robbo addresses Longbridge in the drizzle',
    'Japanese makers agree to be “prudent” about exports',
    'Vauxhall and Opel discover they are the same car',
    'Ford settles at 17 per cent. Everyone notices',
    'Winter of Discontent: rubbish piles up in Leicester Square',
    'Mrs Thatcher asks what, exactly, British Leyland is for'
  ];

  root.BLData = { CONFIG, RULESETS, INFLATION, BENEFITS, MARQUES, FACTORIES, SUPPLIERS, RESEARCH, LEGACY, PROJECTS, FORECASTS, RIVALS, FIRST_MANAGERS, MANAGER_NAMES, PIPELINE, NEWS };
})(typeof globalThis !== 'undefined' ? globalThis : this);

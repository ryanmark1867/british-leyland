/* What lands in the chairman's in-tray: people, jokes and events. No rules here; js/desk.js decides what they do.
 * Every celebrity, minister, manager and incident is invented. */
(function (root) {
  'use strict';

  // --- Labour ---------------------------------------------------------------
  // [title, text, yes, no, cost of saying yes]. {x} = the factory.
  const GRIEVANCES = [
    ['Beds for the night shift', 'The night shift at {x} has been caught asleep in sleeping bags. The union would now like proper beds.', 'Buy the beds', 'Wake them up', 150e3],
    ['Who plugs in the lamp?', 'At {x}, a fitter plugged in a lamp. The electricians say that was their plug. Two unions want a ruling, and an electrician per lamp.', 'One electrician per lamp', 'Anyone may use a plug', 250e3],
    ['The tea trolley', 'Work study says the tea trolley at {x} costs 40 cars a week. The union says the trolley is a human right.', 'The trolley stays', 'Fit a vending machine', 200e3],
    ['The cat on line two', 'A cat has had kittens in the paint shop at {x}. Nobody will start the line until they are weaned.', 'Pay everyone to wait', 'Move the cat', 200e3],
    ['It is too hot', 'It is 74 degrees at {x} and the men have gone home. They want ice cream, on the clock.', 'Send in the ice-cream van', 'Open a window', 100e3],
    ['It is too cold', 'The boilers at {x} are out and so, nearly, is the workforce. They want heating or a day off.', 'Mend the boilers', 'Hand out scarves', 300e3],
    ['The foreman’s remark', 'A foreman at {x} called the afternoon shift “part-time”. They demand an apology in writing, framed.', 'Apologise and frame it', 'Stand by the foreman', 100e3],
    ['The darts final', 'Half of {x} is in the darts final. The union wants the afternoon off, paid, for everyone who might clap.', 'Good luck, lads', 'Watch it on your own time', 150e3]
  ];

  // --- Managers -------------------------------------------------------------
  /* strike, out, recall = change to the factory's own odds and output.
   * a, b = [button, what it hints at]. What they do is in desk.js under the same key. */
  const TRAITS = {
    golf: { name: 'Golf Fanatic', out: -0.04, title: '{m} was on the fourteenth green',
      text: 'Line two at {x} caught fire on Tuesday. {m} was reached at the clubhouse, two under par.', a: ['Confiscate the clubs', 'Cures the golf, or loses the manager'], b: ['Ask to join the club', 'Useful friends: no supplier strikes for a year'] },
    steward: { name: 'Union Man’s Family', strike: -0.10, title: '{m} seen on the picket line',
      text: 'The papers have a photograph of {m} outside {x}, handing round soup. It turns out half the family are shop stewards.', a: ['Send them to the pay talks', 'Every demand 4 points lower for a year'], b: ['Tell them which side they are on', 'Looks firm. Loses the family touch'] },
    army: { name: 'Ex-Army', strike: 0.08, out: 0.03, title: '{m} orders a dawn parade',
      text: 'Everyone at {x} is to be on the car park at six for inspection. Boots will be looked at.', a: ['Carry on, Major', 'Sells discipline to the shop floor: more cars, crosser union'], b: ['Stand them down', 'The union at {x} is grateful'] },
    spy: { name: 'Secretly Works for Ford', title: 'The photocopier at {x} is still warm',
      text: '{m} owns a suspiciously nice Granada, and Ford’s new brochure has your drawings in it. Upside down, but yours.', a: ['Sack them at dawn', 'Costs a payoff. The deputy steps up'], b: ['Feed them false drawings', 'Costs £300K. Ford’s next idea goes wrong'] },
    inventor: { name: 'Amateur Inventor', recall: 0.05, title: '{m} has built a robot',
      text: 'It fits doors. So far it has fitted eleven to the same Maxi. {m} wants £1m to teach it to stop.', a: ['Fund the robot', 'A coin toss: more output at {x}, or more doors'], b: ['Unplug it', 'Fewer surprises at {x}'] },
    family: { name: 'Large Family', out: -0.02, title: 'Fourteen people called {n} at {x}',
      text: 'The payroll at {x} has fourteen people called {n}. One of them is a spaniel.', a: ['Sack the cousins', 'Better output, angry canteen'], b: ['Keep them on', 'Costs £300K. A very loyal factory'] },
    star: { name: 'Actually Competent', out: 0.03, title: 'Ford wants {m}',
      text: 'Ford has offered {m} double the money and a car that starts. It would be a shame to lose the only grown-up at {x}.', a: ['Match the offer', 'Costs £500K'], b: ['Wish them well', 'The deputy steps up'] },
    nephew: { name: 'Minister’s Nephew', out: -0.05, strike: 0.05, title: 'The Minister’s nephew has had an idea',
      text: '{m} has painted the canteen at {x} orange “to energise the workers”. The workers have gone home with headaches.', a: ['Send him to Australia', 'The Minister will hear about it'], b: ['Praise the orange', 'The Minister will hear about it'] }
  };
  // Interview answers, by true skill: hopeless (1-2), middling (3), good (4-5).
  const INTERVIEW = {
    unions: { q: 'What would you do about a strike?', a: [
      ['“Strikes? I find a brisk memo settles them.”', '“I would address the men in Latin.”', '“Is that the thing with the braziers?”', '“Sack the lot. Then see who’s left to build the cars.”'],
      ['“Talk to them, I suppose. Then talk to you.”', '“Depends on whether it’s raining.”', '“I’d wait until Thursday. It’s often over by Thursday.”'],
      ['“I’d know about it a week before. I drink in the same pub.”', '“Listen first. Half of them only want the roof mended.”', '“I started one once. You learn what they’re for.”']] },
    line: { q: 'Why don’t our doors fit?', a: [
      ['“Have we tried smaller customers?”', '“Doors are really a matter for the coachbuilder.”', '“They fit. It’s the car that’s wrong.”', '“I’m told it’s the weather.”'],
      ['“They fit on Wednesdays. I’d look into Wednesdays.”', '“We could issue a rubber mallet with every car.”', '“Some of them do.”'],
      ['“The jig is worn. I noticed on the way in.”', '“Nobody checks. I’d check.”', '“I brought a feeler gauge. Shall I show you?”']] }
  };

  // --- Politics ---------------------------------------------------------------
  const MINISTERS = [
    { id: 'plympton', from: 0, name: 'Sir Geoffrey Plympton-Vane', party: 'Conservative', open: 'You will stand on your own two feet. Sit down.' },
    { id: 'grimshaw', from: 8, name: 'Arthur Grimshaw', party: 'Labour', open: 'Tea? It’s nationalised. Now, about the workers.' },
    { id: 'tulk', from: 13, name: 'Dennis Tulk', party: 'Labour', open: 'The International Monetary Fund is in the next room, so keep your voice down.' },
    { id: 'axminster', from: 19, name: 'Sir Rupert Axminster', party: 'Conservative', open: 'The Prime Minister asked me to find out what you are for.' }
  ];
  /* ask, yes and no are what is said; hint is the price of a yes; mood = how much the Minister cares.
   * party: who asks it. do: what a yes does (desk.js). */
  const DEMANDS = [
    { id: 'norm', mood: 2, do: 'norm', ask: 'The nation is tightening its belt. Will you hold pay to our guideline?', hint: 'Managers can offer only the tight pay line for a year', yes: 'Splendid. I shall announce it before you change your mind.', no: 'Then what, precisely, is a guideline for?' },
    { id: 'steel', mood: 2, cost: 1.5e6, ask: 'British Steel is sitting on a mountain of the stuff. You’ll buy it, won’t you? It’s only a little dearer.', hint: 'Costs £1.5m', yes: 'Good man. Some of it is hardly rusty.', no: 'I see. German steel, is it? I shall remember that.' },
    { id: 'nephew', mood: 3, do: 'nephew', managers: true, ask: 'My nephew Toby wants to go into cars. He has driven several. Some more than once.', hint: 'Toby takes over your weakest factory', yes: 'He’ll be thrilled. He can start after lunch.', no: 'His mother will be very disappointed. She is standing behind you.' },
    { id: 'limo', mood: 1, cost: 200e3, ask: 'My ministerial car is a Ford. Embarrassing for us both, don’t you think?', hint: 'Costs £200K. It is a very nice Jaguar', yes: 'With the walnut, please. And the drinks cabinet.', no: 'Then I shall go on arriving at your factories in a Cortina.' },
    { id: 'office', mood: 2, cost: 1e6, ask: 'My constituency has no car factory. It does have a very suitable field.', hint: 'Costs £1m for a depot in a field', yes: 'You’ll love it there. Bring boots.', no: 'I’ll tell the voters it was your decision. By name.' },
    { id: 'tomatoes', mood: 2, cost: 800e3, ask: 'Romania will take 2,000 cars. They’d like to pay in tinned tomatoes.', hint: 'Costs £800K, less tomatoes', yes: 'A triumph for British exports. And for soup.', no: 'The ambassador has already brought the tins up. All of them.' },
    { id: 'board', party: 'Labour', mood: 3, do: 'board', ask: 'I want workers on your board. Real ones. With opinions.', hint: 'Demands 4 points lower for a year; meetings cost £500K', yes: 'You’ll be amazed what they know about cars.', no: 'Afraid they’ll ask what you do all day?' },
    { id: 'leavers', party: 'Labour', mood: 2, cost: 1.2e6, ask: 'Speke has 500 school-leavers and nothing for them to do. You’ll take them on.', hint: 'Costs £1.2m', yes: 'Champion. One of them can already drive.', no: 'I’ll let you explain that to Liverpool.' },
    { id: 'lunch', party: 'Labour', mood: 1, cost: 100e3, ask: 'Will you give up the directors’ dining room and eat with the men?', hint: 'Costs £100K in indigestion', yes: 'Wednesday is liver.', no: 'It’s the lobster, isn’t it.' },
    { id: 'thrift', party: 'Conservative', mood: 3, cost: 2e6, ask: 'We don’t care to subsidise industry. Will you hand back £2m, as a gesture?', hint: 'Costs £2m. He may be generous later in the meeting', yes: 'How refreshing. Do you know, nobody has ever said yes to that.', no: 'I thought not. One lives in hope.' },
    { id: 'speech', party: 'Conservative', mood: 1, do: 'speech', ask: 'Would you tell the newspapers that the unions are running the country?', hint: 'Demands 3 points higher for a year', yes: 'I’ve drafted it. You are very cross in it.', no: 'Frightened of them, eh? So are we.' },
    { id: 'consult', party: 'Conservative', mood: 2, cost: 700e3, ask: 'Some bright young men with briefcases will tell you what’s wrong. You need only pay them.', hint: 'Costs £700K', yes: 'They’ll recommend more briefcases, but do listen.', no: 'You know best, of course. That’s why you’re here again.' }
  ];

  // --- Marketing ----------------------------------------------------------------
  // good/bad: [headline, story]. win = chance of good. fx = [market, multiplier, turns]. Money in £.
  const GAMBLES = [
    { id: 'cover', area: 'marketing', title: 'The cover of Autocar', text: 'Autocar will put the {c} on its cover if you lend it one for a week. Which one do you send?',
      a: { t: 'A hand-built one', note: 'Costs £200K. It will be perfect, unless they notice', cost: 200e3, win: 0.7, fx: ['uk', 1.08, 2], bad: ['uk', 0.94, 2], yes: ['Autocar: “The {c} is a revelation”', 'The panels line up. The testers were moved to tears. UK sales rise 8% for a year.'], no: ['Autocar finds a coachbuilder’s signature inside the door', '“Is this the car you can buy?” it asks, for six pages. UK sales fall 6% for a year.'] },
      b: { t: 'One off the line', note: 'Free. It might even start', win: 0.4, fx: ['uk', 1.10, 2], bad: ['uk', 0.95, 2], yes: ['Autocar: “An honest car, honestly built”', 'It started every morning. The magazine is astonished. UK sales rise 10% for a year.'], no: ['Autocar’s {c} came home on a rope', 'The cover shows a tow truck. UK sales fall 5% for a year.'] } },
    { id: 'junket', area: 'marketing', us: true, title: 'A press junket in California', text: 'Thirty American motoring writers, Palm Springs, three days. The {c} will be there if the ship is on time.',
      a: { t: 'Fly them all out', note: 'Costs £900K. US sales up 25% for 18 months, if the cars start', cost: 900e3, win: 0.65, fx: ['us', 1.25, 3], bad: ['us', 0.92, 2], yes: ['Palm Springs falls for the {c}', 'Thirty writers, thirty suntans, thirty kind reviews. US sales rise 25% for 18 months.'], no: ['Thirty writers stranded in the desert', 'Only the lizard was unharmed. The {c} disliked the heat, the sand and the third gear. US sales fall 8% for a year.'] },
      b: { t: 'Post them a brochure', note: 'Costs £50K', cost: 50e3, win: 0.5, fx: ['us', 1.05, 2], yes: ['American writers enjoy your brochure', 'One reads it twice. US sales rise 5% for a year.'], no: ['Your brochure is returned to sender', 'Insufficient postage. Nothing changes.'] } },
    { id: 'spytv', area: 'marketing', title: 'A car for a television spy', text: '“Department Seven” wants free cars for its suave secret agent, starting with a {c}. Fifteen million people watch it.',
      a: { t: 'Give them ten', note: 'Costs £300K. A strike at the wrong moment would be awkward', cost: 300e3, win: 0.7, fx: ['uk', 1.10, 4], bad: ['uk', 0.96, 2], yes: ['Agent Hawksmoor vaults into a {c}', 'He even gets the door shut behind him. UK sales rise 10% for two years.'], no: ['Agent Hawksmoor now drives a Ford', 'Your delivery was late, so the producers rang Dagenham. UK sales fall 4% for a year.'] },
      b: { t: 'Decline politely', note: 'Free, and forgettable' } },
    { id: 'slogan', area: 'marketing', title: 'A slogan at last', text: 'The agency has spent six months on it. The choice is “{c}: Mostly British, Mostly Finished” or something safer.',
      a: { t: 'Run the honest one', note: 'Costs £600K. The public may love it', cost: 600e3, win: 0.55, fx: ['uk', 1.14, 2], bad: ['uk', 0.95, 2], yes: ['Nation adopts “Mostly Finished”', 'It is on badges, mugs and one tattoo. UK sales rise 14% for a year.'], no: ['Watchdog agrees: “Mostly Finished”', 'The advertising authority found no exaggeration. UK sales fall 5% for a year.'] },
      b: { t: '“A Car for People”', note: 'Costs £400K. Safe, dull', cost: 400e3, win: 1, fx: ['uk', 1.05, 2], yes: ['“A Car for People” reaches some people', 'Nobody remembers it, but UK sales rise 5% for a year.'] } },
    { id: 'colour', area: 'marketing', title: 'The colours for next year', text: 'The paint shop has mixed four new shades of brown. Marketing would prefer something called Hot Mustard.',
      a: { t: 'Hot Mustard', note: 'Costs £250K. Loud', cost: 250e3, win: 0.5, fx: ['uk', 1.09, 2], bad: ['uk', 0.96, 2], yes: ['Hot Mustard is the colour of the year', 'You can see a {c} from space. UK sales rise 9% for a year.'], no: ['Hot Mustard attracts wasps', 'Owners report being followed. UK sales fall 4% for a year.'] },
      b: { t: 'Four browns', note: 'Free. It is the 1970s', win: 0.6, fx: ['uk', 1.03, 2], yes: ['Russet, Sable, Bracken and Mud', 'It is the 1970s: brown sells. UK sales rise 3% for a year.'], no: ['Nobody can find their car', 'Every car park in Britain is brown. Nothing changes.'] } },
    { id: 'raffle', area: 'marketing', title: 'Win a {c}!', text: 'A Sunday paper wants to run a competition. First prize: one {c}. Second prize, someone jokes, two of them.',
      a: { t: 'Give them the prize', note: 'Costs £150K', cost: 150e3, win: 0.6, fx: ['uk', 1.06, 2], bad: ['uk', 0.97, 1], yes: ['Four million enter to win a {c}', 'The winner, a vicar, is overjoyed. UK sales rise 6% for a year.'], no: ['Winner of a {c} asks for the money instead', 'So does the runner-up. UK sales fall 3% for six months.'] },
      b: { t: 'Dignified silence', note: 'Free' } },

    // --- Europe ---
    { id: 'headlamps', area: 'europe', eu: true, title: 'The French want yellow headlamps', text: 'They also want them on straight. The {c} has neither.',
      a: { t: 'Fit yellow lamps', note: 'Costs £500K. European sales up 12% for two years', cost: 500e3, win: 1, fx: ['eu', 1.12, 4], yes: ['France admits the {c}', 'Paris is suddenly full of yellow-eyed British cars. European sales rise 12% for two years.'] },
      b: { t: 'Post them yellow paint', note: 'Costs £50K. They might not notice', cost: 50e3, win: 0.35, fx: ['eu', 1.12, 4], bad: ['eu', 0.92, 2], yes: ['Yellow paint passes French inspection', 'The inspector was at lunch. European sales rise 12% for two years.'], no: ['France notices the paint', 'It came off in the rain. European sales fall 8% for a year.'] } },
    { id: 'doors', area: 'europe', eu: true, title: 'The Germans want doors that shut', text: 'A German inspector closed the door of a {c}, listened to it, and shook his head for some time.',
      a: { t: 'Fix the doors', note: 'Costs £1.2m. European sales up 18% for two years', cost: 1.2e6, win: 0.85, fx: ['eu', 1.18, 4], yes: ['Germany approves of the thunk', 'The inspector shut it eleven times, for pleasure. European sales rise 18% for two years.'], no: ['Germany approves the doors, rejects the car', '“Now I can hear the rest of it.” Nothing changes.'] },
      b: { t: 'Explain British doors', note: 'Free. He will write a report', win: 0.2, fx: ['eu', 1.05, 2], bad: ['eu', 0.94, 2], yes: ['Germans find your doors “charming”', 'European sales rise 5% for a year.'], no: ['The report on your doors runs to 90 pages', 'With diagrams. European sales fall 6% for a year.'] } },
    { id: 'licence', area: 'europe', eu: true, title: 'The Italians want to build it themselves', text: 'A Milan firm will pay to build the {c} under licence. It promises only small improvements, such as all of it.',
      a: { t: 'Take the money', note: 'Brings in £2.5m. European sales down 8% for two years', cost: -2.5e6, win: 1, fx: ['eu', 0.92, 4], yes: ['The Italian {c} is better than yours', 'It is faster, prettier and the doors fit. They paid £2.5m. Your European sales fall 8% for two years.'] },
      b: { t: 'Keep it British', note: 'Free', win: 0.4, fx: ['eu', 1.05, 2], yes: ['Italians buy the British one instead', 'They call the rattle “authentic”. European sales rise 5% for a year.'], no: ['The Italians shrug', 'It is a very good shrug. Nothing changes.'] } },
    { id: 'mornay', area: 'europe', eu: true, face: 'mornay', title: 'Jean-Luc Mornay will endorse the {c}', text: 'The brooding French film star will do it for a price, provided he is never seen in the car, near the car, or smiling.',
      a: { t: 'Sign him', note: 'Costs £800K. European sales up 25% for 18 months, if anyone understands the advert', cost: 800e3, win: 0.6, fx: ['eu', 1.25, 3], bad: ['eu', 0.95, 1], yes: ['Mornay stares at the sea. The {c} sells out', 'He says one word, “Pourquoi?”, and the switchboard jams. European sales rise 25% for 18 months.'], no: ['Mornay’s advert is four minutes of rain', 'It has won a prize at Cannes and sold no cars. European sales fall 5% for six months.'] },
      b: { t: 'Non, merci', note: 'Free' } }
  ];

  // --- America: celebrities. car = who they suit best, first one in production wins. -------------------
  const STARS = [
    { id: 'kostas', name: 'Ari Kostas', job: 'bald, lollipop-sucking star of TV’s “Precinct Nine”', cost: 1.8e6, us: 1.45, car: ['princess', 'xj6', 'marina', 'mgb'],
      pitch: 'He will purr “Who’s your baby? The {c}, baby” at sixty million Americans. He wants the money, a lifetime supply of lollipops and no hills.', signed: 'His first advert is one raised eyebrow and a wink. The dealers are weeping with joy.',
      scandal: ['Kostas leaves casino at dawn, in a Cadillac', 'The face of the {c} was photographed at 5am in Las Vegas in a rival’s car. He told reporters: “It started, baby.”'],
      advert: 'Try the line “Even Ari cheats. He always comes home”' },
    { id: 'duke', name: 'Duke Danger', job: 'stunt rider in a star-spangled cape', cost: 1.2e6, us: 1.35, car: ['allegro', 'marina', 'maxi', 'mini', 'mgb'],
      pitch: 'He will jump a rocket motorcycle over fourteen {c}s, live on network television. His doctor has asked not to be named.', signed: 'Ticket sales are brisk. So are ambulance bookings.',
      scandal: ['Duke Danger clears eleven of fourteen {c}s', 'The other three broke his fall. He is suing you because they were “too soft”.'],
      advert: 'Try the line “The {c}: it caught Duke”' },
    { id: 'zoltan', name: 'The Amazing Zoltan', job: 'television psychic and bender of cutlery', cost: 900e3, us: 1.30, car: ['tr7', 'spitfire', 'mgb', 'tr6'],
      pitch: 'He will bend the gear lever of a {c} on a chat show, using only his mind. Your engineers say it often does that.', signed: 'He predicts great things. He also predicted Tuesday would be Wednesday.',
      scandal: ['Zoltan’s bent gear lever “was already bent”', 'A {c} owner in Ohio has produced one just like it, bent at the factory. Zoltan says he did not see this coming.'],
      advert: 'Try the line “Pre-bent for your convenience”' },
    { id: 'colt', name: 'Randy Colt', job: 'rhinestone cowboy with a number one record', cost: 1.5e6, us: 1.40, car: ['landrover', 'series3', 'rangerover', 'maxi', 'mgb'],
      pitch: 'He will sing “Nine Hundred Miles in a {c}”. It has fourteen verses. The car breaks down in eleven of them, but tenderly.', signed: 'The record is number six in Nashville and banned in Coventry.',
      scandal: ['Randy Colt has never met a horse', 'The singing cowboy turns out to be Norman Finkel, a dentist from New Jersey. He is allergic to hay.'],
      advert: 'Try the line “The {c}. At least the car is real”' },
    { id: 'florian', name: 'Florian', job: 'Las Vegas pianist, all sequins and candles', cost: 1.6e6, us: 1.40, car: ['xj6', 'xjs', 'etype', 'p6', 'mgb'],
      pitch: 'He wants a white {c} with a mink floor and a lit candelabra on the dashboard. He will play it, somehow, nightly.', signed: 'Las Vegas has never seen a {c} with a pedalboard before.',
      scandal: ['Florian’s {c} goes up in flames on stage', 'It was the candelabra, or possibly the wiring. The front row got the best tan in Nevada. His insurers would like a word.'],
      advert: 'Try the line “Hot. Too hot”' },
    { id: 'valiant', name: 'Chip Valiant', job: 'captain of a cancelled TV starship', cost: 1.0e6, us: 1.30, car: ['tr7', 'mgb', 'sd1', 'midget'],
      pitch: 'He will command a {c} to go to warp speed while pausing. Between. Every. Word. His fans own a great many T-shirts.', signed: 'The convention crowd salutes the {c}. Two of them can drive.',
      scandal: ['Chip Valiant loses his hair at 60mph', 'He put the roof down. The hairpiece left the {c} near Bakersfield and has been seen heading for Mexico. He denies it is his.'],
      advert: 'Try the line “Nothing else comes off”' }
  ];

  root.BLPapers = { GRIEVANCES, TRAITS, INTERVIEW, MINISTERS, DEMANDS, GAMBLES, STARS };
})(typeof globalThis !== 'undefined' ? globalThis : this);

<a href="https://ryanmark1867.github.io/british-leyland/"><img src="media/british-leyland-boss-gameplay-with-title.gif" alt="British Leyland Boss: the title screen, then the chairman refuses every pay demand and The Sun reports a strike" width="800"></a>

# British Leyland Boss

Run British Leyland from 1970 to 1979. Keep the unions, the Treasury and the customers just happy enough that there is a company left when Mrs Thatcher arrives.

## Play

Play online at <https://ryanmark1867.github.io/british-leyland/>, or open `index.html` in a browser. There is nothing to install or build. The game saves itself in the browser after every decision.

## Watch the demo

<a href="https://ryanmark1867.github.io/british-leyland/media/demo.mp4"><img src="media/demo-thumbnail.jpg" alt="Play the narrated demo video, 1 minute 23 seconds" width="640"></a>

A narrated tour, 1 minute 23 seconds. Click the picture to play it in your browser.

## Develop

| File | What it holds |
|---|---|
| `js/data.js` | Every number, car, factory, supplier, project and headline. Tune the game here. |
| `js/engine.js` | The rules. No interface code, so it runs in Node as well. |
| `js/cars.js` | A line drawing for each car, in centimetres. See [docs/ART-SOURCES.md](docs/ART-SOURCES.md). |
| `js/art.js` | Plughole, marque badges and the code that inks the drawings. |
| `js/map.js` | The Underground-style map, with zoom and drag. Motorways appear as they open. |
| `js/press.js` | The Mirror, Sun and Express front pages: mastheads, splashes and side stories. Real headlines are listed in [docs/NEWSPAPER-SOURCES.md](docs/NEWSPAPER-SOURCES.md). |
| `js/ui.js`, `css/style.css` | The interface. |
| `js/feedback.js` | The feedback button and form. Posts to a small relay that files GitHub issues: see [tools/feedback-relay](tools/feedback-relay/README.md). |
| `test/` | Rules and feedback tests: `node --test` |
| `tools/simulate.js` | Plays 300 games per strategy to check balance: `node tools/simulate.js` |

To use a photograph in place of a car drawing, add `photo: 'img/name.jpg'` to that car in `js/data.js`.

The online version is served by GitHub Pages from the root of `main`, so every push to `main` updates it.

## What is not from the brief

In `CONFIG`, numbers marked `SPEC` come from the design brief. The rest are draft assumptions:

- Yearly sales for the 1970 cars come from published production figures where we found them. Ten cars have yearly figures, ten are spread from published totals, and the Minor is an estimate. See [docs/SALES-SOURCES.md](docs/SALES-SOURCES.md).
- Each new car's sales forecast, uncertainty and development cost (`FORECASTS`). These are design values, not historical figures. The "As briefed" setting ignores them and uses the brief's flat numbers.
- The £200 profit per car on "Hard times", the default setting. The brief says £500.
- Which 1970 cars make money, and each new project's chance of making money.
- What each union perk costs and saves.
- Which supplier can stop which factory. The pairings are partly invented.
- Two projects per research site, three cars already in development in January 1970, and the running cost of suppliers you own.
- The three-day week costs 13% of output in 1H 1974.
- A bailout also happens if cash is below zero at year end.
- The five tests at the end of the game.
- Austin 3 Litre, Triumph Vitesse, Daimlers and badge-engineered variants are left out to fit three models per factory. Some Triumphs are placed at Speke for the same reason.
- Map positions around the Midlands are spread out so that sites can be clicked. Motorway routes and opening dates are approximate.
- Rival launches (`RIVALS`): the cars are real, but launch turns are approximate and the shares they take are design values. The 1970 cars' sales estimates already reflect real competition to some degree, so those cars are hit a little twice.
- Factory managers: the people are invented, and so are the rules for their skills, pay, sacking and poaching.
- The newspapers are parodies. Their headlines are for colour and change nothing. Headlines marked genuine really ran; every other story is invented.

"As briefed" has no rivals or managers, because the brief gives no figures for them.

British Leyland and the marque names belong to their respective owners. This is an unofficial fan project.

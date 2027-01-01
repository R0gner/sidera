# Sidera: rules for agents

What the game is: issue 1 (rules) and issue 2 (maps). How it is meant: strictly flat, very simple to look at, calm. The tension comes from the sky filling up, never from effects: nothing shakes, flashes or explodes. One place is loosened: when somebody has won the match it is bright, large and festive ("The end" below).

## The repository
- Everything on GitHub is in English, whatever language people write to their agents in: code, comments, docs, commit messages, issues, pull requests.
- Changes come as pull requests from a short branch. Look that the tests are green before a merge, `main` has to work at all times.
- No personal details, no addresses of machines at home, no secrets. No requests to other servers, no tracking. Whatever is not ours is named with its licence.
- What every game for the lobby keeps to: https://github.com/R0gner/couchgames/blob/main/docs/game-standard.md, its buttons: https://github.com/R0gner/couchgames/blob/main/docs/controls.md

## Code
- `src/sim/` are the rules: no DOM, no clock, no `Math.random()`, no packages. In go the places of those who have pressed, out come the state and events. Sine, arc tangent and lengths come from `src/sim/math.ts`, browsers differ in the last digit of their own. From outside it is imported through `src/sim/index.ts`, only tests look further in.
- The state is plain data. Whoever draws, sounds or shows pages only reads it, and reacts to events instead of comparing states.
- Numbers of the rules only in `src/sim/numbers.ts`, maps only in `src/sim/maps.ts`, colours and sizes of the picture only in `src/view/look.ts` (the pages get them as variables).
- Visible text only in `src/i18n/`, English and German from the start. As short as possible.
- `src/view/scene.ts` says what is to be seen, blended between two steps, `src/view/draw.ts` only paints it. Whatever moves belongs into the first, then `tests/unit/steady.test.ts` can look at it.
- The sky has the area of 160 x 90 in the shape of the window, 4:3 to 21:9 (`skyOf()`). It is part of the state of a round and does not change until the next one, which takes `match.shape`. Nothing may count on 160 or 90: `world.sky`. Maps are written down for 160 x 90, `planIn()` stretches them, and `tests/unit/maps.test.ts` plays each in five shapes.
- Planets that move have a `path` in their map, a `moon` in it circles around what goes that way. Whatever looks ahead asks `ahead()` or `placeOf()` and does not count on the speed of now. They are slower than half a star, their fields stay in the sky, and a body gets at most 3 into another field: `tests/unit/maps.test.ts`.
- Nothing shows where somebody would fly to or which circle they would get: seeing that is what the game is about.
- Rings turn up by chance (`src/sim/rings.ts`), best as a race, and are used once. A map only says how many there can be at the same time.
- The mode that people read as "Collision course" is called `billiards` in the code (`src/sim/billiards.ts`, `World.mode`). It is the harder one: everything bounces off everything, and what is dangerous stays so. It is looked at once in a step with a largest number of bounces, a pushed sphere has a largest speed, and what still touches is moved apart in the next step. `npm run balance -- --mode billiards`. In the mode normal nothing of it may run.
- A sphere that is drawn full is dangerous, anything less does nothing. Whatever changes that changes both the rule and the picture.
- No emojis and no symbol characters, icons as SVG in `src/ui/icons.ts`. No `else if`: tables, `switch` or early returns.
- On the first page and after a match a press belongs to whoever plays: it joins, a tap brings the next tail, and held it begins. After the last tail the place is free again, what closes a place stands beside it, and the left button of a controller leaves, so that one never joins. In a lobby nobody leaves there. Which tail somebody had is kept in `src/tails.ts`. So only arrows, stick, mouse, finger and Escape or Start choose something there. In the menu the usual buttons count.
- Left, right, up and down lead to what really lies there on the screen: `src/ui/ways.ts`, and `tests/e2e/ways.spec.ts` compares it on every page. A row with a value is turned with left and right.
- Everything works with one controller alone, with keys alone and with fingers alone, and a hint is only there while its button works.

## Look
- A chart of the sky from the 17th century: white and gold, printed on deep blue paper and coloured by hand. Strictly flat: lines, hatching and plain colour, no gradients, no glow, no shadows. Frames are the double line of old sheets. That of the sky has its degrees and lies exactly at the edge of the window: it shows what one bounces off. Nothing stands in it while a round goes on, no names and no points, only the sign of the menu behind everything that moves. Before a round the figures have labels. Titles are in Fell, everything else in Alegreya.
- **Fine and consistent.** Everything is drawn with lines as thin as those on a planet (`SIZES.line`), there are no thick dark edges. It was tried bolder (#20) and decided against (#24): the pieces looked like a comic on a finely drawn chart.
- **White is free, a colour is a player.** A free sphere is filled with the cream of the print, one that is taken has the colour of whoever has it, and while it does nothing yet the colour comes over it little by little and some white is left. There are no signs: a player is a colour and a tail, and a name in the table, with their small comet beside it (`portrait()`).
- How a sphere looks is chosen in the design lab (`SPHERES` in `src/view/spheres.ts`): plain, moons, globes or satellites, for everybody at this screen. The disc is the same in all of them, what lies around it is thin and faint, and while one does nothing yet some white is left in each.
- The design lab lies in the menu: a list of rows in `items` of `src/game.ts`, kept with the other options, and a sample above it (`sampler()` in `src/view/draw.ts`). Something else to try out is another row there, and goes again with what was not chosen.
- The ring is a fine compass in gold. `tests/e2e/squint.spec.ts` looks that it and the free spheres are brighter than anything of the chart, `tools/looks/clear.mjs` shows it.
- New spheres drift in from outside of the edge as slowly as all others, and nothing says so: no circle, no arrow, no tone. One should hardly notice that there are more and more of them.
- A planet is pressed in where a player hits it, and swings out. Spheres do not move it. How deep is a length and no part of its size (`DENT`), so the giants hardly move. Only the picture does that, from the event `bounce`, counted in steps.
- `src/view/atlas.ts` paints it, `figure.ts` what one plays, and nobody else paints it: a comet, whose head is the same for everybody and exactly what touches (`COMET.head` is `STAR.size`), with one of eight tails (`TAILS`). A tail is so transparent that a sphere can be read through it, and none is longer or wider than the others, so none is an advantage, `brush.ts` has the plain shapes, `look.ts` all colours and sizes. What does not move belongs into `ground()`: it is painted once for a window.
- Everybody gets one of the eight colours of the chart, in a lobby the one nearest to their own: `colorsOf()` in `src/seats.ts`.
- Moments are soft and come from the chart: a circle as from a drop where a sphere is taken, a compass that swings round, a small fixed star where somebody went out, the rays of the sun for whoever is left. How far each of them is says `scene.ts`, in steps of the round and not by the clock, so that it waits in a pause.
- `tools/looks/end.mjs` shows the end of a round and of a match, the time running on from picture to picture.
- `tools/looks/pages.mjs` makes a picture of every page in four windows, `tools/looks/moments.mjs` a sheet of every moment, enlarged. `npm run firefox` plays the finished game in the real Firefox, with controllers it does not know.

## The end
- After a round the points arrive one by one, all players at once, then whoever has overtaken moves up, then whoever could win with the next round gets a mark. When what happens stands in `TALLY` (`src/sim/numbers.ts`), what the table shows at a moment in `rowsOf()` (`src/view/tally.ts`), and `pages.ts` only sets it. It counts `match.past`, steps and not the clock, so it waits in a pause, and every point has its sound through the event `count`.
- When somebody has won the match, `src/view/triumph.ts` celebrates: their figure large, rays of gold over the whole window, small stars, the others around them, a full chord and a melody. This is the only place that may be bright, large and festive. Even here the picture as a whole never shakes or flashes: everything grows, turns and fades. An old phone has to keep up, so the number of stars is fixed, and there are no filters.
- Nothing can be chosen before `GLORY.table`, or whoever still presses would press the celebration away. Then the table and the choices come in below, and it goes on quietly behind them.
- The figures come from `figure()` and `wake()` here as well, never from drawings of their own.

## Music
- There are two until one is chosen in the design lab: `src/music/before/`, single tones that come when they like, and `src/music/new/`, a piece. `src/music/musics.ts` is the list of them. What is not chosen goes with its folder, its line in that list, its test (`before.test.ts` or `music.test.ts`) and, as only one is left, the row in the lab. Both share `make.ts`, which makes every tone once at the beginning, with its room, and `play.ts`, which only starts finished tones: oscillators, filters and echoes while it plays are too much for an old phone. `src/sound.ts` lets one go over into the other.
- Two rules for the piece, whatever changes: **there is a piece** that one recognises, and nothing in it comes by chance. **Every other tone is somebody's doing.** So what nobody has done (a ring that turns up, a sphere that comes in) makes no sound.
- The piece stands in `src/music/new/piece.ts`, as notes: eight bars of 12/8 at 84 beats, in B minor over a D that never stops. The chord on D itself is only heard when somebody has won. `STEPS` says how loud each part is from step to step, `ALONE` what is left of it with two.
- `score.ts` next to it decides which step plays (`GROWS`, `FROM`: it only ever goes up, and only at the beginning of a bar) and what an action sounds like. It knows no sound, no clock and no chance. What people do is clear glass above the piece, in tones of `LADDER` that fit to every chord. It waits for the next sixteenth, at most `WAIT`, and the piece steps back for it. A dash and being out never wait.
- `glass.ts` has the sounds: felt for the piece, struck glass for the people.
- After a change: `npm run music`, which plays real rounds of 2, 4 and 8, the menu, the end of a match and the steps one after another into files, measures them, and writes down what happens when. Rounds are about -20 LUFS with no peak above -2 dB, and quiet and full about 5 LU apart. `npm run music -- <folder> round-4 --piece --people` puts both into files of their own, so that one can measure how clearly somebody is heard. Any kind of tone works like that: `--bass`. With `--before` it plays the other music.

## Online
- How it gets there, what the page may do and what the machine that hosts it provides: `deploy/README.md`. The address is only in `deploy/address.mjs`.
- No inline scripts, no `style="..."` in HTML that is put together as text, no other servers: the headers forbid it. `npm run release` builds everything as it will be online and plays on it.
- A new version comes by itself: `src/update.ts` looks whether there is one and fetches it, `src/game.ts` loads the page anew at a quiet moment (first page, after the points of a round, a choice after a match), and `src/kept.ts` has what goes on, checked as if anybody had written it. A new field that has to survive belongs there, and never the sky of a round. Nothing is fetched while a match goes on that it needs, `tests/e2e/renew.spec.ts` takes the server away.
- What a page tells the server by itself does not count as playing, only a match in which somebody has pressed something: `src/playing.ts`.

## Trying and testing
- `npm run dev`: http://localhost:5207. `npm run lobby`: the same in a test lobby, http://localhost:5208. Stop what you have started.
- **Before every commit:** `npm run check`, types and unit tests.
- `npm run test:browser`, one file with `npm run test:browser -- lobby`. It takes its own port and two workers, and the processor draws: no real graphics chip in tests. `window.sidera` is the game there, `sidera.skip(steps)` goes on without waiting.
- `npm run balance`: computer players play hundreds of matches in under a minute, tables for 2, 4 and 8. `--maps` for each map, `--grade`, `--players`, `--matches`. Look at it before and after a change of a number, a map or the computer players: a round begins with 5 spheres, most last 30 to 80 seconds and the middle is near 50, hardly anybody out in the first five, no start that wins more often.

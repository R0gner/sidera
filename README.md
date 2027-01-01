# Sidera

One screen, one sky, one to eight people, and everybody has exactly one button.

Everybody is a small star that never stops. Inside the field of a planet the button holds on, and pressed again it lets go. Outside it is a dash in which nothing can hurt you. Free spheres become yours when you fly through them, those of others put you out, and then yours go to whoever owned that one. More and more spheres come into the sky. The last star in it wins the round.

**Collision course** is the harder mode, in the first row of the first page: everything bounces off everything. Spheres knock each other away, and whoever flies into one that is free or their own bounces off it and sends it flying. Those of others still put you out.

**The voyage** is for everybody together, also for one alone: choose Together on the first page. From one side of the sky to the goal on the other, level by level, ten in each world, and every level has something of its own: streams, planets that move, a beacon that brings everybody back, a hunter, a storm. In the second world it goes through wormholes, and at its end a snake waits whose last link one has to catch three times. The third one is clockwork: moons, wheels, turnstiles, lighthouses, and a clock with two hands of light. The fourth is a table to play on: bumpers, balls to push, locks that only a ball opens, and a colossus with three shells. In the fifth it gets dark: one only sees what is near, suns flare up, and at the end the sky itself closes in. Whatever has thorns is hostile for everybody, and one at the goal is enough. If all are out the level begins again at once.

```
npm install
npm run dev            # http://localhost:5207
npm run lobby          # the same in a test lobby with pretended people, http://localhost:5208
npm run check          # types and unit tests
npm run test:browser   # in Chrome
npm run server         # as it is online, http://localhost:8091
npm run firefox        # the finished game in the real Firefox, needs geckodriver
npm run music          # plays rounds into test-results/music and measures how loud they are, needs ffmpeg
npm run levels         # proves that every level of the voyage can be done alone in every sky, and says how hard it is
npm run balance        # computer players say how long rounds take and whether the maps are fair
```

Press any key, any button of a controller, or tap a place: that is your button. Hold it to start. It also runs in the lobby of [Couchgames](https://github.com/couchgames-gg/couchgames), with phones as controllers.

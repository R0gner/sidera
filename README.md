# Sidera

One screen, one sky, one to eight people, and everybody has exactly one button.

Everybody is a small star that never stops. Inside the field of a planet the button holds on, and pressed again it lets go. Outside it is a dash in which nothing can hurt you. Free spheres become yours when you fly through them, those of others put you out, and then yours go to whoever owned that one. More and more spheres come into the sky. The last star in it wins the round.

```
npm install
npm run dev            # http://localhost:5207
npm run lobby          # the same in a test lobby with pretended people, http://localhost:5208
npm run check          # types and unit tests
npm run test:browser   # in Chrome
npm run server         # as it is online, http://localhost:8091
npm run firefox        # the finished game in the real Firefox, needs geckodriver
npm run music          # plays rounds into test-results/music and measures how loud they are, needs ffmpeg
npm run balance        # computer players say how long rounds take and whether the maps are fair
```

Press any key, any button of a controller, or tap a place: that is your button. Hold it to start. It also runs in the lobby of [Couchgames](https://github.com/R0gner/couchgames), with phones as controllers.

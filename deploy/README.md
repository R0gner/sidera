# How Sidera gets online

Every merge into `main` becomes a finished build once its tests are green (`.github/workflows/publish.yml`). Of many quick merges only the newest counts. GitHub only builds: the machine that hosts the game looks for finished builds and fetches them, so no key of it is on GitHub. The address is in `address.mjs`, and its `/version.json` says which commit is online.

There are no rooms and no connection between devices: a match runs completely in one page. So a new version never breaks a running match and need not wait for anybody. A page that is open looks every half minute and after every round whether `/version.json` says another `build` than it has itself (`<meta name="build">`, written by `release.mjs`), fetches it, and loads itself anew between two rounds (`src/update.ts`).

## A build

The artifact `release-<attempt>` of the run "Publish", a zip below 1 MB:

| | |
|---|---|
| `web/` | The page. Files in `web/assets/` have a hash in their name, the others have not. |
| `web/version.json` | `{ build, commit }` |
| `server.mjs` | The server: one file, no `node_modules`, no database, writes nothing |

## What the machine that hosts it provides

1. **Node 22 or newer** for `server.mjs`, best in a container without network, without rights to write anything but its socket. 64 MB of memory are plenty.
   - `SOCKET`: the Unix socket to listen on. Without it `PORT` of localhost.
   - `PAGE`: the folder `web/`, then the server hands out the files as well, with all headers. Left out, the web server in front does that and sends the headers of `headers.mjs` and its `cacheOf()`.
2. **A web server in front** with HTTPS for the address: controllers, full screen and the app on the home screen need it. At least `/playing` (POST) goes to the server. No `X-Frame-Options`, otherwise the lobby cannot show the game. `/healthz` need not be reachable from outside.
3. **Something that looks for builds**: takes only artifacts that `publish.yml` has made on `main` of this repository, checks who started it, and swaps page and server together.
   - Before that it asks `/healthz`: `{ ok, build, playing }`. It may wait while `playing` is more than 0, but it need not: nothing that runs in a page needs the server.
   - After that `/healthz` has to say the new `build`, otherwise the version before comes back.
   - Files in `web/assets/` of the version before stay for a week: a page that is just being loaded still finds them.
4. Once it is online: the entry in the list of the lobby, see `docs/first-game.md` of Couchgames, part 6.

**`playing`** is the number of pages in which a match goes on and somebody has pressed something within the last minute. They say so every 20 seconds, with a number they have made up, and are forgotten after 50. It is kept in memory only. No names, no addresses, no log.

## Trying it here

`npm run release` builds all of this and plays on it in Chrome, with the server and the headers it will have. `npm run server` starts it at http://localhost:8091.

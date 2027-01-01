# Rules for agents

- Everything on GitHub is in English, whatever language people write to their agents in: code, comments, docs, commit messages, issues, pull requests.
- The game has English and German from its first version. No visible text outside of `src/texts.ts`.
- What every game for the lobby keeps to: https://github.com/R0gner/couchgames/blob/main/docs/game-standard.md, and how it talks to the lobby: https://github.com/R0gner/couchgames/blob/main/docs/platform.md
- `src/rules.ts` is free of the DOM, the clock and `Math.random()`.
- No requests to other servers, no tracking. Pictures and sounds have a free licence, and it is named.
- Before every commit: `npm run types && npm test && npm run test:lobby`

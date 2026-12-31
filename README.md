# todo

A todo list. `npm ci --ignore-scripts`, then `npm run dev` to use it and `npm run verify` to check it.

- `src/core` holds the rules of the app. It has no clock, no browser and no network.
- `tests/` checks the rules. `checks/` clicks around in the built app at random.
- `src/remote.ts` is the only file that talks to the server. `db/migrations` is what was run there, and `db/undo` is the way back.
- `main` is online at https://barry-napier.github.io/todo/.
- Only issues that Barry wrote and labelled `ready` are worked on. Nothing here takes pull requests.
- Never put keys or personal data in this repository. It is public.

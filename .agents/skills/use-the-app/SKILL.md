---
name: use-the-app
description: How to run this app and check it by using it. Read when building or reviewing.
---
- `npm run verify` runs everything: tests, types, lint, build, then random clicks in the built app.
- `npm run dev` serves it with live changes.
- If the random clicks break a rule, the steps that broke it are in the output. Repeat them as a test before fixing it.
- The rules for the random clicks are in `checks/rules.ts`. A new kind of thing on the page needs a rule there.

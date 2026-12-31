---
name: principles
description: How code in this app is written. Read before building.
---
- What the app decides goes in `src/core`, as plain functions. What it shows goes outside it.
- Pass in the time, random values and saved data. `src/core` never fetches them.
- Put text from people on the page with `textContent`, never as HTML.
- Everything works with a keyboard and at the width of a phone.
- No new libraries.

// Serves the built app and lets Bombadil click around in it.
// Exit code: 0 clean, 1 a rule was broken, 75 could not tell.
import { spawn } from "node:child_process";
import { preview } from "vite";

const seconds = 20;
const server = await preview({ logLevel: "warn", preview: { host: "127.0.0.1", port: 4100, strictPort: false } });
const child = spawn("bombadil", ["browser", "test", "--headless", "--exit-on-violation", "--no-screenshots",
  "--time-limit", `${seconds}s`, server.resolvedUrls.local[0], "checks/rules.ts"], { stdio: "inherit" });
const code = await new Promise((resolve) => child.on("error", (e) => { console.error(e); resolve(null); }).on("close", resolve));
await server.close();
// Bombadil's own codes: 0 clean, 2 a rule was broken, anything else means it could not run.
process.exit({ 0: 0, 2: 1 }[code] ?? 75);

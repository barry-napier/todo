// What must always be true, whatever is clicked. Bombadil clicks at random and looks for a way to break these.
import { always } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";

// Its own rules: no crashes, no errors in the console, no failed pages.
export * from "@antithesishq/bombadil/browser/defaults";

const summary = extract((state) => state.document.querySelector("#summary")?.textContent ?? null);
const loaded = extract((state) => state.document.readyState === "complete");

export const alwaysSaysHowMuchIsLeft = always(() => !loaded.current || Boolean(summary.current?.trim()));

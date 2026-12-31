// What must always be true, whatever is clicked. Bombadil clicks at random and looks for a way to break these.
import { always } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";

// Its own rules: no crashes, no errors in the console, no failed pages.
export * from "@antithesishq/bombadil/browser/defaults";

const loaded = extract((state) => state.document.readyState === "complete");
const summary = extract((state) => state.document.querySelector("#summary")?.textContent ?? "");
const problem = extract((state) => state.document.querySelector("#problem")?.textContent ?? "");
const shown = extract((state) => [...state.document.querySelectorAll("#list li")].map((item) => ({
  editing: item.querySelector("form") !== null,
  done: item.querySelector<HTMLInputElement>("input[type=checkbox]")?.checked ?? false,
  text: item.querySelector("label span")?.textContent ?? "",
})));
const saved = extract((state) => JSON.parse(state.window.localStorage.getItem("todos") ?? "[]") as { text: string; done: boolean }[]);

export const nothingIsUnsaved = always(() => !loaded.current || problem.current === "");

export const theSummaryIsRight = always(() => {
  if (!loaded.current) return true;
  const left = saved.current.filter((todo) => !todo.done).length;
  const right = saved.current.length === 0 ? "Nothing to do. Enjoy it." : left === 0 ? "All done." : `${String(left)} left to do.`;
  return summary.current === right;
});

export const theListIsWhatIsSaved = always(() => !loaded.current || (shown.current.length === saved.current.length &&
  shown.current.every((item, i) => item.editing || (item.text === saved.current[i]?.text && item.done === saved.current[i].done))));

export const noItemIsBlank = always(() => shown.current.every((item) => item.editing || item.text.trim() !== ""));

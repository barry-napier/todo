import { addTodo, changeSaved, describeList, loadTodos, SAVED, type Todo } from "./core/list.ts";

function find<T extends Element>(selector: string, kind: new () => T): T {
  const found = document.querySelector(selector);
  if (!(found instanceof kind)) throw new Error(`${selector} is not on the page`);
  return found;
}
const summary = find("#summary", HTMLElement);
const problem = find("#problem", HTMLElement);
const list = find("#list", HTMLUListElement);
const form = find("#add", HTMLFormElement);
const input = find("#add input", HTMLInputElement);

let todos: readonly Todo[] = [];
let canSave = true;

function show(): void {
  summary.textContent = describeList(todos);
  list.replaceChildren(...todos.map((todo) => {
    const item = document.createElement("li");
    item.textContent = todo.text;
    return item;
  }));
}

// From here on the list lives on this page only. Saving again later could write over a good list.
function stopSaving(): void {
  canSave = false;
  problem.textContent = "This browser cannot save your list. Changes from now on will be gone when you close the app.";
}

function load(): void {
  try {
    todos = loadTodos(localStorage);
  } catch {
    stopSaving();
  }
  show();
}

function change(next: (todos: readonly Todo[]) => readonly Todo[]): void {
  try {
    todos = canSave ? changeSaved(localStorage, next) : next(todos);
  } catch {
    todos = next(todos);
    stopSaving();
  }
  show();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const item = { id: crypto.randomUUID(), text: input.value };
  change((now) => addTodo(now, item));
  input.value = "";
  input.focus();
});

// Another tab changed the list.
addEventListener("storage", (event) => {
  if (canSave && (event.key === SAVED || event.key === null)) load();
});

load();

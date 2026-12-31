import { addTodo, changeSaved, describeList, loadTodos, SAVED, tickTodo, type Todo } from "./core/list.ts";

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
  // The list is built again each time, so put the keyboard back where it was.
  const focused = document.activeElement?.id;
  list.replaceChildren(...todos.map(row));
  if (focused) document.getElementById(focused)?.focus();
}

function row(todo: Todo): HTMLLIElement {
  const item = document.createElement("li"), label = document.createElement("label");
  const box = document.createElement("input"), text = document.createElement("span");
  box.type = "checkbox";
  box.id = `tick-${todo.id}`;
  box.checked = todo.done;
  box.addEventListener("change", () => {
    const done = box.checked;
    change((now) => tickTodo(now, todo.id, done));
  });
  text.textContent = todo.text;
  label.append(box, text);
  item.append(label);
  return item;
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

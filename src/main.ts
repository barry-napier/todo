import { addTodo, changeSaved, describeDue, describeList, editTodo, loadTodos, putBack, type Removed, removeTodo, SAVED, setDue, tickTodo, type Todo } from "./core/list.ts";

function find<T extends Element>(selector: string, kind: new () => T): T {
  const found = document.querySelector(selector);
  if (!(found instanceof kind)) throw new Error(`${selector} is not on the page`);
  return found;
}
const summary = find("#summary", HTMLElement);
const problem = find("#problem", HTMLElement);
const undo = find("#undo", HTMLElement);
const undoText = find("#undo span", HTMLElement);
const undoButton = find("#undo button", HTMLButtonElement);
const list = find("#list", HTMLUListElement);
const form = find("#add", HTMLFormElement);
const input = find("#add input", HTMLInputElement);

interface Draft {
  id: string;
  text: string;
  due: string;
}

let todos: readonly Todo[] = [];
let canSave = true;
let editing: Draft | null = null;
let deleted: Removed | null = null;

let shownOn = "";

// Today on this device's own calendar.
function today(): string {
  const now = new Date(), two = (n: number) => String(n).padStart(2, "0");
  return `${String(now.getFullYear())}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function show(): void {
  shownOn = today();
  summary.textContent = describeList(todos);
  undo.hidden = !deleted;
  undoText.textContent = deleted ? `Deleted “${deleted.todo.text}”.` : "";
  // The list is built again each time, so put the keyboard back where it was.
  const focused = document.activeElement?.id;
  list.replaceChildren(...todos.map((todo) => (editing?.id === todo.id ? editRow(editing) : row(todo))));
  if (focused) focus(focused);
}

function focus(id: string): void {
  document.getElementById(id)?.focus();
}

function button(text: string, id: string, label: string, press: () => void): HTMLButtonElement {
  const made = document.createElement("button");
  made.type = "button";
  made.id = id;
  made.textContent = text;
  made.setAttribute("aria-label", label);
  made.addEventListener("click", press);
  return made;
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
  const says = describeDue(todo, shownOn);
  if (says) {
    const due = document.createElement("small");
    due.textContent = says;
    due.classList.toggle("overdue", says === "Overdue");
    label.append(due);
  }
  item.append(label, button("Edit", `edit-${todo.id}`, `Edit ${todo.text}`, () => {
    editing = { id: todo.id, text: todo.text, due: todo.due ?? "" };
    show();
    focus(`text-${todo.id}`);
  }), button("Delete", `delete-${todo.id}`, `Delete ${todo.text}`, () => {
    let removed: Removed | null = null;
    change((now) => {
      const result = removeTodo(now, todo.id);
      removed = result.removed;
      return result.todos;
    });
    deleted = removed;
    show();
    undoButton.focus();
  }));
  return item;
}

function editRow(draft: Draft): HTMLLIElement {
  const item = document.createElement("li"), edit = document.createElement("form");
  const text = document.createElement("input"), save = document.createElement("button");
  const close = () => {
    editing = null;
    show();
    focus(`edit-${draft.id}`);
  };
  text.id = `text-${draft.id}`;
  text.value = draft.text;
  text.autocomplete = "off";
  text.setAttribute("aria-label", "Change the text");
  text.addEventListener("input", () => { draft.text = text.value; });
  const due = document.createElement("input");
  due.type = "date";
  due.id = `due-${draft.id}`;
  due.min = "1900-01-01";
  due.max = "9999-12-31";
  due.value = draft.due;
  due.setAttribute("aria-label", "Due date");
  due.addEventListener("input", () => { draft.due = due.value; });
  save.textContent = "Save";
  edit.addEventListener("submit", (event) => {
    event.preventDefault();
    change((now) => setDue(editTodo(now, draft.id, draft.text), draft.id, draft.due || null));
    close();
  });
  edit.addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
  edit.append(text, due, save, button("Cancel", `cancel-${draft.id}`, "Cancel the change", close));
  item.append(edit);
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

undoButton.addEventListener("click", () => {
  const removed = deleted;
  if (!removed) return;
  deleted = null;
  change((now) => putBack(now, removed));
  focus(`tick-${removed.todo.id}`);
});

// Another tab changed the list. Undo goes, because the last delete may now be one made over there.
addEventListener("storage", (event) => {
  if (canSave && (event.key === SAVED || event.key === null)) {
    deleted = null;
    load();
  }
});

load();
// The app may still be open when the day changes.
setInterval(() => { if (shownOn !== today()) show(); }, 1_000);

import { type Change, changeSaved, isTodo, loadTodos, type Storage, saveTodos, type Todo } from "./list.ts";

// What is remembered about an item besides the item. Kept after it is deleted, so that other devices hear about it.
interface Mark {
  made: number; // When it was added. The list is in this order.
  changed: number; // When it last changed. The latest change wins.
  deleted: boolean;
}

export type Item = Todo & Mark;
type Marks = Record<string, Mark>;

const MARKS = "todos-marks";
const BACKUP = "todos-before-sync";

// Changes the saved list, and remembers when each item changed.
export function changeAndMark(storage: Storage, change: Change, now: number): readonly Todo[] {
  return changeSaved(storage, change, (before, after) => {
    const marks = loadMarks(storage, before), old = new Map(before.map((todo) => [todo.id, JSON.stringify(todo)]));
    const mark = (id: string, deleted: boolean) => {
      const known = marks[id], last = Math.max(0, ...Object.values(marks).map(({ made }) => made));
      // Later than the item's last change, even if this device's clock is slow.
      marks[id] = { made: known?.made ?? Math.max(now, last + 1), changed: Math.max(now, (known?.changed ?? 0) + 1), deleted };
    };
    for (const todo of after) if (old.get(todo.id) !== JSON.stringify(todo)) mark(todo.id, false);
    const left = new Set(after.map(({ id }) => id));
    for (const { id } of before) if (!left.has(id)) mark(id, true);
    // Before the list itself. If only the marks are saved, an item still in the list still counts as there.
    saveMarks(storage, marks);
  });
}

// Sends everything this device knows, and takes in what the server says. If it fails, nothing here changes.
export async function syncOnce(storage: Storage, send: (items: readonly Item[]) => Promise<unknown>): Promise<void> {
  const todos = loadTodos(storage), marks = loadMarks(storage, todos);
  if (storage.getItem(BACKUP) === null) storage.setItem(BACKUP, JSON.stringify(todos));
  const sent = new Map(together(todos, marks).map((item) => [item.id, item]));
  const reply = await send([...sent.values()]);
  if (!Array.isArray(reply) || !reply.every(isItem)) throw new Error("The server's answer makes no sense");

  const now = loadTodos(storage);
  const items = new Map(together(now, loadMarks(storage, now)).map((item) => [item.id, item]));
  for (const item of reply) {
    const mine = items.get(item.id);
    // Changed here while the answer was on its way: it goes with the next sync.
    if (!mine || mine.changed === sent.get(item.id)?.changed) items.set(item.id, item);
  }
  const all = [...items.values()].sort((a, b) => a.made - b.made || (a.id < b.id ? -1 : 1));
  saveMarks(storage, Object.fromEntries(all.map(({ id, made, changed, deleted }) => [id, { made, changed, deleted }])));
  saveTodos(storage, all.filter((item) => !item.deleted).map(toTodo));
}

function together(todos: readonly Todo[], marks: Marks): Item[] {
  const shown = todos.map((todo, i) => ({ ...todo, ...(marks[todo.id] ?? { made: i, changed: 0 }), deleted: false }));
  const ids = new Set(todos.map(({ id }) => id));
  const gone = Object.entries(marks).filter(([id]) => !ids.has(id)).map(([id, mark]) => ({ id, text: "", done: false, ...mark, deleted: true }));
  return [...shown, ...gone];
}

function toTodo({ id, text, done, due }: Item): Todo {
  return { id, text, done, ...(due === undefined ? {} : { due }) };
}

function saveMarks(storage: Storage, marks: Marks): void {
  storage.setItem(MARKS, JSON.stringify(marks));
}

// Items from before there were marks get one that keeps their order and loses to any real change.
function loadMarks(storage: Storage, todos: readonly Todo[]): Marks {
  let marks: Marks = {};
  try {
    const value: unknown = JSON.parse(storage.getItem(MARKS) ?? "{}");
    if (typeof value === "object" && value !== null && !Array.isArray(value) && Object.values(value).every(isMark)) marks = value as Marks;
  } catch {
    // Unreadable marks only cost the times of changes, never an item.
  }
  let made = 0;
  for (const { id } of todos) {
    marks[id] ??= { made: made + 1, changed: 0, deleted: false };
    made = marks[id].made;
  }
  return marks;
}

function isMark(value: unknown): value is Mark {
  if (typeof value !== "object" || value === null) return false;
  const { made, changed, deleted } = value as Partial<Record<keyof Mark, unknown>>;
  return Number.isSafeInteger(made) && Number.isSafeInteger(changed) && typeof deleted === "boolean";
}

function isItem(value: unknown): value is Item {
  return isTodo(value) && isMark(value);
}

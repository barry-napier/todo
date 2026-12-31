export interface Todo {
  id: string;
  text: string;
  done: boolean;
}

// The parts of localStorage that saving needs.
export type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

export const SAVED = "todos";

// The line above the list.
export function describeList(todos: readonly Todo[]): string {
  const left = todos.filter((todo) => !todo.done).length;
  if (todos.length === 0) return "Nothing to do. Enjoy it.";
  return left === 0 ? "All done." : `${String(left)} left to do.`;
}

export function addTodo(todos: readonly Todo[], { id, text }: { id: string; text: string }): readonly Todo[] {
  const trimmed = text.trim();
  return trimmed ? [...todos, { id, text: trimmed, done: false }] : todos;
}

export function tickTodo(todos: readonly Todo[], id: string, done: boolean): readonly Todo[] {
  return todos.map((todo) => (todo.id === id ? { ...todo, done } : todo));
}

export function editTodo(todos: readonly Todo[], id: string, text: string): readonly Todo[] {
  const trimmed = text.trim();
  return trimmed ? todos.map((todo) => (todo.id === id ? { ...todo, text: trimmed } : todo)) : todos;
}

// What Undo needs to put a deleted item back.
export interface Removed {
  todo: Todo;
  place: number;
}

export function removeTodo(todos: readonly Todo[], id: string): { todos: readonly Todo[]; removed: Removed | null } {
  const place = todos.findIndex((todo) => todo.id === id), todo = todos[place];
  return todo ? { todos: todos.toSpliced(place, 1), removed: { todo, place } } : { todos, removed: null };
}

export function putBack(todos: readonly Todo[], { todo, place }: Removed): readonly Todo[] {
  return todos.some(({ id }) => id === todo.id) ? todos : todos.toSpliced(place, 0, todo);
}

export function saveTodos(storage: Storage, todos: readonly Todo[]): void {
  storage.setItem(SAVED, JSON.stringify(todos));
}

// Changes the list as it is saved now, because another tab may have changed it since this one last looked.
export function changeSaved(storage: Storage, change: (todos: readonly Todo[]) => readonly Todo[]): readonly Todo[] {
  const before = loadTodos(storage), after = change(before);
  if (after !== before) saveTodos(storage, after);
  return after;
}

// A list that cannot be read is moved to its own place, so that saving does not write over it.
export function loadTodos(storage: Storage): readonly Todo[] {
  const saved = storage.getItem(SAVED);
  if (saved === null) return [];
  const todos = parse(saved);
  if (todos) return todos;
  let copy = 1;
  while (storage.getItem(`${SAVED}-unreadable-${String(copy)}`) !== null) copy++;
  storage.setItem(`${SAVED}-unreadable-${String(copy)}`, saved);
  saveTodos(storage, []);
  return [];
}

function parse(saved: string): readonly Todo[] | null {
  try {
    const value: unknown = JSON.parse(saved);
    return Array.isArray(value) && value.every(isTodo) ? value : null;
  } catch {
    return null;
  }
}

function isTodo(value: unknown): value is Todo {
  if (typeof value !== "object" || value === null) return false;
  const { id, text, done } = value as Partial<Record<keyof Todo, unknown>>;
  return typeof id === "string" && typeof text === "string" && typeof done === "boolean";
}

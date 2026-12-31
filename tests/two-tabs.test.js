import assert from "node:assert/strict";
import { test } from "node:test";
import { addTodo, changeSaved, loadTodos } from "../src/core/list.ts";

const storage = () => {
  const items = new Map();
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
};
const add = (text) => (todos) => addTodo(todos, { id: text, text });

test("an item added in another tab is not lost", () => {
  const shared = storage();
  changeSaved(shared, add("Buy milk"));
  changeSaved(shared, add("   "));
  changeSaved(shared, add("Post letter"));
  assert.deepEqual(loadTodos(shared).map((t) => t.text), ["Buy milk", "Post letter"]);
});

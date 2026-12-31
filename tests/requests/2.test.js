// Picked: addTodo(todos, { id, text }) gives the new list, and saveTodos/loadTodos(storage) use anything shaped like localStorage.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as list from "../../src/core/list.ts";

const add = (todos, text, id = text) => {
  assert.equal(typeof list.addTodo, "function", "there is no way to add an item");
  return list.addTodo(todos, { id, text });
};
const fakeStorage = (start = {}) => {
  const items = new Map(Object.entries(start));
  return { items, getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, String(value)) };
};
const load = (storage) => {
  assert.equal(typeof list.loadTodos, "function", "there is no saved list");
  return list.loadTodos(storage);
};

test('Adding "Buy milk" to an empty list gives one unfinished item called "Buy milk".', () => {
  const todos = add([], "Buy milk");
  assert.equal(todos.length, 1);
  assert.equal(todos[0].text, "Buy milk");
  assert.equal(todos[0].done, false);
});

test("A new item goes to the bottom of the list.", () => {
  const todos = add(add(add([], "Buy milk"), "Post letter"), "Call Mum");
  assert.deepEqual(todos.map((t) => t.text), ["Buy milk", "Post letter", "Call Mum"]);
});

test("Spaces before and after the text are removed.", () =>
  assert.equal(add([], "  Buy  milk ")[0].text, "Buy  milk"));

test("Adding only spaces changes nothing.", () => {
  const before = add([], "Buy milk");
  assert.deepEqual(add(before, "   "), before);
  assert.deepEqual(add(before, ""), before);
});

test("A saved list loads back exactly as it was.", () => {
  const storage = fakeStorage(), todos = add(add([], 'Buy "oat" milk 🥛', "1"), "Buy milk", "2");
  assert.deepEqual(load(storage), []);
  list.saveTodos(storage, todos);
  assert.deepEqual(load(storage), todos);
  list.saveTodos(storage, []);
  assert.deepEqual(load(storage), []);
});

test("A saved list that cannot be read is kept to one side, and the app starts with an empty list.", () => {
  const storage = fakeStorage();
  load(storage);
  list.saveTodos(storage, add([], "Buy milk"));
  const [key] = [...storage.items.keys()];
  for (const broken of ['[{"id":"1","te', '{"a":1}', '[{"id":"1"}]']) {
    storage.setItem(key, broken);
    assert.deepEqual(load(storage), []);
    list.saveTodos(storage, add([], "Post letter"));
    assert.deepEqual(load(storage).map((t) => t.text), ["Post letter"]);
  }
  const kept = [...storage.items.values()];
  for (const broken of ['[{"id":"1","te', '{"a":1}', '[{"id":"1"}]']) assert.ok(kept.includes(broken), `lost: ${broken}`);
});

test('An empty list says "Nothing to do. Enjoy it."', () =>
  assert.equal(list.describeList([]), "Nothing to do. Enjoy it."));

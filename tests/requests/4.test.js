// Picked: editTodo(todos, id, text) gives the new list. removeTodo(todos, id) gives { todos, removed }, and putBack(todos, removed) is Undo.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as list from "../../src/core/list.ts";

const item = (id, text, done = false) => ({ id, text, done });
const call = (name, ...args) => {
  assert.equal(typeof list[name], "function", `there is no ${name}`);
  return list[name](...args);
};
const three = [item("1", "Post letter"), item("2", "Buy milk", true), item("3", "Buy milk")];

test('Changing "Buy milk" to "Buy oat milk" keeps its place and whether it is finished.', () =>
  assert.deepEqual(call("editTodo", three, "2", "Buy oat milk"), [three[0], item("2", "Buy oat milk", true), three[2]]));

test("Spaces before and after the new text are removed.", () =>
  assert.equal(call("editTodo", three, "1", "  Post parcel ")[0].text, "Post parcel"));

test("Changing the text to only spaces keeps the old text.", () => {
  assert.deepEqual(call("editTodo", three, "1", "   "), three);
  assert.deepEqual(call("editTodo", three, "1", ""), three);
});

test("Deleting an item removes that one and no other.", () =>
  assert.deepEqual(call("removeTodo", three, "2").todos, [three[0], three[2]]));

test("Undo puts a deleted item back in the same place, exactly as it was.", () => {
  for (const { id } of three) {
    const { todos, removed } = call("removeTodo", three, id);
    const back = call("putBack", todos, removed);
    assert.deepEqual(back, three);
    assert.deepEqual(call("putBack", back, removed), three, "a second Undo must not add it twice");
  }
});

test("Ticking an item keeps it in the list.", () =>
  assert.deepEqual(list.tickTodo(three, "1", true).map((t) => t.id), ["1", "2", "3"]));

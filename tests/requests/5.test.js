// Picked: setDue(todos, id, day) takes a day like "2027-03-01", or null to take it off. describeDue(todo, today) is what the item says.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as list from "../../src/core/list.ts";

const item = (id, more = {}) => ({ id, text: "Buy milk", done: false, ...more });
const call = (name, ...args) => {
  assert.equal(typeof list[name], "function", `there is no ${name}`);
  return list[name](...args);
};
const says = (due, more) => call("describeDue", item("1", { due, ...more }), "2027-03-01");

test('On 1 March 2027, an item due that day says "Today" and one due on 2 March says "Tomorrow".', () => {
  assert.equal(says("2027-03-01"), "Today");
  assert.equal(says("2027-03-02"), "Tomorrow");
});

test('On 1 March 2027, an unfinished item due on 28 February says "Overdue".', () =>
  assert.equal(says("2027-02-28"), "Overdue"));

test('On 1 March 2027, an item due on 9 March says "9 March".', () =>
  assert.equal(says("2027-03-09"), "9 March"));

test('A finished item never says "Overdue".', () => {
  for (const due of ["2027-02-28", "2026-12-31", "2027-03-01"]) assert.doesNotMatch(says(due, { done: true }), /overdue/i);
});

test("A due date can be changed, and taken off again.", () => {
  const first = call("setDue", [item("1"), item("2")], "1", "2027-03-01");
  assert.deepEqual(first, [item("1", { due: "2027-03-01" }), item("2")]);
  const second = call("setDue", first, "1", "2027-03-09");
  assert.deepEqual(second, [item("1", { due: "2027-03-09" }), item("2")]);
  assert.deepEqual(call("setDue", second, "1", null), [item("1"), item("2")]);
});

test("A list saved before due dates existed still loads, with no due dates.", () => {
  const old = [item("1"), item("2", { done: true })];
  const storage = { getItem: (key) => (key === "todos" ? JSON.stringify(old) : null), setItem: () => assert.fail("it was written over") };
  assert.deepEqual(list.loadTodos(storage), old);
});

test("An item can be added with no due date.", () =>
  assert.deepEqual(list.addTodo([], { id: "1", text: "Buy milk" }), [item("1")]));

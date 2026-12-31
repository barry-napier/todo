// Picked: tickTodo(todos, id, done) makes one item finished or unfinished, whatever it was, so an out of date page cannot undo a tick by mistake.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as list from "../../src/core/list.ts";

const item = (id, text, done = false) => ({ id, text, done });
const tick = (todos, id, done = true) => {
  assert.equal(typeof list.tickTodo, "function", "there is no way to tick an item");
  return list.tickTodo(todos, id, done);
};

test('Ticking "Buy milk" marks it finished and leaves every other item alone.', () =>
  assert.deepEqual(tick([item("1", "Buy milk"), item("2", "Post letter"), item("3", "Call Mum", true)], "1"),
    [item("1", "Buy milk", true), item("2", "Post letter"), item("3", "Call Mum", true)]));

test("Ticking a finished item makes it unfinished again.", () =>
  assert.deepEqual(tick(tick([item("1", "Buy milk")], "1"), "1", false), [item("1", "Buy milk")]));

test("A ticked item keeps its place in the list.", () =>
  assert.deepEqual(tick([item("1", "Post letter"), item("2", "Buy milk"), item("3", "Call Mum")], "2").map((t) => t.text),
    ["Post letter", "Buy milk", "Call Mum"]));

test('With two items called "Buy milk", ticking one leaves the other unfinished.', () =>
  assert.deepEqual(tick([item("1", "Buy milk"), item("2", "Buy milk")], "2").map((t) => t.done), [false, true]));

test('A list with one unfinished item says "1 left to do."', () =>
  assert.equal(list.describeList([item("1", "Buy milk"), item("2", "Post letter", true)]), "1 left to do."));

test('A list where everything is finished says "All done."', () =>
  assert.equal(list.describeList([item("1", "Buy milk", true)]), "All done."));

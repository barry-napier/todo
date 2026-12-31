// Picked: every change goes through changeAndMark(storage, change, now), which remembers when each item changed.
// syncOnce(storage, send) swaps lists with the server through send(items), which gives back the server's whole list.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as list from "../../src/core/list.ts";

const core = await import("../../src/core/sync.ts").catch(() => ({}));
const fn = (name) => {
  assert.equal(typeof core[name], "function", `there is no ${name}`);
  return core[name];
};

// Keeps the latest version of each item, as the real one does.
function server() {
  const kept = new Map();
  return async (items) => {
    for (const item of items) if (!kept.has(item.id) || item.changed > kept.get(item.id).changed) kept.set(item.id, structuredClone(item));
    return structuredClone([...kept.values()]);
  };
}
function device(send, saved) {
  const items = new Map(saved ? [["todos", JSON.stringify(saved)]] : []);
  const storage = { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
  const change = (now, how) => fn("changeAndMark")(storage, how, now);
  return {
    storage, change,
    add: (now, text) => change(now, (todos) => list.addTodo(todos, { id: text, text })),
    sync: (how = send) => fn("syncOnce")(storage, how),
    todos: () => list.loadTodos(storage),
    texts: () => list.loadTodos(storage).map((todo) => todo.text),
  };
}

test("Two devices that were both offline end up with the same list once both have synced.", async () => {
  const send = server(), a = device(send), b = device(send);
  a.add(100, "Buy milk");
  b.add(200, "Post letter");
  a.add(300, "Call Mum");
  b.change(400, (todos) => list.setDue(todos, "Post letter", "2027-03-09"));
  await a.sync();
  await b.sync();
  await a.sync();
  assert.deepEqual(a.texts(), ["Buy milk", "Post letter", "Call Mum"]);
  assert.equal(a.todos()[1].due, "2027-03-09");
  assert.deepEqual(b.todos(), a.todos());
});

test("If both changed the same item, the latest change wins on both.", async () => {
  for (const order of ["ab", "ba"]) {
    const send = server(), a = device(send), b = device(send);
    a.add(100, "Buy milk");
    await a.sync();
    await b.sync();
    a.change(300, (todos) => list.editTodo(todos, "Buy milk", "Buy oat milk"));
    b.change(200, (todos) => list.tickTodo(todos, "Buy milk", true));
    for (const one of order + order) await (one === "a" ? a : b).sync();
    assert.deepEqual(a.todos().map(({ text, done }) => [text, done]), [["Buy oat milk", false]]);
    assert.deepEqual(b.todos(), a.todos());
  }
});

test("An item deleted on one device goes from the other, and does not come back.", async () => {
  const send = server(), a = device(send), b = device(send);
  a.add(100, "Buy milk");
  a.add(110, "Post letter");
  await a.sync();
  await b.sync();
  a.change(200, (todos) => list.removeTodo(todos, "Buy milk").todos);
  for (const one of [a, b, a, b]) await one.sync();
  assert.deepEqual(a.texts(), ["Post letter"]);
  assert.deepEqual(b.texts(), ["Post letter"]);
});

test("Undo puts a deleted item back in the same place on both devices.", async () => {
  const send = server(), a = device(send), b = device(send);
  a.add(100, "Buy milk");
  a.add(110, "Post letter");
  a.add(120, "Call Mum");
  await a.sync();
  await b.sync();
  const before = a.todos();
  let removed;
  a.change(200, (todos) => { const gone = list.removeTodo(todos, "Post letter"); removed = gone.removed; return gone.todos; });
  await a.sync();
  await b.sync();
  assert.deepEqual(b.texts(), ["Buy milk", "Call Mum"]);
  a.change(210, (todos) => list.putBack(todos, removed));
  for (const one of [a, b, a]) await one.sync();
  assert.deepEqual(a.todos(), before);
  assert.deepEqual(b.todos(), before);
});

test("Items already on a device are all still there after its first sync.", async () => {
  const old = (text, done = false) => ({ id: text, text, done });
  const send = server(), a = device(send, [old("Zebra"), old("Buy milk", true), old("Apples")]), b = device(send, [old("Call Mum")]);
  await a.sync();
  assert.deepEqual(a.todos(), [old("Zebra"), old("Buy milk", true), old("Apples")]);
  await b.sync();
  await a.sync();
  assert.deepEqual(a.texts().toSorted(), ["Apples", "Buy milk", "Call Mum", "Zebra"]);
  assert.deepEqual(a.texts().filter((text) => text !== "Call Mum"), ["Zebra", "Buy milk", "Apples"]);
  assert.deepEqual(b.todos(), a.todos());
});

test("If a sync fails, nothing is lost and the next one catches up.", async () => {
  const send = server(), a = device(send), b = device(send);
  a.add(100, "Buy milk");
  const before = a.todos();
  for (const broken of [async () => { throw new Error("offline"); }, async () => null, async () => [{ id: "x" }], async (items) => { await send(items); throw new Error("lost reply"); }]) {
    await assert.rejects(a.sync(broken));
    assert.deepEqual(a.todos(), before);
  }
  // Changed while a sync was on its way.
  await a.sync(async (items) => {
    const reply = await send(items);
    a.change(200, (todos) => list.tickTodo(todos, "Buy milk", true));
    a.add(210, "Post letter");
    return reply;
  });
  assert.deepEqual(a.todos().map(({ text, done }) => [text, done]), [["Buy milk", true], ["Post letter", false]]);
  await a.sync();
  await b.sync();
  assert.deepEqual(b.todos(), a.todos());
});

test("A list saved before sync existed still loads, in the same order.", () => {
  const old = [{ id: "b", text: "Buy milk", done: false }, { id: "a", text: "Post letter", done: true, due: "2027-03-01" }];
  assert.deepEqual(device(null, old).todos(), old);
});

test("Adding only spaces changes nothing.", () => {
  const todos = list.addTodo([], { id: "1", text: "Buy milk" });
  assert.deepEqual(list.addTodo(todos, { id: "2", text: "   " }), todos);
});

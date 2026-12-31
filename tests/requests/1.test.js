import assert from "node:assert/strict";
import { test } from "node:test";
import { describeList } from "../../src/core/list.ts";

test('An empty list says "Nothing to do. Enjoy it."', () =>
  assert.equal(describeList([]), "Nothing to do. Enjoy it."));

test('A list with one unfinished item says "1 left to do."', () =>
  assert.equal(describeList([{ text: "Buy milk", done: false }]), "1 left to do."));

test('A list where everything is finished says "All done."', () =>
  assert.equal(describeList([{ text: "Buy milk", done: true }, { text: "Post letter", done: true }]), "All done."));

import assert from "node:assert/strict";
import { test } from "node:test";
import { describeList } from "../src/core/list.ts";

const todo = (done) => ({ text: "Buy milk", done });

test("an empty list says so", () => assert.match(describeList([]), /^Nothing to do/));
test("only unfinished items are counted", () => assert.equal(describeList([todo(false), todo(true), todo(false)]), "2 left to do."));
test("a finished list says so", () => assert.equal(describeList([todo(true)]), "All done."));

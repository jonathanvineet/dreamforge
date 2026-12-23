import assert from "node:assert/strict";
import { test } from "node:test";
import { readFeedback } from "../src/lib/feedback.ts";

const good = { id: "3f2b8c1e-5a7d-4c3b-9e21-0a1b2c3d4e5f", name: " Test Person ", rating: 4, message: "The parts fitted first time.", service: "fabrication", mayPublish: true };
const services = ["software", "fabrication"];

test("accepts complete feedback and trims it", () => {
  const result = readFeedback(good, services);
  assert.ok("feedback" in result);
  assert.equal(result.feedback.name, "Test Person");
  assert.equal(result.feedback.email, "");
});

test("permission to publish must be an explicit true", () => {
  for (const mayPublish of [undefined, "true", 1]) {
    const result = readFeedback({ ...good, mayPublish }, services);
    assert.ok("feedback" in result && result.feedback.mayPublish === false);
  }
});

test("turns away bad input", () => {
  for (const change of [{ id: "1" }, { rating: 0 }, { rating: 6 }, { rating: 4.5 }, { rating: "5" }, { message: "ok" }, { message: "a".repeat(1001) }, { name: "A" }, { email: "nope" }, { service: "other" }]) {
    assert.ok("problem" in readFeedback({ ...good, ...change }, services), JSON.stringify(change).slice(0, 60));
  }
  assert.ok("problem" in readFeedback(null, services));
});

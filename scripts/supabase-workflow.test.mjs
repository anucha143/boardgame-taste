import assert from "node:assert/strict";
import test from "node:test";
import { selectPublicKey, targetConfig } from "./supabase-workflow.mjs";

test("remote operations require a named, recorded target", () => {
  assert.equal(targetConfig("production").projectRef, "zdmoirbonaweohfihgxh");
  for (const value of [undefined, "local", "toString", "__proto__", "--linked"])
    assert.throws(() => targetConfig(value));
});
test("browser builds select only publishable or verified anonymous keys", () => {
  const jwt = (role) =>
    `header.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.signature`;
  assert.equal(
    selectPublicKey([{ name: "anon", api_key: jwt("anon") }]),
    jwt("anon"),
  );
  assert.equal(
    selectPublicKey([
      { name: "service_role", api_key: jwt("service_role") },
      { type: "publishable", api_key: "sb_publishable_example" },
    ]),
    "sb_publishable_example",
  );
  assert.throws(() =>
    selectPublicKey([{ name: "anon", api_key: jwt("service_role") }]),
  );
  assert.throws(() =>
    selectPublicKey([{ type: "publishable", api_key: "sb_secret_example" }]),
  );
  assert.throws(() => selectPublicKey([]));
});

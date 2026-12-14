import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { verify, expected, recoverOne } from "../verify.mjs";
const fixture = (name) => readFile(new URL("../fixtures/" + name, import.meta.url));
const [manifest, raw] = await Promise.all(["manifest.json", "receipts.json"].map(fixture));
const rows = JSON.parse(raw);
test("checks all 65 signatures and simulates 64 erasures", async () =>
  assert.equal(await verify(rows, manifest), expected));
test("reconstructs a missing byte vector without changing its neighbors", () => {
  const parity = Uint8Array.of(7, 3),
    a = Uint8Array.of(5, 1);
  assert.deepEqual(recoverOne([a, null], parity), Uint8Array.of(2, 2));
  assert.deepEqual(parity, Uint8Array.of(7, 3));
});
test("two erasures are outside the recovery guarantee", () =>
  assert.throws(() => recoverOne([null, null], new Uint8Array(8)), /exactly one/));
test("rejects inconsistent lengths", () =>
  assert.throws(() => recoverOne([null, new Uint8Array(2)], new Uint8Array(8)), /width/));
test("rejects a changed manifest", async () =>
  assert.rejects(verify(rows, manifest.subarray(1)), /Manifest/));
test("rejects an incomplete group", async () =>
  assert.rejects(verify(rows.slice(1), manifest), /group/));
test("rejects reordered transactions", async () =>
  assert.rejects(verify(rows.toReversed(), manifest), /index/));
for (const i of [0, 63, 64])
  test("rejects a flipped bit in signed row " + i, async () => {
    const copy = structuredClone(rows),
      bytes = Buffer.from(copy[i].wire, "base64");
    bytes[300] ^= 1;
    copy[i].wire = bytes.toString("base64");
    await assert.rejects(verify(copy, manifest), /Signature/);
  });

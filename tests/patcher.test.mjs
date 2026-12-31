import test from "node:test";
import assert from "node:assert/strict";
import { applyBps, applyIps, createBpsSimple, crc32Hex, selfTest } from "../patcher.js";

test("crc32 standard vector", () => {
  assert.equal(crc32Hex(new TextEncoder().encode("123456789")), "cbf43926");
});
test("bps round trip", () => {
  const source = new Uint8Array(2048).map((_, i) => i & 255);
  const target = new Uint8Array(source);
  target.set([68, 69, 77, 79, 84, 69, 68], 100);
  assert.deepEqual(applyBps(source, createBpsSimple(source, target)), target);
});
test("bps mismatch blocked", () => {
  const patch = createBpsSimple(new Uint8Array(1024).fill(1), new Uint8Array(1024).fill(2));
  assert.throws(() => applyBps(new Uint8Array(1024).fill(3), patch), /checksum mismatch/);
});
test("ips normal and rle", () => {
  const patch = new Uint8Array([...[80,65,84,67,72],0,0,2,0,3,65,66,67,0,0,8,0,0,0,4,90,...[69,79,70]]);
  const out = applyIps(new Uint8Array(16), patch);
  assert.equal(out[2], 65);
  assert.equal(out[11], 90);
});
test("self test passes", () => {
  assert.equal(selfTest().pass, true);
});

import assert from "node:assert/strict";
import { test } from "vitest";
import { ar, checkBuild, en, formatNote, parseDescription, powerReport, powerRowLabel, primaryBuild, sanitizeSpecs } from "../src";

const placeholders = (template: string) => (template.match(/\{\w+\}/g) ?? []).sort();

test("every note code has English and Arabic text with the same placeholders", () => {
  assert.deepEqual(Object.keys(ar.notes).sort(), Object.keys(en.notes).sort());
  for (const code of Object.keys(en.notes) as (keyof typeof en.notes)[]) {
    assert.ok(en.notes[code] && ar.notes[code], code);
    assert.deepEqual([...new Set(placeholders(ar.notes[code]))], [...new Set(placeholders(en.notes[code]))], code);
  }
});

test("notes come warnings first and format in both languages", () => {
  const notes = checkBuild({ cpu: { title: "AMD Ryzen 5 7600" }, motherboard: { title: "MSI PRO B760M-P DDR4" } });
  assert.equal(notes[0].code, "socket-mismatch");
  assert.equal(formatNote(notes[0], en), "This CPU uses AM5 but the motherboard is LGA1700: they won't fit together.");
  assert.match(formatNote(notes[0], ar), /AM5.*LGA1700/);
});

test("power options change the assumptions", () => {
  const build = { cpu: { title: "Intel Core i5-14400F" }, gpu: { title: "RTX 4060" } };
  const report = powerReport(build)!;
  const at110 = powerReport(build, undefined, { mainsVolts: 110, minPsuWatts: 750 })!;
  assert.ok(at110.amps > report.amps);
  assert.equal(at110.needed, 750);
  assert.equal(powerRowLabel(report.rows[0], ar), "المعالج");
});

test("primaryBuild takes the first part of each slot", () => {
  assert.deepEqual(primaryBuild({ storage: [{ title: "a" }, { title: "b" }], monitor: [] }), { storage: { title: "a" } });
});

test("sanitizeSpecs keeps only well-formed values", () => {
  assert.deepEqual(sanitizeSpecs({ socket: "AM5", board: 9, dimmSlots: -1, sockets: ["AM4"], extra: 1 }), { socket: "AM5", sockets: ["AM4"] });
  assert.equal(sanitizeSpecs("AM5"), undefined);
});

test("an empty description gives no specs", () => {
  assert.equal(parseDescription("cpu", ""), undefined);
  assert.equal(parseDescription("cpu", undefined), undefined);
});

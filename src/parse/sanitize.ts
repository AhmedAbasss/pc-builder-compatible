import type { PartSpecs } from "../types";

// Specs read back from storage or a request are untrusted: keep only well-formed values
export const sanitizeSpecs = (value: unknown): PartSpecs | undefined => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 && v < 100000 ? v : undefined);
  const str = (v: unknown) => (typeof v === "string" && v.length <= 40 ? v : undefined);
  const nums = (v: unknown) => (Array.isArray(v) && v.length <= 4 && v.every((x) => num(x) !== undefined) ? v : undefined);
  const strs = (v: unknown) => (Array.isArray(v) && v.length <= 20 && v.every((x) => str(x) !== undefined) ? v : undefined);
  const fields: Record<keyof PartSpecs, (v: unknown) => unknown> = {
    socket: str, igpu: (v) => (typeof v === "boolean" ? v : undefined), chipset: str,
    memory: (v) => (v === "DDR3" || v === "DDR4" || v === "DDR5" ? v : undefined),
    board: (v) => (v === 0 || num(v) !== undefined) && Number(v) <= 3 ? v : undefined,
    dimmSlots: num, sataPorts: num,
    maxBoard: (v) => (v === 0 || num(v) !== undefined) && Number(v) <= 3 ? v : undefined,
    boardLimit: str, coolerClearance: num, gpuClearance: nums, sockets: strs, length: num, height: num, recPsu: num,
    ramType: (v) => (v === "DDR3" || v === "DDR4" || v === "DDR5" ? v : undefined),
    speed: num, sticks: num,
    drive: (v) => (v === "M.2" || v === "SATA" || v === "USB" || v === "SAS" ? v : undefined),
    watts: num, va: num,
  };
  (Object.keys(fields) as (keyof PartSpecs)[]).forEach((key) => {
    const v = fields[key](raw[key]);
    if (v !== undefined) out[key] = v;
  });
  return Object.keys(out).length ? (out as PartSpecs) : undefined;
};

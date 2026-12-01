import { SIZES } from "../data/sizes";
import { boardSizeOf, caseSizeOf } from "../parse/resolve";
import type { Note } from "../types";
import type { Rule } from "./context";

// motherboard <-> case
export const formFactor: Rule = ({ build }) => {
  if (!build.motherboard || !build.case) return [];
  const slots: Note["slots"] = ["motherboard", "case"];
  const b = boardSizeOf(build.motherboard);
  const c = caseSizeOf(build.case);
  const limit = build.case.specs?.boardLimit;
  if (c === undefined) return b >= 2 ? [{ level: "info", code: "case-size-unknown", vars: { size: SIZES[b] }, slots }] : [];
  if (b > c) return [{ level: "warn", code: "case-too-small", vars: { size: SIZES[b], max: SIZES[c] }, slots }];
  // "E-ATX (Up to 305 × 277mm)": the widest E-ATX boards don't fit
  if (b === 3 && limit) return [{ level: "info", code: "case-eatx-limit", vars: { limit }, slots }];
  return [{ level: "ok", code: "case-fits-board", vars: { size: SIZES[b] }, slots }];
};

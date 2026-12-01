import type { Note } from "../types";
import type { Rule } from "./context";

// graphics card <-> case: the card's length against the longest card the case takes ("400mm, 370mm with a radiator")
export const gpuClearance: Rule = ({ build }) => {
  const length = build.gpu?.specs?.length;
  const room = build.case?.specs?.gpuClearance;
  if (!length || !room?.length) return [];
  const slots: Note["slots"] = ["gpu", "case"];
  const [max, min = max] = room;
  if (length > max) return [{ level: "warn", code: "gpu-too-long", vars: { length, max }, slots }];
  if (length > min) return [{ level: "info", code: "gpu-tight-fit", vars: { length, max, min }, slots }];
  return [{ level: "ok", code: "gpu-fits", vars: { length, max }, slots }];
};

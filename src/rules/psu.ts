import { psuOf, recommendedPsu } from "../parse/resolve";
import { powerEstimate, withHeadroom } from "../power";
import type { Rule } from "./context";

export const psu: Rule = ({ build, selection, options }) => {
  const watts = build.psu ? psuOf(build.psu) : undefined;
  const rec = build.gpu ? recommendedPsu(build.gpu) : undefined;
  if (!watts || !rec) return [];
  const { draw } = powerEstimate(build, selection, options);
  if (build.cpu && draw !== undefined && watts < withHeadroom(draw, options.headroom)) {
    return [{ level: "warn", code: "psu-too-small", vars: { watts, draw }, slots: ["psu", "cpu", "gpu"] }];
  }
  if (watts < rec) return [{ level: "warn", code: "psu-below-gpu-recommendation", vars: { watts, rec }, slots: ["psu", "gpu"] }];
  if (build.cpu && draw !== undefined) return [{ level: "ok", code: "psu-covers-build", vars: { watts, draw }, slots: ["psu", "cpu", "gpu"] }];
  if (draw === undefined) return [{ level: "ok", code: "psu-meets-gpu-recommendation", vars: { watts, rec }, slots: ["psu", "gpu"] }];
  return [];
};

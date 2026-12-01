import { upsInfo } from "../parse/ups";
import { powerReport } from "../power";
import type { Note } from "../types";
import type { Rule } from "./context";

const NOT_A_UPS = { strip: "ups-is-strip", battery: "ups-is-battery", mini: "ups-is-mini" } as const;

// first that it is a UPS at all, then whether it carries the build from the wall. The description's
// "Capacity: 1500VA / 900W" gives the real watts; where it and the title disagree on the VA, the smaller counts.
export const ups: Rule = ({ build, selection, options }) => {
  if (!build.ups) return [];
  const notes: Note[] = [];
  const named = upsInfo(build.ups.title);
  const described = build.ups.specs;
  const ratings = [named.va, described?.va].filter((va): va is number => !!va);
  const va = ratings.length ? Math.min(...ratings) : undefined;
  if (named.va && described?.va && named.va !== described.va) {
    notes.push({ level: "info", code: "ups-rating-conflict", vars: { title: named.va, description: described.va, va: va! }, slots: ["ups"] });
  }
  if (named.kind !== "ups") return [...notes, { level: "warn", code: NOT_A_UPS[named.kind], slots: ["ups"] }];

  const report = powerReport(build, selection, options);
  if (!report) return notes;
  const factor = named.online ? options.onlineUpsPowerFactor : options.upsPowerFactor;
  const real = described?.watts ?? named.watts ?? (va ? Math.round(va * factor) : undefined);
  const slots: Note["slots"] = ["ups", "cpu", "gpu"];
  if (real === undefined) {
    notes.push({ level: "info", code: "ups-rating-unknown", vars: { va: report.upsVa }, slots: ["ups"] });
  } else if (real < report.wall) {
    notes.push({ level: "warn", code: "ups-too-small", vars: { real, load: report.wall, va: report.upsVa }, slots });
  } else if (real < report.wall * 1.25) {
    // suggest a size above the one chosen, not the minimum it may already meet
    const bigger = options.upsSizes.find((size) => size > (va ?? real / options.upsPowerFactor) && size >= report.upsVa) ?? report.upsVa;
    notes.push({ level: "info", code: "ups-tight", vars: { real, load: report.wall, va: bigger }, slots });
  } else {
    notes.push({ level: "ok", code: "ups-ok", vars: { real, load: report.wall }, slots });
  }
  // a general caveat about the build: in a part picker the capacity verdict is the one that matters
  if (named.lineInteractive) notes.push({ level: "info", code: "ups-line-interactive", slots: ["ups"], scope: "build" });
  return notes;
};

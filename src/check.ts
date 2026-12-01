import { context, type Rule } from "./rules/context";
import { coolerHeight, coolerSocket } from "./rules/cooler";
import { cpuBoard } from "./rules/cpu-board";
import { formFactor } from "./rules/form-factor";
import { gpuClearance } from "./rules/gpu-clearance";
import { memory } from "./rules/memory";
import { bundles, integratedGraphics, missingCooler } from "./rules/misc";
import { psu } from "./rules/psu";
import { storage } from "./rules/storage";
import { ups } from "./rules/ups";
import type { Build, Note, Part, PowerOptions, Selection, Slot } from "./types";

// the order here is the order of notes of equal severity
const RULES: Rule[] = [cpuBoard, bundles, integratedGraphics, memory, storage, formFactor, gpuClearance, coolerSocket, coolerHeight, missingCooler, psu, ups];

const RANK = { warn: 0, info: 1, ok: 2 } as const;

/** Most serious first, so a warning is never buried under confirmations. */
export const sortNotes = (notes: Note[]) => [...notes].sort((a, b) => RANK[a.level] - RANK[b.level]);

export type CheckOptions = { selection?: Selection; options?: PowerOptions };

/** Every verdict about a build, warnings first. The checks only advise: one that can't read both parts stays silent. */
export const checkBuild = (build: Build, { selection, options }: CheckOptions = {}): Note[] => {
  const ctx = context(build, selection, options);
  return sortNotes(RULES.flatMap((rule) => rule(ctx)));
};

/**
 * How a candidate part (a title, or a part with specs) in `slot` sits with the rest of the build: its warning if
 * any, else a heads-up, else a confirmation, else undefined when nothing can be checked yet.
 */
export const partFit = (build: Build, slot: Slot, part: string | Part, { selection, options }: CheckOptions = {}): Note | undefined => {
  const candidate: Part = typeof part === "string" ? { title: part } : { title: part.title, specs: part.specs };
  const about = (b: Build, s?: Selection) => checkBuild(b, { selection: s, options }).filter((note) => note.slots.includes(slot) && note.scope !== "build");
  const key = (note: Note) => note.code + JSON.stringify(note.vars);
  if (slot === "storage" && selection) {
    // a drive is judged together with the other drives chosen (once, even when it is one of them), and only the
    // notes it brings count, so a SAS drive already in the build doesn't mark every other candidate
    const others = (selection.storage ?? []).filter((p) => p.title !== candidate.title);
    const self = selection.storage?.find((p) => p.title === candidate.title) ?? candidate;
    const before = new Set(about({ ...build, storage: others[0] }, { ...selection, storage: others }).map(key));
    return about({ ...build, storage: self }, { ...selection, storage: [...others, self] }).find((n) => !before.has(key(n)));
  }
  // a cooler is judged on its own, not alongside the coolers and fans already chosen
  const withCandidate = slot === "cooler" && selection ? { ...selection, cooler: [candidate] } : selection;
  return about({ ...build, [slot]: candidate }, withCandidate)[0];
};

/** The first part of each slot of a selection. */
export const primaryBuild = (selection: Selection): Build =>
  Object.fromEntries(Object.entries(selection).flatMap(([slot, list]) => (list?.length ? [[slot, list[0]]] : [])));

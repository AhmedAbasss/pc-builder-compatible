import { POWER_DEFAULTS } from "../data/power";
import type { Board } from "../parse/board";
import { isCpuCooler } from "../parse/cooler";
import type { Cpu } from "../parse/cpu";
import type { Ram } from "../parse/ram";
import { boardOf, cpuOf, ramOf } from "../parse/resolve";
import type { Build, Note, Part, PowerOptions, Selection } from "../types";

/** What every rule gets: the build, and the parts read once. */
export type Context = {
  build: Build;
  selection?: Selection;
  options: Required<PowerOptions>;
  cpu?: Cpu;
  mb?: Board;
  ram?: Ram;
  /** The CPU coolers chosen (paste, fans and hubs left out). */
  coolers: Part[];
};

export type Rule = (context: Context) => Note[];

export const context = (build: Build, selection?: Selection, options?: PowerOptions): Context => ({
  build,
  selection,
  options: { ...POWER_DEFAULTS, ...options },
  cpu: build.cpu ? cpuOf(build.cpu) : undefined,
  mb: build.motherboard ? boardOf(build.motherboard) : undefined,
  ram: build.ram ? ramOf(build.ram) : undefined,
  coolers: (selection?.cooler ?? (build.cooler ? [build.cooler] : [])).filter((c) => isCpuCooler(c.title)),
});

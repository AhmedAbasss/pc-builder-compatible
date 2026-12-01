import { BASE_WATTS, POWER_DEFAULTS } from "./data/power";
import { gpuSpecs } from "./parse/gpu";
import { monitorWatts } from "./parse/monitor";
import { cpuOf, psuOf, quantityOf, recommendedPsu } from "./parse/resolve";
import { ramInfo } from "./parse/ram";
import { M2_DRIVE } from "./parse/storage";
import type { Build, PowerOptions, Selection, Slot } from "./types";

export type PowerEstimate = { draw?: number; capacity?: number; needed?: number };

export type PowerReport = {
  rows: { part: "cpu" | "gpu" | "rest"; watts: number }[];
  draw: number;
  needed: number;
  tier: "80 PLUS Bronze" | "80 PLUS Gold" | "80 PLUS Gold / Platinum";
  capacity?: number;
  load?: number;
  loadLevel?: "safe" | "medium" | "high";
  wall: number;
  amps: number;
  upsVa: number;
};

// rounded up to the 50W steps PSUs come in
export const withHeadroom = (draw: number, headroom: number) => Math.ceil((draw * headroom) / 50) * 50;

// The rest of the box: board, sticks, drives and fans. BASE_WATTS covers a usual build; many drives or fans push past it.
const baseWatts = (selection?: Selection) => {
  if (!selection) return BASE_WATTS;
  const sum = (slot: Slot, each: (title: string) => number) => (selection[slot] ?? []).reduce((n, p) => n + each(p.title) * quantityOf(p), 0);
  const rest =
    50 +
    sum("ram", (t) => 5 * ramInfo(t).sticks) +
    sum("storage", (t) => (M2_DRIVE.test(t) ? 7 : /hdd|hard\s*(?:disk|drive)|\d{4}\s*rpm/i.test(t) ? 9 : 5)) +
    sum("cooler", (t) => (/liquid|aio|\d{3}\s*mm\s*(?:radiator|rad)|water/i.test(t) ? 12 : 4));
  return Math.max(BASE_WATTS, rest);
};

/**
 * Peak draw of the chosen CPU and GPU plus the base load, the PSU's rating, and the rating this build needs
 * (the draw with headroom, or the GPU maker's recommendation if higher). A part that can't be sized (unknown GPU
 * model, no CPU or GPU picked yet) leaves `draw` out rather than showing a wrong figure.
 */
export const powerEstimate = (build: Build, selection?: Selection, options?: PowerOptions): PowerEstimate => {
  const o = { ...POWER_DEFAULTS, ...options };
  const capacity = build.psu ? psuOf(build.psu) : undefined;
  const gpu = build.gpu ? gpuSpecs(build.gpu.title) : undefined;
  if ((!build.cpu && !build.gpu) || (build.gpu && !gpu)) return { capacity };
  const draw = (build.cpu ? (cpuOf(build.cpu)?.watts ?? 90) : 0) + (gpu?.watts ?? 0) + baseWatts(selection);
  return { draw, capacity, needed: Math.max(o.minPsuWatts, withHeadroom(draw, o.headroom), (build.gpu && recommendedPsu(build.gpu)) || 0) };
};

/** The full power figures, or undefined until a CPU or (known) graphics card is picked. */
export const powerReport = (build: Build, selection?: Selection, options?: PowerOptions): PowerReport | undefined => {
  const o = { ...POWER_DEFAULTS, ...options };
  const { draw, capacity, needed } = powerEstimate(build, selection, options);
  if (draw === undefined || needed === undefined) return undefined;
  const gpu = build.gpu ? gpuSpecs(build.gpu.title) : undefined;
  const cpuWatts = build.cpu ? (cpuOf(build.cpu)?.watts ?? 90) : 0;
  const rows: PowerReport["rows"] = [
    ...(build.cpu ? [{ part: "cpu" as const, watts: cpuWatts }] : []),
    ...(gpu ? [{ part: "gpu" as const, watts: gpu.watts }] : []),
    { part: "rest", watts: draw - cpuWatts - (gpu?.watts ?? 0) },
  ];
  const screens = (selection?.monitor ?? (build.monitor ? [build.monitor] : [])).reduce((n, p) => n + monitorWatts(p.title) * quantityOf(p), 0);
  // what the PSU pulls from the wall: the draw over its efficiency
  const wall = Math.round(draw / o.psuEfficiency) + o.peripheralWatts + screens;
  const vaNeeded = wall / o.upsPowerFactor;
  const load = capacity ? Math.round((draw / capacity) * 100) : undefined;
  return {
    rows,
    draw,
    needed,
    tier: needed >= 1000 ? "80 PLUS Gold / Platinum" : needed >= 650 ? "80 PLUS Gold" : "80 PLUS Bronze",
    capacity,
    load,
    loadLevel: load === undefined ? undefined : load < 60 ? "safe" : load <= 80 ? "medium" : "high",
    wall,
    amps: Math.round((wall / o.mainsVolts) * 10) / 10,
    upsVa: o.upsSizes.find((va) => va >= vaNeeded) ?? Math.ceil(vaNeeded / 1000) * 1000,
  };
};

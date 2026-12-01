import { board, boardSize } from "./parse/board";
import { caseSize } from "./parse/case";
import { coolerMounts, isCpuCooler } from "./parse/cooler";
import { cpuInfo } from "./parse/cpu";
import { gpuSpecs } from "./parse/gpu";
import { monitorWatts } from "./parse/monitor";
import { psuWatts } from "./parse/psu";
import { ramInfo } from "./parse/ram";
import { upsInfo } from "./parse/ups";

export { checkBuild, partFit, primaryBuild, sortNotes, type CheckOptions } from "./check";
export { ar } from "./messages/ar";
export { en } from "./messages/en";
export { formatNote, powerRowLabel, type Messages } from "./messages/format";
export { descriptionLines, parseDescription } from "./parse/description";
export { sanitizeSpecs } from "./parse/sanitize";
export { powerEstimate, powerReport, type PowerEstimate, type PowerReport } from "./power";
export type { Build, Level, Note, NoteCode, Part, PartSpecs, PowerOptions, Selection, Slot } from "./types";

/** The title parsers on their own, for use outside the compatibility checks. */
export const parseTitle = {
  cpu: cpuInfo,
  motherboard: board,
  /** 0 Mini-ITX, 1 Micro-ATX, 2 ATX, 3 E-ATX */
  boardSize,
  caseSize,
  ram: ramInfo,
  gpu: gpuSpecs,
  psuWatts,
  ups: upsInfo,
  coolerMounts,
  isCpuCooler,
  monitorWatts,
};

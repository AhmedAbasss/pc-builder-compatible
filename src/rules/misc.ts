import type { Note } from "../types";
import type { Rule } from "./context";

// "Tray" CPUs come without a box, so without a cooler
const TRAY_CPU = /\btray\b/i;

// a bundle already holds the other part
export const bundles: Rule = ({ build }) => {
  const notes: Note[] = [];
  if (build.cpu && /bundle/i.test(build.cpu.title)) notes.push({ level: "info", code: "cpu-bundle", slots: ["cpu", "motherboard"] });
  if (build.motherboard && /bundle/i.test(build.motherboard.title)) notes.push({ level: "info", code: "motherboard-bundle", slots: ["cpu", "motherboard"] });
  return notes;
};

// CPUs without integrated graphics need a card to show anything
export const integratedGraphics: Rule = ({ build, cpu }) =>
  cpu?.igpu === false && !build.gpu ? [{ level: "info", code: "no-integrated-graphics", slots: ["cpu", "gpu"], scope: "build" }] : [];

// tray chips and the K / X lines come without a cooler
export const missingCooler: Rule = ({ build, cpu, coolers }) =>
  build.cpu && (TRAY_CPU.test(build.cpu.title) || cpu?.noCooler) && !coolers.length
    ? [{ level: "info", code: "cooler-missing", slots: ["cpu", "cooler"], scope: "build" }]
    : [];

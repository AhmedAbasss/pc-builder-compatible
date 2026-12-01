import { MEMORY_CAP } from "../data/chipsets";
import { SIZES } from "../data/sizes";
import { isHedt, type Socket } from "../data/sockets";
import { boardSizeOf, quantityOf } from "../parse/resolve";
import type { Note, Part } from "../types";
import type { Rule } from "./context";

// Memory slots: `max` is certain for the size (Mini-ITX 2, ATX 4, E-ATX / workstation 8), `common` what many such boards
// have (lots of Micro-ATX boards have 2, E-ATX boards often 4). Overclocking boards like the ROG Maximus APEX have 2.
// A count the description gives ("4x DIMM slots") is exact.
const TWO_SLOT_BOARD = /\bapex\b|\bunify-?x\b|\btachyon\b/i;
const memorySlots = (part: Part, socket?: Socket) => {
  const size = boardSizeOf(part);
  const exact = part.specs?.dimmSlots;
  if (exact) return { size, max: exact, common: exact };
  if (size === 0 || TWO_SLOT_BOARD.test(part.title)) return { size, max: 2, common: 2 };
  if (size === 3 || isHedt(socket)) return { size: 3, max: 8, common: 4 };
  return { size, max: 4, common: size === 1 ? 2 : 4 };
};

export const memory: Rule = ({ build, mb, ram }) => {
  if (!ram || !build.ram) return [];
  const notes: Note[] = [];
  const slots: Note["slots"] = ["ram", "motherboard"];

  if (ram.sodimm && !(build.motherboard && boardSizeOf(build.motherboard) === 0)) {
    notes.push({ level: "warn", code: "ram-sodimm", slots });
  } else if (ram.type && mb?.memory) {
    notes.push(
      ram.type === mb.memory
        ? { level: "ok", code: "ram-type-match", vars: { type: ram.type }, slots }
        : { level: "warn", code: "ram-type-mismatch", vars: { ram: ram.type, board: mb.memory }, slots },
    );
  }

  // only a count the board can't hold for sure is a warning; one that many boards of its size can't hold is a heads-up
  if (build.motherboard) {
    const { size, max, common } = memorySlots(build.motherboard, mb?.socket);
    const sticks = ram.sticks * quantityOf(build.ram);
    if (sticks > max) notes.push({ level: "warn", code: "ram-too-many-sticks", vars: { n: sticks, slots: max }, slots });
    else if (sticks > common) notes.push({ level: "info", code: "ram-check-slots", vars: { n: sticks, size: SIZES[size], slots: common }, slots });
  }

  const cap = mb?.chipset && ram.type ? MEMORY_CAP[mb.chipset]?.[ram.type] : undefined;
  if (cap && ram.speed && ram.speed > cap && ram.type === mb?.memory) {
    notes.push({ level: "info", code: "ram-speed-capped", vars: { chipset: mb!.chipset!, speed: ram.speed, cap }, slots });
  }
  return notes;
};

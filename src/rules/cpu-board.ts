import { NEEDS_BIOS } from "../data/bios";
import { LGA1151_OLD } from "../data/chipsets";
import type { Note } from "../types";
import type { Rule } from "./context";

export const cpuBoard: Rule = ({ cpu, mb }) => {
  if (!cpu?.socket || !mb?.socket) return [];
  const slots: Note["slots"] = ["cpu", "motherboard"];
  if (cpu.socket !== mb.socket) return [{ level: "warn", code: "socket-mismatch", vars: { cpu: cpu.socket, board: mb.socket }, slots }];
  const { gen, socket } = cpu;
  const { chipset } = mb;
  // LGA1151 is two sockets in one
  if (socket === "LGA1151" && chipset && gen !== undefined && LGA1151_OLD.has(chipset) !== gen <= 7) {
    return [{ level: "warn", code: "chipset-generation-mismatch", slots }];
  }
  const notes: Note[] = [{ level: "ok", code: "socket-match", vars: { socket }, slots }];
  if (gen !== undefined && chipset && NEEDS_BIOS.some((r) => r.socket === socket && gen >= r.from && gen <= (r.to ?? 99) && r.chipsets.includes(chipset))) {
    notes.push({ level: "info", code: "bios-update", slots });
  }
  return notes;
};

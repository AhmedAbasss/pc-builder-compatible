import { SIZES } from "../data/sizes";
import { boardSizeOf, quantityOf } from "../parse/resolve";
import { driveKind } from "../parse/storage";
import type { Note } from "../types";
import type { Rule } from "./context";

// drives <-> motherboard ports: the board's description gives its SATA count; otherwise (and for M.2) this uses what
// boards of that size usually offer. Only ever a heads-up. External drives plug into USB and SAS drives into a
// controller card, so neither takes a port.
export const storage: Rule = ({ build, selection }) => {
  const notes: Note[] = [];
  const drives = selection?.storage ?? (build.storage ? [build.storage] : []);
  if (drives.some((d) => driveKind(d) === "SAS")) notes.push({ level: "warn", code: "storage-sas", slots: ["storage"] });
  if (!build.motherboard || !drives.length) return notes;

  const slots: Note["slots"] = ["storage", "motherboard"];
  const size = boardSizeOf(build.motherboard);
  const m2Slots = [1, 2, 3, 4][size] ?? 2;
  const exactSata = build.motherboard.specs?.sataPorts;
  const sataPorts = exactSata ?? [2, 4, 6, 8][size] ?? 4;
  const count = (kind: string) => drives.filter((d) => driveKind(d) === kind).reduce((n, d) => n + quantityOf(d), 0);
  const m2 = count("M.2");
  const sata = count("SATA");
  if (m2 > m2Slots) notes.push({ level: "info", code: "storage-m2-slots", vars: { n: m2, size: SIZES[size], slots: m2Slots }, slots });
  if (sata > sataPorts) {
    notes.push(
      exactSata
        ? { level: "info", code: "storage-sata-ports-exact", vars: { n: sata, slots: sataPorts }, slots }
        : { level: "info", code: "storage-sata-ports", vars: { n: sata, size: SIZES[size], slots: sataPorts }, slots },
    );
  }
  if (drives.some((d) => driveKind(d) === "USB")) notes.push({ level: "info", code: "storage-external", slots, scope: "build" });
  return notes;
};

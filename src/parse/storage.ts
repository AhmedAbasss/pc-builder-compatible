import type { Part, PartSpecs } from "../types";

// NVMe / M.2 drives sit on the board itself; everything else (HDD, SATA SSD) needs a SATA port
export const M2_DRIVE = /nvme|m\.2|\bm2\b/i;
// USB drives: WD My Passport / My Book, Seagate Expansion, Samsung T5/T7/T9, Lexar SL300, SanDisk E30, enclosures
const EXTERNAL_DRIVE = /\bexternal\b|\bportable\b|my\s*(?:passport|book)\b|seagate\s+expansion\b|samsung\s+t[579]\b|\bSL300\b|\bE30\b|enclosure/i;
// Server drives on a SAS interface (upper case only, as the titles write it)
const SAS_DRIVE = /\bSAS\b/;

// what a drive plugs into: the title's words first, else the description's interface, else a SATA port
export const driveKind = (drive: Part): NonNullable<PartSpecs["drive"]> =>
  EXTERNAL_DRIVE.test(drive.title) ? "USB" : SAS_DRIVE.test(drive.title) ? "SAS" : M2_DRIVE.test(drive.title) ? "M.2" : (drive.specs?.drive ?? "SATA");

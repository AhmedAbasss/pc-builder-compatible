import type { Memory, Socket } from "./sockets";

export const CHIPSETS: Record<string, Socket> = {
  Z890: "LGA1851", B860: "LGA1851", H810: "LGA1851",
  Z790: "LGA1700", Z690: "LGA1700", B760: "LGA1700", B660: "LGA1700", H770: "LGA1700", H670: "LGA1700", H610: "LGA1700", Q670: "LGA1700", W680: "LGA1700",
  Z590: "LGA1200", B560: "LGA1200", H570: "LGA1200", H510: "LGA1200", Q570: "LGA1200", Z490: "LGA1200", B460: "LGA1200", H470: "LGA1200", H410: "LGA1200", Q470: "LGA1200",
  Z390: "LGA1151", Z370: "LGA1151", H370: "LGA1151", B365: "LGA1151", B360: "LGA1151", H310: "LGA1151", Q370: "LGA1151",
  Z270: "LGA1151", H270: "LGA1151", B250: "LGA1151", Z170: "LGA1151", H170: "LGA1151", B150: "LGA1151", H110: "LGA1151",
  X870: "AM5", B850: "AM5", B840: "AM5", X670: "AM5", B650: "AM5", A620: "AM5",
  X570: "AM4", B550: "AM4", A520: "AM4", B450: "AM4", X470: "AM4", B350: "AM4", X370: "AM4", A320: "AM4",
  X299: "LGA2066", W790: "LGA4677", X399: "TR4",
};

// Workstation chipsets whose names don't follow the letter + 3 digits pattern
export const HEDT_CHIPSETS: [RegExp, Socket][] = [[/\bTRX40\b/i, "sTRX4"], [/\bWRX80\b/i, "sWRX8"], [/\b(?:TRX50|WRX90)\b/i, "sTR5"], [/\bX99\b/i, "LGA2011-3"]];

// LGA1151 is two sockets in one: 100/200-series boards take 6th/7th-gen CPUs, 300-series boards 8th/9th-gen
export const LGA1151_OLD = new Set(["Z270", "H270", "B250", "Z170", "H170", "B150", "H110"]);

// Chipsets that can't overclock memory, so a fast kit runs at the platform's rated speed (MT/s)
export const MEMORY_CAP: Record<string, Partial<Record<Memory, number>>> = {
  H610: { DDR4: 3200, DDR5: 4800 },
  H510: { DDR4: 3200 },
  H410: { DDR4: 2933 },
};

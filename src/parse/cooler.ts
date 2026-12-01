import type { Mount } from "../data/sockets";

export const coolerMounts = (title: string): Set<Mount> => {
  const mounts = new Set<Mount>();
  for (const [, list] of title.matchAll(/LGA\s*-?\s*([\dx/,&+ -]+)/gi)) {
    for (const n of list.match(/\d{3,4}/g) ?? []) {
      if (n === "1851" || n === "1700") mounts.add("LGA1700");
      else if (n === "1200" || n.startsWith("115")) mounts.add("LGA1200");
      else if (n === "2066" || n === "2011") mounts.add("LGA2066");
      else if (n === "4677") mounts.add("LGA4677");
    }
  }
  if (/\bAM[45]\b/i.test(title)) mounts.add("AM4");
  if (/threadripper|\bs?TRX?4(?:0)?\b|\bsWRX8\b|\bsTR5\b/i.test(title)) mounts.add("TR");
  return mounts;
};

// The cooler slot also sells paste, pads, fans, hubs and mounting kits: those say nothing about the CPU.
// "Cooler Master" is a brand, so it doesn't make a fan kit a cooler.
const COOLER_WORD = /cooler|liquid|\baio\b|freezer|water|tower|heat\s*sink/i;
const ACCESSORY_WORD = /paste|thermal\s*pad|\bpads?\b|\bhub\b|controller|mounting|bracket|\bfans?\b|\bpack\b/i;
export const isCpuCooler = (title: string) => {
  const t = title.replace(/cooler\s*master/gi, "");
  return COOLER_WORD.test(t) || !ACCESSORY_WORD.test(t);
};

export const vendor = (title: string): "Intel" | "AMD" | undefined => {
  const intel = /\bintel\b/i.test(title);
  const amd = /\bamd\b/i.test(title);
  return intel === amd ? undefined : intel ? "Intel" : "AMD";
};

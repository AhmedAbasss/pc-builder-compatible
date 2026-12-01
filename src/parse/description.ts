import type { PartSpecs, Slot } from "../types";

const ENTITIES: Record<string, string> = { amp: "&", nbsp: " ", lt: "<", gt: ">", quot: '"', apos: "'" };

// One spec per line: block tags, table rows and bullets break lines; a table row's cells become "label: value".
// Dashes (incl. the non-breaking U+2011 in "Micro‑ATX"), odd spaces and quote marks are made plain.
export const descriptionLines = (html: string) =>
  (html || "")
    .slice(0, 20000)
    .replace(/<\/t[dh]>\s*<t[dh][^>]*>/gi, ": ")
    .replace(/<\/?(?:p|li|tr|h\d|br|div|ul|ol|table|tbody|hr|pre|figure)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (_, name: string) => ENTITIES[name.toLowerCase()] ?? " ")
    .replace(/[‐-―−]/g, "-")
    .replace(/[\u00a0\u2000-\u200b\u202f\u3000]/g, " ")
    .replace(/[″“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[•◦·]/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

// a "Label:" further along a run-on line ends the value before it (a lone capital is a unit: "600 W Dimensions:")
const NEXT_LABEL = /\s(?:[A-Z][A-Za-z0-9./&+-]+(?:\s[A-Za-z0-9./&()+-]+){0,4})\s?:\s/;
// a line that starts another spec, except the size and maker lines that sit under a heading
const LABEL_LINE = /^[A-Z][^:]{1,40}:/;
const LIST_ITEM = /^(?:intel|amd|e-?atx|atx|micro|m-?atx|mini|itx)\b/i;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

// The text after each of `labels`: on the same line ("Socket: AM5"), inside a run-on line, or, for a heading
// with nothing after it ("Motherboard Support:"), the list on the lines below it
export const labelled = (lines: string[], labels: string[]) => {
  const out: string[] = [];
  const re = new RegExp(`(?:^|[\\s(])(?:${labels.map(escape).join("|")})\\b\\s*(?:\\([^)]{0,30}\\))?\\s*[:\\-]?\\s*`, "gi");
  lines.forEach((line, n) => {
    for (const m of Array.from(line.matchAll(re))) {
      let rest = line.slice(m.index! + m[0].length);
      const cut = rest.slice(1).search(NEXT_LABEL);
      if (cut >= 0) rest = rest.slice(0, cut + 1);
      if (m.index === 0 && !rest.replace(/[\s:.-]/g, "")) {
        const below: string[] = [];
        for (const next of lines.slice(n + 1, n + 9)) {
          if (LABEL_LINE.test(next) && !LIST_ITEM.test(next)) break;
          below.push(next);
        }
        rest = below.join(", ");
      }
      out.push(rest.slice(0, 220));
    }
  });
  return out;
};

const SOCKET = /\bLGA\s*-?\s*(1851|1700|1200|1151|1150|1155|1156|2066|4677|775|1366|2011(?:-?v?3)?)\b|\bAM([45])\b|\b(sTRX4|sWRX8|sTR5|TR4)\b/gi;
const socketsIn = (text: string) => Array.from(text.matchAll(SOCKET)).map((m) => (m[1] ? `LGA${m[1].replace(/-?v?3$/, "-3")}` : m[2] ? `AM${m[2]}` : m[3]));
// Intel sockets written as bare numbers after "LGA" or under an Intel label: "LGA 115X / 1200 / 1700", "Intel: 115x, 17xx"
const INTEL_NUMBER = /\b(1851|17xx|1700|1200|115x|1150|1151|1155|1156|20xx|2011|2066|4677|1366|775)\b/gi;
const intelNumbers = (text: string) =>
  Array.from(text.matchAll(INTEL_NUMBER)).map((m) => {
    const n = m[1].toLowerCase();
    return n === "17xx" ? "LGA1700" : n === "115x" ? "LGA1151" : n === "20xx" ? "LGA2066" : `LGA${n}`;
  });

export const sizesIn = (text: string) => {
  const t = text.replace(/\be\s?atx\b/gi, "E-ATX").replace(/\bm\s+atx\b/gi, "Micro-ATX");
  const found: number[] = [];
  if (/mini[- ]?itx|\bitx\b/i.test(t)) found.push(0);
  if (/micro[- ]?atx|\bm-?atx\b|\bµ-?atx\b/i.test(t)) found.push(1);
  if (/(?:^|[^a-z-])atx\b/i.test(t.replace(/e-?atx|micro[- ]?atx|\bm-?atx|mini[- ]?atx|extended[- ]atx|atx\s*(?:psu|power|12v|3\.\d|2\.\d)/gi, ""))) found.push(2);
  if (/\be-?atx\b|\beeb\b|extended[- ]atx/i.test(t)) found.push(3);
  return found;
};

const millimetres = (text: string) => Array.from(text.matchAll(/(\d{2,3}(?:\.\d)?)\s*mm/gi)).map((m) => Number(m[1]));
// a clearance ends where the next heading joined onto it starts; a bare number right after the label is mm
const clearance = (text: string) => {
  const value = text.split(/,\s*(?=[A-Z][A-Za-z]+\s[A-Za-z])/)[0].slice(0, 90);
  const mm = millimetres(value);
  if (mm.length) return mm;
  const bare = value.match(/^\D{0,12}(\d{2,3})\b(?!\s*(?:x|×|\.|%|w\b|v\b|rpm|db|cfm|gb|"))/i);
  return bare ? [Number(bare[1])] : [];
};
// "228 × 123 × 50 mm": the unit follows only the last number
const dimensions = (text: string) => {
  const m = text.match(/(\d{2,3}(?:\.\d)?)\s*(?:mm)?\s*[x×]\s*(\d{2,3}(?:\.\d)?)\s*(?:mm)?(?:\s*[x×]\s*(\d{2,3}(?:\.\d)?))?\s*mm/i);
  return m ? [m[1], m[2], m[3]].filter(Boolean).map(Number) : [];
};
const numberIn = (re: RegExp) => (text: string) => {
  const n = Number(text.match(re)?.[1]);
  return n || undefined;
};
const memoryIn = (text: string) => text.match(/DDR([345])/i)?.[0].toUpperCase() as PartSpecs["memory"];

export const parseDescription = (slot: Slot, description: string | undefined): PartSpecs | undefined => {
  if (!description) return undefined;
  const lines = descriptionLines(description);
  const first = <T>(labels: string[], read: (text: string) => T | undefined) => {
    for (const text of labelled(lines, labels)) {
      const value = read(text);
      if (value !== undefined && !(Array.isArray(value) && !value.length)) return value;
    }
    return undefined;
  };
  const s: PartSpecs = {};

  if (slot === "cpu") {
    s.socket = first(["sockets supported", "socket supported", "processor socket", "cpu socket", "socket"], (t) => socketsIn(t)[0]);
    // "N/A" is not "none": the Ryzen 7 9850X3D's page says N/A and the chip has graphics
    s.igpu = first(["processor graphics", "integrated graphics", "graphics model", "graphics"], (t) =>
      /^(?:none|no\b|not available|requires? discrete|disabled)/i.test(t) ? false : /^(?:yes|intel|amd|radeon|uhd|arc|integrated)/i.test(t) ? true : undefined,
    );
  }

  if (slot === "motherboard") {
    s.socket = first(["cpu socket", "processor socket", "socket", "socket / cpu support"], (t) => socketsIn(t)[0]);
    s.chipset = first(["chipset"], (t) => t.match(/\b([ABHQWXZ]\d{3}E?|TRX40|WRX80|TRX50|WRX90|X99)\b/i)?.[1].toUpperCase());
    s.memory = first(["memory type", "memory support", "memory slots", "memory", "dimm"], memoryIn);
    s.board = first(["form factor", "size"], (t) => {
      const sizes = sizesIn(t.slice(0, 40));
      return sizes.length ? Math.max(...sizes) : undefined;
    });
    const all = lines.join(" \n ");
    s.dimmSlots =
      numberIn(/(\d)\s*[x×]\s*(?:DDR[345]\s*)?(?:U?-?DIMM|memory\s*slots?)/i)(all) ??
      numberIn(/memory\s*slots?\s*:?\s*(\d)\b/i)(all) ??
      numberIn(/(\d)\s*DIMM\s*slots?/i)(all) ??
      first(["memory support", "memory"], numberIn(/^(\d)\s*[x×]\s*DDR[345]\b/i));
    s.sataPorts = Math.max(0, ...Array.from(all.matchAll(/(\d)\s*(?:[x×]\s*)?SATA\s*(?:3|III|6\s*Gb|ports?)/gi)).map((m) => Number(m[1]))) || undefined;
  }

  if (slot === "case") {
    const boardLabels = ["motherboard support", "motherboard compatibility", "motherboard compatiblity", "supported motherboards", "motherboard form factor", "compatible motherboards", "form factors", "motherboard", "form factor"];
    s.maxBoard = first(boardLabels, (t) => {
      const sizes = sizesIn(t.slice(0, 120));
      return sizes.length ? Math.max(...sizes) : undefined;
    });
    // "E-ATX (Up to 305 × 277mm)": wider E-ATX boards don't fit
    if (s.maxBoard === 3) s.boardLimit = first(boardLabels, (t) => t.slice(0, 120).match(/e-?atx[^,;]{0,25}?(?:up to|max|≤)\s*([\d.\s×x]*\d{3}\s*mm)/i)?.[1].replace(/\s+/g, " "));
    s.coolerClearance = first(["maximum cpu cooler height", "max cpu cooler height", "cpu cooler height", "cpu cooler clearance", "cpu cooler support", "cpu cooler"], (t) => clearance(t)[0]);
    s.gpuClearance = first(
      ["maximum graphics card length", "max graphics card length", "maximum gpu length", "max gpu length", "gpu length", "graphics card length", "vga length limitation", "vga length", "gpu clearance", "graphics card", "gpu support"],
      (t) => {
        const values = clearance(t);
        return values.length ? [Math.max(...values), Math.min(...values)].filter((v, i, all) => all.indexOf(v) === i) : undefined;
      },
    );
  }

  if (slot === "cooler") {
    const found = new Set<string>();
    for (const t of labelled(lines, ["cpu compatibility", "socket compatibility", "supported sockets", "socket support", "cpu socket", "socket", "amd socket support", "amd", "compatibility", "compatible with", "platform"])) {
      socketsIn(t).forEach((x) => found.add(x));
      // "LGA 1851 / 1700 / 1200", "Intel: 115x, 1200; AMD: AM5"
      for (const part of t.match(/(?:intel|lga)[^;|]*?(?=\bamd\b|;|\||$)/gi) ?? []) intelNumbers(part).forEach((x) => found.add(x));
    }
    for (const t of labelled(lines, ["intel socket support", "intel sockets", "intel"])) intelNumbers(t.split(/\bamd\b/i)[0]).forEach((x) => found.add(x));
    if (found.size) s.sockets = Array.from(found);
    // air coolers give "W × D × H": the height is the last side, which is only a guess the checks treat as such
    s.height = first(["cooler height", "height"], (t) => millimetres(t.slice(0, 30))[0]) ?? first(["dimensions"], (t) => dimensions(t).at(-1));
  }

  if (slot === "gpu") {
    s.recPsu = first(["recommended psu", "recommended power supply", "minimum psu", "minimum system power", "recommended system power", "system power"], numberIn(/(\d{3,4})\s*w/i));
    s.length = first(["card length", "length", "dimensions"], (t) => {
      const sides = dimensions(t);
      const values = sides.length ? sides : millimetres(t.slice(0, 60));
      return values.length ? Math.max(...values) : undefined;
    });
  }

  if (slot === "ram") {
    s.ramType = first(["memory type", "type", "technology", "ddr"], memoryIn);
    s.speed = first(["speed", "frequency", "tested speed", "memory speed"], numberIn(/(\d{4,5})\s*(?:mt|mhz)/i));
    s.sticks = first(["kit configuration", "configuration", "capacity", "kit", "modules"], numberIn(/(\d)\s*[x×]\s*\d+\s*gb/i));
  }

  if (slot === "storage") {
    const iface = first(["interface", "connector", "connection"], (t) => (/usb|thunderbolt/i.test(t) ? "USB" : /\bsas\b/i.test(t) ? "SAS" : /nvme|pcie|pci-e/i.test(t) ? "M.2" : /sata/i.test(t) ? "SATA" : undefined));
    const form = first(["form factor", "size"], (t) => (/m\.2|2280|2242|2230/i.test(t) ? "M.2" : /2\.5|3\.5/.test(t) ? "SATA" : undefined));
    s.drive = iface === "USB" || iface === "SAS" ? iface : form === "M.2" || iface === "M.2" ? "M.2" : (iface ?? form) as PartSpecs["drive"];
  }

  if (slot === "psu") {
    s.watts = first(["output wattage", "wattage", "rated power", "continuous power", "total power", "max output power", "output power", "power"], numberIn(/(\d{3,4})\s*w/i));
  }

  if (slot === "ups") {
    const capacity = ["capacity", "rated capacity", "power capacity", "output capacity", "va rating", "output power", "rated power"];
    s.va = first(capacity, (t) => {
      const kva = t.match(/(\d+(?:\.\d+)?)\s*kva/i);
      return kva ? Math.round(Number(kva[1]) * 1000) : numberIn(/(\d{3,5})\s*va/i)(t);
    });
    s.watts = first(capacity, numberIn(/(\d{3,5})\s*w\b/i));
  }

  const kept = Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) as PartSpecs;
  return Object.keys(kept).length ? kept : undefined;
};

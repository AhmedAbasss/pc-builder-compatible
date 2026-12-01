import { CHIPSETS, HEDT_CHIPSETS } from "../data/chipsets";
import { platformMemory, type Memory, type Socket } from "../data/sockets";
import { namedSocket } from "./socket-name";

export type Board = { socket?: Socket; memory?: Memory; chipset?: string };

export const board = (title: string): Board => {
  const upper = title.toUpperCase();
  const chipset = Array.from(upper.matchAll(/(?:^|[^A-Z0-9])([A-Z]\d{3})(?!\d)/g)).find((m) => m[1] in CHIPSETS)?.[1];
  const socket = namedSocket(title) ?? HEDT_CHIPSETS.find(([re]) => re.test(title))?.[1] ?? (chipset ? CHIPSETS[chipset] : undefined);
  const marked = title.match(/\bDDR([345])\b/i)?.[1] ?? title.match(/\bD([345])\b/i)?.[1];
  return { socket, chipset, memory: marked ? (`DDR${marked}` as Memory) : platformMemory(socket) };
};

// Flagship lines that are E-ATX without saying so in the title (ROG Maximus Extreme, MSI MEG ... ACE/GODLIKE, AORUS XTREME)
const BIG_BOARD = /\bgodlike\b|\b(?:maximus|crosshair)\b.*\bextreme\b|\baorus\b.*\bxtreme\b|\bmeg\b.*\bace\b/i;

export const boardSize = (title: string): number => {
  if (/\be-?atx\b/i.test(title) || BIG_BOARD.test(title)) return 3;
  // "B650I AORUS" / "ROG STRIX B760-I": the trailing I is Mini-ITX
  if (/itx/i.test(title) || /(?:^|[^A-Z0-9])[ZBHXA]\d{3}E?-?I(?![A-Z0-9])/i.test(title)) return 0;
  // ROG STRIX x-G boards are Micro-ATX
  if (/micro[- ]?atx|(?:^|[^a-z0-9])[muµμ]-?atx\b|(?:^|[^A-Z0-9])[ZBHXA]\d{3}M(?![A-Z0-9]{3})|strix\s+[zbhxa]\d{3}e?-g\b/i.test(title)) return 1;
  return 2;
};

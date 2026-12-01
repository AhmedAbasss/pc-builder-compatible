import { platformMemory, type Socket } from "../data/sockets";
import type { Part } from "../types";
import { board, boardSize, type Board } from "./board";
import { caseSize } from "./case";
import { cpuInfo, type Cpu } from "./cpu";
import { gpuSpecs } from "./gpu";
import { psuWatts } from "./psu";
import { ramInfo, type Ram } from "./ram";

// The description wins where it states a value: it lists the sizes and sockets the title only hints at ("Mid Tower"
// is a guess, "Motherboard Support: E-ATX" is not). A part without specs is judged on its title.
// Where both give a number and disagree, the safer one is used.

export const cpuOf = (part: Part): Cpu | undefined => {
  const cpu = cpuInfo(part.title);
  const socket = (part.specs?.socket as Socket | undefined) ?? cpu?.socket;
  if (!cpu && !socket) return undefined;
  const base: Cpu = cpu ?? { maker: socket!.startsWith("LGA") ? "Intel" : "AMD", watts: 90 };
  return { ...base, socket, igpu: part.specs?.igpu ?? base.igpu };
};

export const boardOf = (part: Part): Board => {
  const b = board(part.title);
  const socket = (part.specs?.socket as Socket | undefined) ?? b.socket;
  // the title's "X870" and the description's "X870E" are the same family for every rule here
  const chipset = b.chipset ?? part.specs?.chipset?.replace(/E$/, "");
  const marked = /\bDDR[345]\b|\bD[345]\b/i.test(part.title);
  return { socket, chipset, memory: marked ? b.memory : (part.specs?.memory ?? platformMemory(socket)) };
};

export const boardSizeOf = (part: Part) => part.specs?.board ?? boardSize(part.title);
export const caseSizeOf = (part: Part) => part.specs?.maxBoard ?? caseSize(part.title);

export const ramOf = (part: Part): Ram => {
  const r = ramInfo(part.title);
  const s = part.specs;
  return { ...r, type: r.type ?? s?.ramType, speed: r.speed ?? s?.speed, sticks: /(\d)\s*[x×]\s*\d+\s*gb/i.test(part.title) ? r.sticks : (s?.sticks ?? r.sticks) };
};

export const psuOf = (part: Part) => {
  const both = [psuWatts(part.title), part.specs?.watts].filter((w): w is number => !!w);
  return both.length ? Math.min(...both) : undefined;
};

// the card maker's PSU advice: what the description says, else the table
export const recommendedPsu = (part: Part) => part.specs?.recPsu ?? gpuSpecs(part.title)?.recommended;

export const quantityOf = (part: { quantity?: number }) => Math.max(1, part.quantity ?? 1);

import type { Memory } from "../data/sockets";

export type Ram = { type?: Memory; sodimm: boolean; sticks: number; speed?: number };

export const ramInfo = (title: string): Ram => {
  const type = title.match(/DDR([345])/i)?.[1];
  const speed = Number((title.match(/(\d{4,5})\s*(?:mt\/?s|mhz)/i) ?? title.match(/DDR[345][-\s]*(\d{4,5})/i) ?? title.match(/(\d{4,5})\s*cl\d/i))?.[1]);
  return {
    type: type ? (`DDR${type}` as Memory) : undefined,
    sodimm: /so-?dimm|\b(?:laptop|notebook)\s*(?:ram|memory)/i.test(title),
    // "(2x16GB)", "KIT 2X32GB", "(1×32 GB)": the number before the x is how many sticks come in the box
    sticks: Number(title.match(/(\d)\s*[x×]\s*\d+\s*gb/i)?.[1]) || 1,
    speed: speed >= 1066 && speed <= 10000 ? speed : undefined,
  };
};

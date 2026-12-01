import type { Socket } from "../data/sockets";

// "LGA1700", "LGA 1200", "AM5" written out in a title
export const namedSocket = (title: string): Socket | undefined => {
  const lga = title.match(/\bLGA\s*-?(1851|1700|1200|1151|1150|1155|2066|4677)\b/i)?.[1];
  if (lga) return `LGA${lga}` as Socket;
  if (/\bLGA\s*-?2011-?v?3\b/i.test(title)) return "LGA2011-3";
  const am = title.match(/\bAM([45])\b/i)?.[1];
  if (am) return `AM${am}` as Socket;
  const tr = title.match(/\b(?:sTRX4|sWRX8|sTR5|TR4)\b/i)?.[0].toLowerCase();
  return tr ? (({ strx4: "sTRX4", swrx8: "sWRX8", str5: "sTR5", tr4: "TR4" }) as Record<string, Socket>)[tr] : undefined;
};

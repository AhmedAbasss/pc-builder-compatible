import type { Socket } from "./sockets";

// A new CPU in an older board of the same socket: it works once the BIOS knows the chip, which the box may not have
export const NEEDS_BIOS: { socket: Socket; from: number; to?: number; chipsets: string[] }[] = [
  { socket: "LGA1700", from: 13, chipsets: ["Z690", "B660", "H610", "H670", "Q670", "W680"] },
  { socket: "LGA1200", from: 11, to: 11, chipsets: ["Z490", "H470", "B460", "H410", "Q470"] },
  { socket: "LGA1151", from: 9, to: 9, chipsets: ["Z370", "H370", "B360", "H310", "Q370"] },
  { socket: "AM4", from: 4, chipsets: ["A320", "B350", "X370", "B450", "X470"] },
  { socket: "AM4", from: 3, to: 3, chipsets: ["A320", "B350", "X370"] },
];

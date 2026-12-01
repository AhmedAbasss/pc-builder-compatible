export type Socket = "LGA1851" | "LGA1700" | "LGA1200" | "LGA1151" | "LGA1150" | "LGA1155" | "AM5" | "AM4" | HedtSocket;
// Workstation (HEDT) platforms: rarely sold, but a mainstream CPU must not look like it fits their boards
export type HedtSocket = "LGA2066" | "LGA2011-3" | "LGA4677" | "TR4" | "sTRX4" | "sWRX8" | "sTR5";
export type Memory = "DDR3" | "DDR4" | "DDR5";

export const HEDT_DDR5 = new Set<Socket>(["LGA4677", "sTR5"]);
export const isHedt = (socket?: Socket) => !!socket && ["LGA2066", "LGA2011-3", "LGA4677", "TR4", "sTRX4", "sWRX8", "sTR5"].includes(socket);

// the memory a platform takes when only one kind fits it (LGA1700 and LGA1151 boards come in both)
export const platformMemory = (socket?: Socket): Memory | undefined =>
  socket === "LGA1851" || socket === "AM5" || (socket && HEDT_DDR5.has(socket))
    ? "DDR5"
    : socket === "AM4" || socket === "LGA1200" || isHedt(socket)
      ? "DDR4"
      : socket === "LGA1150" || socket === "LGA1155"
        ? "DDR3"
        : undefined;

// Mounting groups: LGA1851 coolers fit LGA1700, the LGA1200/115x family shares one pattern, AM5 reuses AM4's
export type Mount = "LGA1700" | "LGA1200" | "LGA2066" | "LGA4677" | "AM4" | "TR";

export const mountOf = (socket: Socket): Mount =>
  socket === "LGA1851" || socket === "LGA1700"
    ? "LGA1700"
    : socket === "AM5" || socket === "AM4"
      ? "AM4"
      : socket === "LGA2066" || socket === "LGA2011-3"
        ? "LGA2066"
        : socket === "LGA4677"
          ? "LGA4677"
          : isHedt(socket)
            ? "TR"
            : "LGA1200";

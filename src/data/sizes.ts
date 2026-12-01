// Board and case sizes, smallest to largest. Boards named like B760M are Micro-ATX; a board with no size
// hint is taken as ATX, while a case with no size hint stays unknown (no verdict).
export const SIZES = ["Mini-ITX", "Micro-ATX", "ATX", "E-ATX"] as const;

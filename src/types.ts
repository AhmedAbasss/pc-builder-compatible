/** The parts the checks know about. */
export type Slot = "cpu" | "motherboard" | "ram" | "storage" | "gpu" | "psu" | "case" | "cooler" | "monitor" | "ups";

/**
 * What a product's description says that its title may not: the sizes, sockets and counts the checks need.
 * A value the text doesn't state stays undefined, so the checks fall back to the title.
 */
export type PartSpecs = {
  socket?: string;
  igpu?: boolean;
  chipset?: string;
  memory?: "DDR3" | "DDR4" | "DDR5";
  // board sizes, smallest to largest: 0 Mini-ITX, 1 Micro-ATX, 2 ATX, 3 E-ATX
  board?: number;
  dimmSlots?: number;
  sataPorts?: number;
  // case: the largest board it takes, and the width limit when it takes E-ATX only up to a size
  maxBoard?: number;
  boardLimit?: string;
  coolerClearance?: number;
  // case: the longest card it takes; two values when it depends on the fans or radiator fitted
  gpuClearance?: number[];
  sockets?: string[];
  // graphics card length, air cooler height (mm)
  length?: number;
  height?: number;
  recPsu?: number;
  ramType?: "DDR3" | "DDR4" | "DDR5";
  speed?: number;
  sticks?: number;
  drive?: "M.2" | "SATA" | "USB" | "SAS";
  watts?: number;
  va?: number;
};

export type Part = {
  title: string;
  specs?: PartSpecs;
  /** How many the build uses (two RAM kits, four drives). Absent means 1. */
  quantity?: number;
};

/** One part per slot: the view most checks work on. */
export type Build = Partial<Record<Slot, Part>>;

/** Every chosen part per slot, for builds with several drives, coolers or monitors. */
export type Selection = Partial<Record<Slot, Part[]>>;

/** "warn": won't work or likely won't. "info": worth knowing. "ok": confirmed. */
export type Level = "ok" | "info" | "warn";

export type NoteCode =
  | "socket-mismatch" | "chipset-generation-mismatch" | "socket-match" | "bios-update"
  | "cpu-bundle" | "motherboard-bundle" | "no-integrated-graphics"
  | "ram-sodimm" | "ram-type-match" | "ram-type-mismatch" | "ram-too-many-sticks" | "ram-check-slots" | "ram-speed-capped"
  | "storage-sas" | "storage-m2-slots" | "storage-sata-ports-exact" | "storage-sata-ports" | "storage-external"
  | "case-too-small" | "case-eatx-limit" | "case-fits-board" | "case-size-unknown"
  | "gpu-too-long" | "gpu-tight-fit" | "gpu-fits"
  | "cooler-socket-ok" | "cooler-socket-unlisted" | "cooler-socket-mismatch" | "cooler-brand-mismatch" | "cooler-too-tall" | "cooler-missing"
  | "psu-too-small" | "psu-below-gpu-recommendation" | "psu-covers-build" | "psu-meets-gpu-recommendation"
  | "ups-rating-conflict" | "ups-is-strip" | "ups-is-battery" | "ups-is-mini" | "ups-rating-unknown" | "ups-too-small" | "ups-tight" | "ups-ok" | "ups-line-interactive";

export type Note = {
  level: Level;
  /** Stable identifier; turn it into text with `formatNote`. */
  code: NoteCode;
  vars?: Record<string, string | number>;
  /** The parts the verdict is about. */
  slots: Slot[];
  /** "build": a hint about the whole build rather than the fit of one part, so `partFit` skips it. */
  scope?: "build";
};

/** Assumptions behind the power figures. Every value has a default. */
export type PowerOptions = {
  mainsVolts?: number;
  psuEfficiency?: number;
  /** Margin on top of the peak draw when sizing a PSU (1.1 = 10%). */
  headroom?: number;
  minPsuWatts?: number;
  /** Keyboard, mouse, speakers and the like, drawn from the wall. */
  peripheralWatts?: number;
  /** Watts per VA of a line-interactive UPS, and of an online one. */
  upsPowerFactor?: number;
  onlineUpsPowerFactor?: number;
  /** Common UPS sizes in VA, ascending. */
  upsSizes?: number[];
};

import type { PowerOptions } from "../types";

export const BASE_WATTS = 100; // board, RAM, drives and fans
export const MONITOR_WATTS = 30; // a screen whose size can't be read

export const POWER_DEFAULTS: Required<PowerOptions> = {
  mainsVolts: 220,
  psuEfficiency: 0.87,
  headroom: 1.1,
  minPsuWatts: 450, // smaller units are rarely worth buying for a desktop
  peripheralWatts: 35,
  upsPowerFactor: 0.6,
  onlineUpsPowerFactor: 0.9,
  upsSizes: [650, 850, 1000, 1200, 1500, 2000, 3000],
};

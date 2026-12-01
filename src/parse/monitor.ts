import { MONITOR_WATTS } from "../data/power";

// A screen's draw grows with its size: '27"', "32 inch", "86-Inch", or a bare size before the resolution ("Xiaomi A24I 24 FHD")
export const monitorWatts = (title: string) => {
  const m = title.match(/(\d{1,2}(?:\.\d)?)\s*(?:["″”]|''|-?\s*inch\b|in\b)/i) ?? title.match(/\s(\d{2}(?:\.\d)?)\s+(?:(?:W?Q|F|U)HD|[2458]K|monitor)\b/i);
  const inches = Number(m?.[1]);
  if (!inches) return MONITOR_WATTS;
  return inches < 17 ? 10 : inches <= 24.5 ? 25 : inches <= 29 ? 35 : inches <= 34 ? 45 : inches < 40 ? 60 : 100;
};

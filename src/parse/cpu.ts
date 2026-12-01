import type { Socket } from "../data/sockets";
import { namedSocket } from "./socket-name";

// `gen` is the Intel generation, or the Ryzen series digit (5 for a Ryzen 5 5600X); `watts` a rough peak draw;
// `noCooler` marks chips that are only sold without a cooler in the box (Intel K, Ryzen X on AM5, ...)
export type Cpu = { maker: "Intel" | "AMD"; socket?: Socket; gen?: number; igpu?: boolean; watts: number; noCooler?: boolean };

// Laptop suffixes (H, HX, U; Intel also P, Y): those chips are soldered, so there is no socket to check
const MOBILE_AMD = /^[hu]/i;
const MOBILE_INTEL = /^[hupy]/i;

const intelSocket = (gen: number): Socket | undefined =>
  gen >= 12 && gen <= 14 ? "LGA1700" : gen >= 10 ? "LGA1200" : gen >= 6 ? "LGA1151" : gen >= 4 ? "LGA1150" : gen >= 2 ? "LGA1155" : undefined;

export const cpuInfo = (title: string): Cpu | undefined => {
  // Threadripper: 1000/2000 on TR4, 3000 on sTRX4, PRO 3000WX/5000WX on sWRX8, 7000/9000 on sTR5
  const threadripper = title.match(/threadripper\W*(?:pro\W*)?(\d)\d{3}(wx)?/i);
  if (threadripper) {
    const series = Number(threadripper[1]);
    const socket = series <= 2 ? "TR4" : series >= 7 ? "sTR5" : threadripper[2] || series === 5 ? "sWRX8" : "sTRX4";
    return { maker: "AMD", socket, gen: series, igpu: false, watts: 280, noCooler: true };
  }

  // Ryzen: the first digit of the 4-digit model is the series (5000 = Zen 3 on AM4, 7000/8000/9000 = AM5)
  const ryzen = title.match(/ryzen\W*(?:ai\W*)?([3579])\s*(?:pro\s*)?(\d{4})([a-z0-9]*)/i);
  if (ryzen) {
    const tier = Number(ryzen[1]);
    const series = Number(ryzen[2][0]);
    const suffix = ryzen[3];
    const fast = /^x/i.test(suffix);
    const mobile = MOBILE_AMD.test(suffix);
    const socket = mobile ? undefined : series >= 7 ? "AM5" : series >= 1 && series <= 5 ? "AM4" : undefined;
    const watts = tier === 9 ? (fast ? (series >= 7 ? 230 : 142) : 110) : tier === 7 ? (fast ? 150 : 90) : tier === 5 ? (fast ? 120 : 90) : 65;
    // AM4 chips only have graphics when sold as G/GE/GT; AM5 chips all have a basic iGPU except the F models
    const igpu = socket === "AM4" ? /^g/i.test(suffix) : socket === "AM5" ? !/^f/i.test(suffix) : undefined;
    // every X chip on AM5 comes bare; on AM4 only the 5000-series X3D and Ryzen 7/9 X do (a 5600X still has a Wraith Stealth)
    const noCooler = fast && (socket === "AM5" || (socket === "AM4" && series === 5 && (/x3d/i.test(suffix) || tier >= 7)));
    return { maker: "AMD", socket, gen: series, igpu, watts, noCooler };
  }

  const ultra = title.match(/\bultra\s*([3579])\s*(?:processor\s*)?(\d{3})([a-z]*)/i);
  if (ultra) {
    const tier = Number(ultra[1]);
    const suffix = ultra[3];
    const k = /k/i.test(suffix);
    const desktop = ultra[2][0] === "2" && !MOBILE_INTEL.test(suffix);
    const watts = tier === 9 ? (k ? 250 : 220) : tier === 7 ? (k ? 250 : 200) : tier === 5 ? (k ? 160 : 125) : 90;
    return { maker: "Intel", socket: desktop ? "LGA1851" : undefined, igpu: desktop ? !/f/i.test(suffix) : undefined, watts, noCooler: desktop && k };
  }

  // "i5-12400F", "i7 14700K", "i3-8100"; a 5-digit model starts with the generation's two digits
  const intel = title.match(/\bi([3579])[-\s]?(\d{4,5})([a-z]{0,2})\b/i);
  if (intel) {
    const tier = Number(intel[1]);
    const digits = intel[2];
    const suffix = intel[3];
    const gen = Number(digits.length === 5 ? digits.slice(0, 2) : digits[0]);
    const k = /k/i.test(suffix);
    const mobile = MOBILE_INTEL.test(suffix);
    const watts = tier === 9 ? (k ? 250 : 220) : tier === 7 ? (k ? 250 : 200) : tier === 5 ? (k ? 180 : 150) : 90;
    // X / XE chips (i9-10900X, i7-7820X) are the LGA2066 workstation line, not their generation's mainstream socket
    if (/^x/i.test(suffix)) return { maker: "Intel", socket: gen >= 7 ? "LGA2066" : undefined, gen, igpu: false, watts, noCooler: true };
    return { maker: "Intel", socket: mobile ? undefined : intelSocket(gen), gen, igpu: mobile ? undefined : !/f/i.test(suffix), watts, noCooler: !mobile && k };
  }

  // the 2025 "Core 5 120F" / "Core 7 150" naming is Raptor Lake on LGA1700
  const core = title.match(/\bcore\s*([357])\s+(1\d{2})([a-z]*)\b/i);
  if (core) {
    const suffix = core[3];
    const mobile = MOBILE_INTEL.test(suffix);
    return { maker: "Intel", socket: mobile ? undefined : "LGA1700", gen: 14, igpu: mobile ? undefined : !/f/i.test(suffix), watts: Number(core[1]) === 7 ? 200 : 150 };
  }

  const pentium = title.match(/\b(?:pentium(?:\s*gold)?|celeron)\s*(?:processor\s*)?g(\d{4})/i);
  if (pentium) {
    const n = Number(pentium[1]);
    const socket: Socket = n >= 6900 ? "LGA1700" : n >= 5900 ? "LGA1200" : n >= 4000 ? "LGA1151" : n >= 3000 ? "LGA1150" : "LGA1155";
    return { maker: "Intel", socket, gen: undefined, igpu: true, watts: 70 };
  }

  const athlon = title.match(/\bathlon\s*(?:gold\s*|silver\s*|pro\s*)?(?:\d{3,4}ge?\b|x4\s*9\d{2})/i);
  if (athlon) return { maker: "AMD", socket: "AM4", igpu: !/x4/i.test(athlon[0]), watts: 65 };

  const socket = namedSocket(title);
  return socket ? { maker: socket.startsWith("LGA") ? "Intel" : "AMD", socket, watts: 90 } : undefined;
};

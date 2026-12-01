import { mountOf, type Mount, type Socket } from "../data/sockets";
import { coolerMounts, vendor } from "../parse/cooler";
import type { Cpu } from "../parse/cpu";
import type { Note } from "../types";
import type { Rule } from "./context";

// sockets a cooler's description lists, as mounting groups; LGA775 / LGA1366 coolers fit none of today's CPUs
const listedMounts = (sockets: string[]) => new Set(sockets.filter((s) => !/^LGA(?:775|1366)$/.test(s)).map((s) => mountOf(s as Socket)));
const MAINSTREAM: Record<Cpu["maker"], Mount[]> = { Intel: ["LGA1700", "LGA1200"], AMD: ["AM4"] };
const AIR_COOLER = (title: string) => !/liquid|\baio\b|water|\blc\b|radiator/i.test(title);

// cooler <-> CPU, for every CPU cooler chosen: the sockets its description lists, else those in its title,
// else just the maker it names
export const coolerSocket: Rule = ({ cpu, coolers }) => {
  if (!cpu) return [];
  const notes: Note[] = [];
  const seen = new Set<string>();
  const slots: Note["slots"] = ["cooler", "cpu"];
  for (const cooler of coolers) {
    const listed = cooler.specs?.sockets?.length ? listedMounts(cooler.specs.sockets) : undefined;
    const mounts = listed?.size ? listed : coolerMounts(cooler.title);
    let note: Note | undefined;
    if (mounts.size && cpu.socket) {
      const vars = { socket: cpu.socket };
      // some descriptions carry an outdated list (no LGA1700 or AM5 on coolers that take them): a list with
      // other sockets of the same maker is a heads-up, only one without any of them is a warning
      const outdated = !!listed?.size && MAINSTREAM[cpu.maker].some((m) => listed.has(m));
      note = mounts.has(mountOf(cpu.socket))
        ? { level: "ok", code: "cooler-socket-ok", vars, slots }
        : outdated
          ? { level: "info", code: "cooler-socket-unlisted", vars, slots }
          : { level: "warn", code: "cooler-socket-mismatch", vars, slots };
    } else if (!mounts.size) {
      const maker = vendor(cooler.title);
      if (maker && maker !== cpu.maker) note = { level: "warn", code: "cooler-brand-mismatch", vars: { maker, cpuMaker: cpu.maker }, slots };
    }
    // two coolers with the same verdict give one note
    const key = note && note.code + JSON.stringify(note.vars);
    if (note && key && !seen.has(key)) {
      notes.push(note);
      seen.add(key);
    }
  }
  return notes;
};

// air cooler height <-> case: the description's dimensions don't say which side is the height (usually the last),
// so a cooler over the case's limit is only ever a heads-up
export const coolerHeight: Rule = ({ build, coolers }) => {
  const max = build.case?.specs?.coolerClearance;
  const height = Math.max(0, ...coolers.filter((c) => AIR_COOLER(c.title)).map((c) => c.specs?.height ?? 0));
  return max && height > max ? [{ level: "info", code: "cooler-too-tall", vars: { height, max }, slots: ["cooler", "case"] }] : [];
};

// Ported from the PC builder this library was extracted from. Titles and description snippets are real product listings.
import { test } from "vitest";
import assert from "node:assert/strict";
import { checkBuild, en, formatNote, parseDescription, parseTitle, partFit as fit, powerEstimate, powerReport, sortNotes, descriptionLines } from "../src";

const upsInfo = parseTitle.ups;
const partSpecs = parseDescription;
const checkCompatibility = (build, selection) => checkBuild(build, { selection });
const partFit = (build, slot, part, selection) => fit(build, slot, part, { selection });

const part = (title, quantity) => ({ title, ...(quantity ? { quantity } : {}) });
const make = (parts) => Object.fromEntries(Object.entries(parts).map(([slot, v]) => [slot, Array.isArray(v) ? part(v[0], v[1]) : part(v)]));
const fill = (note) => formatNote(note, en);
const notes = (parts) => checkCompatibility(make(parts)).map((n) => `${n.level}: ${fill(n)}`);
const has = (parts, level, fragment) => notes(parts).some((n) => n.startsWith(`${level}:`) && n.includes(fragment));
const levels = (parts) => checkCompatibility(make(parts)).map((n) => n.level);

// ---- real product titles
const CPU = {
  am4: "AMD Ryzen 7 5700x & MB MSI PRO B550M-B Bundle",
  lga1700: "Intel® Core™ i5-14400F Desktop Processor  - Tray",
  am5: "AMD Ryzen™ 5 7600 Desktop Processor - Tray",
  lga1851: "Intel® Core™ Ultra 7 265K Processor - Tray",
  lga1200: "Intel® Core™ i5-10600KF Processor BOX",
};
const BOARD = {
  am4: "ASUS PRIME B550M-K",
  lga1700: "MSI PRO B760M-P DDR4, Motherboard",
  am5: "ASUS PRIME B650M-K, Motherboard",
  lga1851: "Gigabyte Z890 UD, Motherboard",
  lga1200: "ASUS ROG STRIX Z490-G GAMING Motherboard",
};

test("CPU and board sockets: every pairing of the sample parts", () => {
  for (const [cs, cpu] of Object.entries(CPU)) {
    for (const [bs, board] of Object.entries(BOARD)) {
      const first = checkCompatibility(make({ cpu, motherboard: board })).find((n) => n.code.startsWith("socket-"));
      assert.equal(first.level, cs === bs ? "ok" : "warn", `${cpu} + ${board}`);
    }
  }
});

test("CPU titles in every shape shops and manufacturers use", () => {
  const sockets = {
    "Intel Core i5 12400F": "LGA1700", // no hyphen
    "Intel® Core™ i9-14900KS": "LGA1700",
    "Intel Core i3-10100": "LGA1200",
    "Intel Core i9-11900K": "LGA1200",
    "Intel Core i5-9400F": "LGA1151",
    "Intel Core i3-8100": "LGA1151",
    "Intel Core i7-4790K": "LGA1150",
    "Intel Core i5-2500K": "LGA1155",
    "Intel Core 5 120F": "LGA1700",
    "Intel® Core™ Ultra 7 Processor 270K Plus": "LGA1851",
    "Intel Pentium Gold G7400": "LGA1700",
    "Intel Celeron G5905": "LGA1200",
    "AMD Ryzen 5 PRO 5650G": "AM4",
    "AMD Ryzen 5 2600": "AM4",
    "AMD Ryzen 3 4100": "AM4",
    "AMD Ryzen™ 9 9950X3D": "AM5",
    "AMD Ryzen 5 8600G": "AM5",
    "AMD Athlon 3000G": "AM4",
  };
  for (const [title, socket] of Object.entries(sockets)) {
    const wrong = socket === "AM5" ? BOARD.lga1700 : BOARD.am5;
    assert.ok(has({ cpu: title, motherboard: wrong }, "warn", `uses ${socket}`), title);
  }
});

test("laptop chips and unknown CPUs stay silent", () => {
  for (const title of ["Intel Core i7-12700H", "Intel Core Ultra 5 125H", "AMD Ryzen 7 7840HS", "AMD Ryzen 5 7520U", "Intel Xeon E-2288G", "Some Unknown CPU 3000"]) {
    assert.deepEqual(levels({ cpu: title, motherboard: BOARD.am5 }).filter((l) => l !== "info"), [], title);
  }
});

test("board titles: chipset in brackets, written-out socket, unknown chipsets", () => {
  assert.ok(has({ cpu: CPU.am5, motherboard: "ASUS Prime (B760M-A)" }, "warn", "LGA1700"));
  assert.ok(has({ cpu: CPU.lga1700, motherboard: "Unbranded board LGA1700 DDR5" }, "ok", "LGA1700"));
  assert.ok(has({ cpu: CPU.lga1700, motherboard: "GIGABYTE B650 EAGLE AX Motherboard – AM5, DDR5" }, "warn", "AM5"));
  // workstation boards are recognised, so a mainstream CPU never looks like it fits them
  assert.ok(has({ cpu: CPU.am5, motherboard: "ASRock TRX40 Taichi Motherboard" }, "warn", "uses AM5 but the motherboard is sTRX4"));
  assert.ok(has({ cpu: CPU.lga1700, motherboard: "ASRock TRX40 Taichi Motherboard" }, "warn", "uses LGA1700"));
  assert.ok(has({ cpu: "Intel Core i9-14900K", motherboard: "ASUS X299 Prime" }, "warn", "the motherboard is LGA2066"));
  // unknown chipsets give no verdict rather than a wrong one
  assert.deepEqual(levels({ cpu: CPU.am5, motherboard: "Server board C621" }).filter((l) => l !== "info"), []);
});

test("LGA1151 generations share a socket but not chipsets", () => {
  assert.ok(has({ cpu: "Intel Core i3-8100", motherboard: "ASUS H110M-K" }, "warn", "generation"));
  assert.ok(has({ cpu: "Intel Core i7-7700", motherboard: "ASUS PRIME B360M-A" }, "warn", "generation"));
  assert.ok(has({ cpu: "Intel Core i7-7700", motherboard: "ASUS PRIME B250M-K" }, "ok", "LGA1151"));
  assert.ok(has({ cpu: "Intel Core i3-8100", motherboard: "ASUS PRIME B360M-A" }, "ok", "LGA1151"));
});

test("BIOS-update hints appear only where an older board may not know the chip", () => {
  const bios = (cpu, motherboard) => has({ cpu, motherboard }, "info", "BIOS update");
  assert.ok(bios("Intel Core i7-14700", "MSI PRO B660M-A DDR4"));
  assert.ok(bios("Intel Core i5-11400", "ASUS PRIME B460M-A"));
  assert.ok(bios("Intel Core i9-9900K", "ASUS PRIME B360M-A"));
  assert.ok(bios("AMD Ryzen 7 5700X", "MSI B450M PRO-VDH"));
  assert.ok(bios("AMD Ryzen 5 3600", "ASUS PRIME A320M-K"));
  assert.ok(!bios("Intel Core i7-14700", BOARD.lga1700 + " B760"));
  assert.ok(!bios("Intel Core i5-12400F", "MSI PRO B660M-A DDR4"));
  assert.ok(!bios("AMD Ryzen 7 5700X", "ASUS PRIME B550M-K"));
  assert.ok(!bios("AMD Ryzen 5 3600", "ASUS PRIME B450M-A"));
  assert.ok(!bios(CPU.am5, BOARD.am5));
});

test("integrated graphics: F / non-G chips need a card, others do not", () => {
  const needsCard = (cpu, extra = {}) => has({ cpu, ...extra }, "info", "no integrated graphics");
  for (const t of ["Intel® Core™ i5-14400F Desktop Processor", "Intel Core i7-14700KF", "Intel® Core™ Ultra 5 225F", "AMD Ryzen 5 5600X", "AMD Ryzen 5 3600", "AMD Ryzen™ 7 8700F", "AMD Ryzen 5 4500"]) {
    assert.ok(needsCard(t), t);
    assert.ok(!needsCard(t, { gpu: "ASUS Dual GeForce RTX™ 5060 8GB GDDR7 OC Edition" }), t + " + gpu");
  }
  for (const t of ["Intel Core i5-14400", "Intel® Core™ i9-14900K", "AMD Ryzen 5 5600G", "AMD Ryzen 5 5600GT", "AMD Ryzen™ 7 7800X3D", "AMD Ryzen 9 9950X", "Intel® Core™ Ultra 7 265K"]) {
    assert.ok(!needsCard(t), t);
  }
  // it is a hint about the build, not about a part: the picker must not show it on every F-series CPU
  assert.equal(partFit({}, "cpu", "Intel Core i5-14400F"), undefined);
});

test("memory type: DDR3/4/5 against the board", () => {
  const ram = (title, motherboard) => notes({ ram: title, motherboard });
  assert.ok(has({ ram: "CORSAIR VENGEANCE RGB DDR5 32GB (2x16GB) 6000MT/s", motherboard: "MSI PRO B760M-E D5, Motherboard" }, "ok", "DDR5"));
  assert.ok(has({ ram: "CORSAIR VENGEANCE LPX 8GB DDR4 3200MHz CL16", motherboard: "MSI PRO B760M-E D5, Motherboard" }, "warn", "DDR4 but the motherboard takes DDR5"));
  assert.ok(has({ ram: "CORSAIR VENGEANCE LPX 8GB DDR4 3200MHz CL16", motherboard: "MSI PRO H610M-G D4 Motherboard" }, "ok", "DDR4"));
  assert.ok(has({ ram: "CORSAIR VENGEANCE LPX 8GB DDR4 3200MHz CL16", motherboard: "Gigabyte H610M K DDR5 , Motherboard" }, "warn", "DDR5"));
  assert.ok(has({ ram: "Kingston 8GB DDR3 1600MHz", motherboard: BOARD.lga1700 }, "warn", "DDR3"));
  // platform decides when the title doesn't say: AM5 / LGA1851 are DDR5-only, AM4 / LGA1200 DDR4-only
  assert.ok(has({ ram: "CORSAIR VENGEANCE RGB DDR5 32GB (2x16GB)", motherboard: BOARD.am4 }, "warn", "takes DDR4"));
  assert.ok(has({ ram: "CORSAIR RAM DDR4 VENGEANCE LPX 16GB", motherboard: BOARD.lga1851 }, "warn", "takes DDR5"));
  assert.ok(has({ ram: "CORSAIR RAM DDR4 VENGEANCE LPX 16GB", motherboard: BOARD.lga1200 }, "ok", "DDR4"));
  // LGA1700 boards come in both flavours: unmarked ones give no verdict
  assert.deepEqual(ram("CORSAIR VENGEANCE RGB DDR5 32GB (2x16GB)", "ASUS PRIME Z790-P WIFI, Motherboard"), []);
  assert.deepEqual(ram("Generic 16GB RAM", BOARD.am5), []);
});

test("laptop (SO-DIMM) memory does not fit a desktop board", () => {
  const laptop = [
    "ADATA Premier DDR4 3200 - 16GB - 260-pin SO-DIMM Laptop RAM",
    "ADATA 32GB DDR5-6400 SO-DIMM Memory Module - Single Tray, AD5CS640032G-S Laptop RAM",
    "ADATA DDR5 5600MHz - 16GB (1x 16GB) - SO-DIMM Laptop RAM",
    "Crucial 16GB DDR4 SODIMM 3200",
  ];
  for (const title of laptop) {
    assert.ok(has({ ram: title, motherboard: "MSI PRO B760M-E D5, Motherboard" }, "warn", "SO-DIMM"), title);
    assert.ok(has({ ram: title, motherboard: "ASUS PRIME B650M-K" }, "warn", "SO-DIMM"), title);
    assert.ok(has({ ram: title }, "warn", "SO-DIMM"), title + " with no board");
    assert.ok(!notes({ ram: title, motherboard: "GIGABYTE B650I AORUS ULTRA" }).some((n) => n.includes("SO-DIMM")), title + " on ITX");
    assert.ok(!notes({ ram: title, motherboard: "MSI PRO B760M-E D5, Motherboard" }).some((n) => n.startsWith("ok")), "never confirmed as matching");
  }
});

test("number of sticks against the board's slots", () => {
  const kit = "CORSAIR VENGEANCE RGB DDR5 32GB (2x16GB) 6000MT/s CL36 Black";
  assert.ok(!has({ ram: [kit, 2], motherboard: "MSI PRO B760M-E D5, Motherboard" }, "warn", "memory sticks"));
  assert.ok(has({ ram: [kit, 3], motherboard: "MSI PRO B760M-E D5, Motherboard" }, "warn", "6 memory sticks"));
  assert.ok(!has({ ram: [kit, 1], motherboard: "GIGABYTE B650I AORUS ULTRA" }, "warn", "memory sticks"));
  assert.ok(has({ ram: [kit, 2], motherboard: "GIGABYTE B650I AORUS ULTRA" }, "warn", "only has 2"));
  assert.ok(!has({ ram: ["Corsair LPX 16GB DDR4 3200", 2], motherboard: "GIGABYTE B550I AORUS PRO AX" }, "warn", "memory sticks"));
  assert.ok(has({ ram: ["Corsair LPX 16GB DDR4 3200", 3], motherboard: "GIGABYTE B550I AORUS PRO AX" }, "warn", "only has 2"));
  // single-stick kits written as 1x
  assert.ok(!has({ ram: ["ADATA DDR5 5600 (1×32 GB) CL46", 4], motherboard: "MSI PRO B760M-E D5, Motherboard" }, "warn", "memory sticks"));
});

test("boards that can't overclock memory run fast kits slower", () => {
  const h610 = "MSI PRO H610M-G WIFI D5  Motherboard";
  assert.ok(has({ ram: "CORSAIR VENGEANCE RGB DDR5 32GB (2x16GB) 6000MT/s CL36", motherboard: h610 }, "info", "run at about 4800MT/s"));
  assert.ok(!notes({ ram: "Generic DDR5 4800MHz 16GB", motherboard: h610 }).some((n) => n.startsWith("info")));
  assert.ok(has({ ram: "CORSAIR RAM DDR4 VENGEANCE RGB RS 3600MHz CL18", motherboard: "MSI PRO H610M-S D4, Motherboard" }, "info", "3200MT/s"));
  assert.ok(!notes({ ram: "CORSAIR LPX DDR4 3200MHz CL16", motherboard: "MSI PRO H610M-S D4, Motherboard" }).some((n) => n.startsWith("info")));
  assert.ok(!notes({ ram: "CORSAIR VENGEANCE RGB DDR5 32GB (2x16GB) 6000MT/s", motherboard: "MSI PRO B760M-E D5, Motherboard" }).some((n) => n.startsWith("info")));
  // a mismatched kit gets the mismatch, not a speed note
  assert.ok(!notes({ ram: "CORSAIR RAM DDR4 VENGEANCE RGB RS 3600MHz", motherboard: h610 }).some((n) => n.startsWith("info")));
});

test("board against case size", () => {
  const ATX = "ASUS PRIME Z790-P WIFI, Motherboard";
  const MATX = "MSI PRO B760M-E D5, Motherboard";
  const ITX = "GIGABYTE B650I AORUS ULTRA";
  const EATX = "ASUS ROG MAXIMUS Z890 EXTREME , Motherboard";
  const cases = [
    ["NZXT H5 FLOW RGB (2023) ATX Mid-Tower Case – Black", 2],
    ["CORSAIR 5000D AIRFLOW  MT TEMP GLASS CASE WHITE", 2],
    ["Cooler Master Mid-Tower Cooler Master Elite 502- white", 2],
    ["HYTE Y70 ATX MID TOWER CASE – SNOW WHITE", 2],
    ["ASUS A23 PLUS ARGB Micro-ATX Gaming Case – Tempered Glass Black", 1],
    ["Thermalright M-ATX TL-M10 VISION - Black", 1],
    ["FSP CST130 Basic Micro-ATX PC Case – White – 3×120mm Fans", 1],
    ["Generic Micro-ATX Mid Tower Case", 1], // "mid tower" must not outrank "micro"
    ["Mini Case Micro ATX with 450W ATX PSU", 1], // "ATX PSU" says nothing about the board
    ["Antec NX292 µATX", 1],
    ["Cube Case Mini-ITX", 0],
    ["XIGMATEK VISION – E-ATX Mid-Tower PC Case – White", 3],
    ["MSI MPG SEKIRA 500X Full-Tower Case", 3],
    ["Cougar BLAZER Full Tower Case", 3],
  ];
  const verdict = (board, c) => levels({ motherboard: board, case: c })[0];
  for (const [title, size] of cases) {
    assert.equal(verdict(ATX, title), size >= 2 ? "ok" : "warn", `ATX in ${title}`);
    assert.equal(verdict(MATX, title), size >= 1 ? "ok" : "warn", `mATX in ${title}`);
    assert.equal(verdict(ITX, title), "ok", `ITX in ${title}`);
    assert.equal(verdict(EATX, title), size >= 3 ? "ok" : "warn", `E-ATX in ${title}`);
  }
  // unknown size: say so for boards that could be too big, stay quiet for small ones
  for (const unknown of ["MONTECH KING 95 PRO RED CASE", "CASE GIGABYTE C102G GLASS", "Raptor Pro Z6 - Computer Case, Black", "Some Mini Tower"]) {
    assert.ok(has({ motherboard: ATX, case: unknown }, "info", "couldn't read this case's size"), unknown);
    assert.deepEqual(levels({ motherboard: MATX, case: unknown }), [], unknown);
  }
});

test("board size from the title", () => {
  const size = (title) => notes({ motherboard: title, case: "Generic Micro-ATX Case" })[0];
  const fits = (title) => size(title).startsWith("ok");
  for (const t of ["MSI PRO B760M-P DDR4", "Gigabyte H610M K DDR5", "ASUS ROG STRIX Z490-G GAMING Motherboard", "ASRock A520M-HVS", "Biostar A520MH", "Board mATX B650", "GIGABYTE B650I AORUS ULTRA", "ASUS ROG STRIX B760-I GAMING WIFI", "ASRock B650E PG-ITX/TB4"]) {
    assert.ok(fits(t), t);
  }
  for (const t of ["ASUS PRIME Z790-P WIFI", "ASUS ROG STRIX B760-F GAMING WIFI", "MSI MAG Z890 TOMAHAWK WIFI", "ASUS ProArt B650 Creator", "ASUS ROG MAXIMUS Z890 APEX", "MSI MEG X870E GODLIKE", "MSI MEG Z490 ACE (WI-FI)", "ASUS ROG MAXIMUS Z890 EXTREME"]) {
    assert.ok(!fits(t), t);
  }
});

test("coolers: listed sockets, mounting families, vendor", () => {
  const aa13 = "MSI MAG COREFROZR AA13 Air CPU Cooler — 120mm ARGB Fan, Supports Intel LGA1700/1851 & AMD AM5/AM4";
  assert.ok(has({ cpu: CPU.am5, cooler: aa13 }, "ok", "AM5"));
  assert.ok(has({ cpu: CPU.am4, cooler: aa13 }, "ok", "AM4"));
  assert.ok(has({ cpu: CPU.lga1700, cooler: aa13 }, "ok", "LGA1700"));
  assert.ok(has({ cpu: CPU.lga1851, cooler: aa13 }, "ok", "LGA1851")); // 1851 reuses the 1700 mount
  assert.ok(has({ cpu: CPU.lga1200, cooler: aa13 }, "warn", "doesn't list the LGA1200"));
  assert.ok(has({ cpu: CPU.am5, cooler: "Cooler for Intel LGA 1700 only" }, "warn", "AM5"));
  assert.ok(has({ cpu: CPU.lga1200, cooler: "Old cooler LGA1200/1151/1150/1155" }, "ok", "LGA1200"));
  assert.ok(has({ cpu: CPU.lga1700, cooler: "Old cooler LGA115x/1200" }, "warn", "LGA1700"));
  assert.ok(has({ cpu: CPU.am5, cooler: "Arctic Freezer 50 TR mit A-RGB Controller For Threadripper" }, "warn", "AM5"));
  // no sockets listed: only the maker can be checked
  assert.ok(has({ cpu: CPU.am5, cooler: "Deepcool Alta 9 Intel CPU Cooler" }, "warn", "for Intel but the CPU is AMD"));
  // universal AIOs, fans, paste, pads, hubs and mounting kits give no verdict
  for (const c of ["Thermalright AMD Mounting Kit Bulk Square", "Arctic Case Fan Hub 10 Port", "Cooler Master SickleFlow Edge 120 ARGB 3-Pack Fan Kit", "Arctic Liquid Freezer III 420 A-RGB - Black", "Thermalright TF9 (2.9g) Thermal Paste", "Thermalright TL-M12Q X3 Fan Kit 120mm 3 Fan ARGB - White", "ASUS ROG Strix LC III 360 ARGB White, LCD", "Cooler for Intel and AMD"]) {
    assert.deepEqual(notes({ cpu: "AMD Ryzen 5 7600 BOX", cooler: c }).filter((n) => n.includes("cooler")), [], c);
  }
  assert.deepEqual(notes({ cooler: aa13 }), []);
});

test("power supply rating is read from the title", () => {
  const capacity = (title) => powerEstimate(make({ psu: title })).capacity;
  const table = {
    "NZXT C850W 80+PLUS Gold ATX 3.1 BLACK Power Supply": 850,
    "Huntkey MVP K750 750 W 80+ Gold Fully-Modular Power Supply": 750,
    "ASUS TUF Gaming 1200G EVO 1000W - 80 Plus Gold Power Supply": 1000, // 1200G is the model, 1000W the rating
    "GIGABYTE UD1300M 80+PLUS GOLD BLACK Power Supply": 1300,
    "CORSAIR HX1200i Fully Modular Ultra-Low Noise ATX Power Supply": 1200,
    "MSI MAG A650GL 80+ PLUS GOLD Power Supply": 650,
    "GIGABYTE P550SS 80 +PLUS SILVER BLACK Power Supply": 550,
    "XIGMATEK THOR T750M V3 80PLUS BRONZE BLACK Power Supply": 750,
    "Seasonic 450 Watt Power Supply": 450,
    "Seasonic FOCUS GX-750 80+ Gold": 750,
    "Segotep GM1000W 1000W Gold 80+ Full Modular": 1000,
  };
  for (const [title, watts] of Object.entries(table)) assert.equal(capacity(title), watts, title);
  assert.equal(capacity("Power Supply 80 Plus Gold"), undefined);
  assert.equal(capacity("Cable extension 135mm"), undefined);
});

test("power supply verdicts for real builds", () => {
  const gpu = {
    rtx5090: "ASUS ROG Astral GeForce RTX 5090 32GB",
    rtx5060ti: "MSI GeForce RTX 5060 Ti 16 GB VENTUS 2X OC PLUS",
    rtx5060: "ASUS Dual GeForce RTX™ 5060 8GB GDDR7 OC Edition",
    rtx4060: "Gigabyte GeForce RTX 4060 Gaming OC 8G",
    rtx4090: "MSI GeForce RTX 4090 Gaming X Trio",
    rx7600xt: "Sapphire Pulse Radeon RX 7600 XT 16GB",
    ws4000: "PNY NVIDIA RTX 4000 Ada 20GB Generation Single-Slot Graphics Card",
  };
  const psu = (w) => `Power Supply ${w}W 80+ Gold`;
  const build = (c, g, w) => levels({ cpu: c, gpu: g, psu: psu(w) }).filter((l) => l !== "info");
  assert.deepEqual(build(CPU.lga1700, gpu.rtx4060, 550), ["ok"]);
  assert.deepEqual(build(CPU.lga1700, gpu.rtx4060, 450), ["warn"]); // under the maker's 550W
  assert.deepEqual(build(CPU.am5, gpu.rtx5060ti, 650), ["ok"]);
  assert.deepEqual(build(CPU.am5, gpu.rtx5060, 500), ["warn"]);
  assert.deepEqual(build("Intel® Core™ i9-14900K Processor", gpu.rtx4090, 850), ["warn"]);
  assert.deepEqual(build("Intel® Core™ i9-14900K Processor", gpu.rtx4090, 1000), ["ok"]);
  assert.deepEqual(build("AMD Ryzen 9 9950X3D Processor", gpu.rtx5090, 1000), ["ok"]);
  assert.deepEqual(build("AMD Ryzen 9 9950X3D Processor", gpu.rtx5090, 850), ["warn"]);
  assert.deepEqual(build(CPU.lga1700, gpu.rx7600xt, 300), ["warn"]);
  assert.deepEqual(build(CPU.lga1700, gpu.ws4000, 450), ["ok"]);
  assert.ok(has({ cpu: CPU.lga1700, gpu: gpu.rtx4060, psu: psu(450) }, "warn", "below the 550W"));
  assert.ok(has({ cpu: "Intel® Core™ i9-14900K Processor", gpu: gpu.rtx4090, psu: psu(850) }, "warn", "can draw about"));
  // no CPU yet: the card maker's figure still applies, but there's nothing to confirm
  assert.deepEqual(levels({ gpu: gpu.rtx4060, psu: psu(550) }), []);
  assert.deepEqual(levels({ gpu: gpu.rtx4060, psu: psu(450) }), ["warn"]);
  // an unrecognised card, or a PSU with no readable rating, gives no verdict
  assert.deepEqual(levels({ cpu: CPU.lga1700, gpu: "Mystery GPU 9000", psu: psu(300) }).filter((l) => l !== "info"), []);
  assert.deepEqual(levels({ cpu: CPU.lga1700, gpu: gpu.rtx4090, psu: "Power Supply Gold" }).filter((l) => l !== "info"), []);
});

test("GPU names: the specific model wins over the family", () => {
  const draw = (g) => powerEstimate(make({ cpu: "Intel Core i3-12100", gpu: g })).draw - 190; // i3 = 90W + 100W base
  const expected = {
    "RTX 3060 Ti": 200, "RTX 3060 12GB": 170, "RTX 3070 Ti": 290, "RTX 3070": 220, "RTX 3080 Ti": 350, "RTX 3090 Ti": 450,
    "RTX 4060 Ti 16GB": 160, "RTX 4060": 115, "RTX 4070 Ti SUPER": 285, "RTX 4070 SUPER": 220, "RTX 4070": 200, "RTX 4080 SUPER": 320,
    "RTX 5070 Ti": 300, "RTX 5070 White 3X - 12GB": 250, "RTX 5080": 360, "Radeon RX 580 8GB": 185, "ZOTAC GeForce GT 1030 2GB": 30,
    "Radeon RX 7600 XT": 190, "Radeon RX 7600": 165, "Radeon RX 7900 XTX": 355, "Radeon RX 7900 XT": 315, "Radeon RX 9070 XT": 304, "Radeon RX 9070": 220,
    "GTX 1650": 75, "GTX 1660 Super": 125, "Arc B580": 190,
    "PNY Quadro RTX PRO2000 16GB": 70, "PNY Quadro RTX A1000 8GB": 50, "PNY NVIDIA RTX 5000 Ada Generation": 250, "PNY NVIDIA RTX 4500 Ada Generation": 210,
  };
  for (const [title, watts] of Object.entries(expected)) assert.equal(draw(title), watts, title);
});

test("power estimate figures", () => {
  assert.deepEqual(powerEstimate({}), { capacity: undefined });
  assert.equal(powerEstimate(make({ cpu: "Intel Core i5-14400F" })).draw, 250);
  assert.equal(powerEstimate(make({ gpu: "RTX 4060" })).draw, 215);
  // unknown card: no made-up number, but the PSU rating still shows
  assert.deepEqual(powerEstimate(make({ cpu: "Intel Core i5-14400F", gpu: "Mystery GPU", psu: "PSU 750W" })), { capacity: 750 });
  // CPU tiers: K chips pull more than non-K, X3D / X more than plain Ryzen
  const cpuDraw = (t) => powerEstimate(make({ cpu: t })).draw;
  assert.ok(cpuDraw("Intel Core i9-14900K") > cpuDraw("Intel Core i9-14900"));
  assert.ok(cpuDraw("Intel Core i9-14900") > cpuDraw("Intel Core i7-14700"));
  assert.ok(cpuDraw("Intel Core i7-14700") > cpuDraw("Intel Core i5-14400"));
  assert.ok(cpuDraw("Intel Core i5-14400") > cpuDraw("Intel Core i3-14100"));
  assert.ok(cpuDraw("AMD Ryzen 9 9950X") > cpuDraw("AMD Ryzen 7 9800X3D"));
  assert.ok(cpuDraw("AMD Ryzen 7 7700X") > cpuDraw("AMD Ryzen 7 7700"));
  const { needed } = powerEstimate(make({ cpu: "Intel Core i5-14400F", gpu: "RTX 4060" }));
  assert.equal(needed, 550); // 365W x 1.1 rounds to 450W, but the maker recommends 550W
});

test("bundles", () => {
  assert.ok(has({ cpu: CPU.am4, motherboard: BOARD.am4 }, "info", "CPU bundle already includes a motherboard"));
  assert.ok(has({ cpu: "AMD Ryzen 5 5600", motherboard: "AMD Ryzen 5 5500 & ASUS PRIME B450M-A II Bundle" }, "info", "motherboard bundle already includes a CPU"));
  assert.ok(!notes({ cpu: "AMD Ryzen 5 5600", motherboard: BOARD.am4 }).some((n) => n.includes("bundle")));
});

test("partFit: the picker's per-row verdict", () => {
  const build = make({ motherboard: "MSI PRO B760M-E D5, Motherboard", cpu: CPU.lga1700 });
  assert.equal(partFit(build, "ram", "CORSAIR LPX DDR4 3200MHz")?.level, "warn");
  assert.equal(partFit(build, "ram", "CORSAIR VENGEANCE DDR5 32GB (2x16GB) 6000MT/s")?.level, "ok");
  assert.equal(partFit(build, "ram", "Generic RAM 16GB"), undefined);
  assert.equal(partFit(build, "cpu", CPU.am5)?.level, "warn");
  assert.equal(partFit(build, "motherboard", BOARD.am5)?.level, "warn");
  // nothing else picked yet: nothing to compare against
  assert.equal(partFit({}, "ram", "CORSAIR LPX DDR4 3200MHz"), undefined);
  // laptop RAM is flagged even before a board is chosen
  assert.equal(partFit({}, "ram", "ADATA DDR5 SO-DIMM Laptop RAM")?.level, "warn");
  // a heads-up outranks a plain confirmation, a warning outranks both
  const old = make({ motherboard: "MSI PRO B660M-A DDR4" });
  assert.equal(partFit(old, "cpu", "Intel Core i7-14700")?.level, "info");
  assert.equal(partFit(old, "cpu", "Intel Core i7-12700")?.level, "ok");
  // the candidate replaces what is already in the slot, it isn't added to it
  const full = make({ cpu: CPU.am5, motherboard: BOARD.am5 });
  assert.equal(partFit(full, "cpu", CPU.lga1700)?.level, "warn");
  assert.equal(partFit(full, "cpu", "AMD Ryzen 9 9950X")?.level, "ok");
});

test("sortNotes puts warnings first without losing any", () => {
  const all = checkCompatibility(make({ cpu: CPU.am4, motherboard: BOARD.am4, ram: "Kingston 8GB DDR5", case: "XIGMATEK AQUA 7 BLACK" }));
  const sorted = sortNotes(all);
  assert.equal(sorted.length, all.length);
  const rank = { warn: 0, info: 1, ok: 2 };
  for (let i = 1; i < sorted.length; i++) assert.ok(rank[sorted[i - 1].level] <= rank[sorted[i].level]);
});

test("garbage in never throws and never hangs", () => {
  const junk = ["", " ", "---", "💥🔥", "x".repeat(50000), "LGA ".repeat(5000), "ryzen ".repeat(5000) + "9", "i5-".repeat(5000), "DDR5 ".repeat(5000), "1x".repeat(20000), "\u0000\n\t"];
  const started = Date.now();
  for (const title of junk) {
    for (const slot of ["cpu", "motherboard", "ram", "gpu", "psu", "case", "cooler"]) {
      checkCompatibility(make({ [slot]: title, cpu: "Intel Core i5-14400F", motherboard: "MSI PRO B760M-E D5", ram: "DDR5 16GB", gpu: "RTX 4060", psu: "550W", case: "ATX Mid Tower", cooler: "LGA1700" }));
      partFit(make({ cpu: CPU.lga1700, motherboard: BOARD.lga1700 }), slot, title);
    }
  }
  assert.ok(Date.now() - started < 3000, `took ${Date.now() - started}ms`);
});

test("empty and partial builds are silent", () => {
  assert.deepEqual(checkCompatibility({}), []);
  for (const slot of ["cpu", "motherboard", "gpu", "psu", "case", "cooler", "storage", "monitor"]) {
    assert.deepEqual(notes({ [slot]: "Some Part 750W" }).filter((n) => !n.startsWith("info")), [], slot);
  }
});

test("power report: breakdown, load, wall draw and UPS size", () => {
  assert.equal(powerReport({}), undefined);
  const r = powerReport(make({ cpu: "Intel Core i5-14400F", gpu: "RTX 4060", psu: "Power Supply 650W 80+ Gold" }));
  assert.deepEqual(r.rows.map((row) => row.watts), [150, 115, 100]);
  assert.equal(r.draw, 365);
  assert.equal(r.needed, 550);
  assert.equal(r.tier, "80 PLUS Bronze");
  assert.equal(r.load, 56);
  assert.equal(r.loadLevel, "safe");
  assert.equal(r.wall, Math.round(365 / 0.87) + 35);
  assert.equal(r.upsVa, 850); // 455W / 0.6 = 758VA -> next common size
  assert.equal(powerReport(make({ cpu: "Intel Core i9-14900K", gpu: "RTX 4090", psu: "PSU 850W" })).loadLevel, "high");
  // monitors add to the wall load, not to the PSU
  const sel = { cpu: [part("Intel Core i5-14400F")], monitor: [part("Monitor 27", 2)] };
  const withScreens = powerReport(make({ cpu: "Intel Core i5-14400F" }), sel);
  assert.equal(withScreens.draw, 250);
  assert.equal(withScreens.wall, Math.round(250 / 0.87) + 35 + 60);
  // lots of drives and fans raise the base past the usual 100W
  const busy = { storage: [part("Seagate 4TB HDD 7200RPM", 4), part("Samsung 990 PRO NVMe M.2", 2)], cooler: [part("Arctic Liquid Freezer III 360 AIO"), part("Case fan 120mm", 4)], ram: [part("DDR5 64GB (2x32GB)", 2)] };
  assert.equal(powerEstimate(make({ cpu: "Intel Core i5-14400F" }), busy).draw, 150 + 50 + 20 + 50 + 12 + 16);
});

test("UPS titles and checks", () => {
  assert.deepEqual([upsInfo("APC Back-UPS 650VA 230V").va, upsInfo("UPS 1KVA Line Interactive").va, upsInfo("Online UPS 2 KVA").va, upsInfo("UPS 1500VA/900W").watts], [650, 1000, 2000, 900]);
  assert.equal(upsInfo("Power Strip 6 Outlets Surge Protector").kind, "strip");
  assert.equal(upsInfo("Mini UPS for Router 12V").kind, "mini");
  // real product titles
  assert.equal(upsInfo("UPS GETX 1800ah DC 12v 15v camera gsca1").kind, "mini");
  assert.equal(upsInfo("Mini UPS GeTX GSP2 (Nano DC UPS) 36W").kind, "mini");
  assert.equal(upsInfo("UPS GeTX GXK-1000-C (1000VA, 1KV), Line interactive, LCD Battery 12v-7a *2").kind, "ups");
  assert.equal(upsInfo("UPS Getx 1000va, 1KV Online - GXK-1-1-1-CO (LCD, Battery 12V-9A *2)").online, true);
  assert.equal(upsInfo("Replacement Battery 12V 9Ah").kind, "battery");
  assert.equal(upsInfo("APC Back-UPS 650VA").kind, "ups");
  const base = { cpu: "Intel Core i5-14400F", gpu: "RTX 4060" };
  assert.ok(has({ ...base, ups: "APC Back-UPS 650VA 230V" }, "warn", "less than the build's"));
  assert.ok(has({ ...base, ups: "UPS 1KVA" }, "ok", "covers the build's"));
  assert.ok(has({ ...base, ups: "UPS 1000VA/500W" }, "info", "only just carries"));
  assert.ok(has({ ...base, ups: "UPS 850VA Line interactive" }, "info", "1000VA gives longer runtime")); // never the size already chosen
  assert.ok(has({ ...base, ups: "UPS 2000VA Line-Interactive" }, "info", "pure sine wave"));
  assert.ok(has({ ...base, ups: "Generic UPS" }, "info", "at least 850VA"));
  assert.ok(has({ ups: "Power Strip 6 Outlets" }, "warn", "power strip"));
});

// ---- several parts per slot: `sel` maps a slot to a list of titles or [title, quantity] pairs
const select = (sel) => Object.fromEntries(Object.entries(sel).map(([slot, list]) => [slot, (Array.isArray(list) ? list : [list]).map((v) => (Array.isArray(v) ? part(v[0], v[1]) : part(v)))]));
const primary = (selection) => Object.fromEntries(Object.entries(selection).map(([slot, list]) => [slot, list[0]]));
const selNotes = (sel) => {
  const selection = select(sel);
  return checkCompatibility(primary(selection), selection).map((n) => `${n.level}: ${fill(n)}`);
};
const selHas = (sel, level, fragment) => selNotes(sel).some((n) => n.startsWith(`${level}:`) && n.includes(fragment));
const fitOf = (sel, slot, title) => {
  const selection = select(sel);
  return partFit(primary(selection), slot, title, selection);
};

const DRIVE = {
  m2: "WD BLACK SN7100 1TB , 7250MB/s M.2 NVME , PCIe 4.0",
  m2b: "Samsung 980 500GB NVMe SSD - M.2 2280 PCIe Gen 3",
  sata: "Seagate SkyHawk 3.5 Internal Storage HDD - 2TB",
  sas: "Dell HDD 8TB 7.2K SAS",
};
const EXTERNAL = [
  "WD 1TB My Passport External Hard Disk Drive",
  "WD My Book 18TB Desktop External Hard Drive",
  "Seagate Expansion 1TB External Hard Disk Drive",
  "Samsung T7 2TB Portable SSD - Titan Gray",
  "Samsung T7 Shield 2TB Portable External SSD - Beige",
  "Samsung T9 2TB Portable External SSD, Black",
  "Lexar SL300 2TB Portable External SSD",
  "SanDisk E30 Portable External SSD 1TB",
];

test("storage ports: estimates are heads-ups, never warnings", () => {
  const MATX = "MSI PRO B760M-E D5 , Motherboard"; // about 2 M.2 slots and 4 SATA ports
  const ITX = "GIGABYTE B650I AORUS ULTRA"; // about 1 M.2 slot and 2 SATA ports
  assert.ok(selHas({ motherboard: MATX, storage: [DRIVE.m2, DRIVE.m2b, "SIX 4TB PCIe 4.0 M.2 NVMe SSD, 7238MB/s"] }, "info", "3 M.2 drives selected, but a Micro-ATX motherboard usually has about 2"));
  assert.ok(selHas({ motherboard: ITX, storage: [[DRIVE.sata, 3]] }, "info", "3 SATA drives selected, but a Mini-ITX motherboard usually has about 2"));
  assert.ok(!selNotes({ motherboard: MATX, storage: [DRIVE.m2, DRIVE.m2b, [DRIVE.sata, 4]] }).some((n) => n.includes("drives selected")));
  assert.ok(!selNotes({ motherboard: ITX, storage: [[DRIVE.m2, 3]] }).some((n) => n.startsWith("warn")));
});

test("external drives use USB, not the board's ports", () => {
  const ITX = "GIGABYTE B650I AORUS ULTRA";
  for (const title of EXTERNAL) {
    assert.ok(!selNotes({ motherboard: ITX, storage: [[title, 4]] }).some((n) => n.includes("drives selected")), title);
    assert.ok(selHas({ motherboard: ITX, storage: [title] }, "info", "External drives connect by USB"), title);
  }
  // internal drives are never taken for external ones
  for (const title of [DRIVE.m2, DRIVE.sata, 'ADATA SU650 2.5" 3D NAND Internal SSD _ 512GB', "Pull Out 500GB M.2 NVMe PCIe 3.0 SSD, 3000MB/s", 'Seagate SkyHawk 3.5" Internal Surveillance HDD - 6TB']) {
    assert.ok(!selHas({ motherboard: ITX, storage: [title] }, "info", "External drives"), title);
  }
  // internal drives next to externals are still counted, and the USB note is said once
  const mixed = selNotes({ motherboard: ITX, storage: [EXTERNAL[0], EXTERNAL[3], [DRIVE.sata, 3]] });
  assert.ok(mixed.some((n) => n.includes("3 SATA drives")));
  assert.equal(mixed.filter((n) => n.includes("External drives")).length, 1);
  // the USB note is about the whole build, so the picker doesn't repeat it on every row
  assert.equal(fitOf({ motherboard: ITX, storage: [EXTERNAL[0]] }, "storage", DRIVE.m2), undefined);
});

test("SAS drives need a controller card", () => {
  assert.ok(selHas({ storage: [DRIVE.sas] }, "warn", "SAS controller card"));
  assert.ok(selHas({ motherboard: "MSI PRO B760M-E D5 , Motherboard", storage: [DRIVE.sas] }, "warn", "SAS controller card"));
  // SAS doesn't use a SATA port
  assert.ok(!selNotes({ motherboard: "GIGABYTE B650I AORUS ULTRA", storage: [[DRIVE.sas, 4]] }).some((n) => n.includes("SATA drives selected")));
  for (const title of [DRIVE.sata, 'Seagate 14TB Exos X18 7200 rpm SATA III 6 Gb/s 3.5" Internal HDD', "WD Ultrastar DC HC520 12TB Enterprise HDD, 3.5-Inch Internal Hard Drive, 7200RPM, SATA 6Gb/s, 256MB Cache"]) {
    assert.ok(!selHas({ storage: [title] }, "warn", "SAS"), title);
  }
  assert.equal(partFit({}, "storage", DRIVE.sas)?.level, "warn");
});

test("picker verdict for drives: the candidate counts once and only its own notes show", () => {
  const ITX = "GIGABYTE B650I AORUS ULTRA";
  // one M.2 slot: the drive already chosen fits, a second one doesn't
  assert.equal(fitOf({ motherboard: ITX, storage: [DRIVE.m2] }, "storage", DRIVE.m2), undefined);
  assert.equal(fitOf({ motherboard: ITX, storage: [DRIVE.m2] }, "storage", DRIVE.m2b)?.level, "info");
  // a selected row with its quantity keeps that quantity, it isn't added again
  assert.equal(fitOf({ motherboard: ITX, storage: [[DRIVE.sata, 2]] }, "storage", DRIVE.sata), undefined);
  assert.equal(fitOf({ motherboard: ITX, storage: [[DRIVE.sata, 3]] }, "storage", DRIVE.sata)?.vars.n, 3);
  // an external candidate adds nothing to the port count
  assert.equal(fitOf({ motherboard: ITX, storage: [DRIVE.m2] }, "storage", EXTERNAL[0]), undefined);
  // a SAS drive already in the build doesn't mark the other rows, but its own row keeps the warning
  assert.equal(fitOf({ storage: [DRIVE.sas] }, "storage", DRIVE.sata), undefined);
  assert.equal(fitOf({ storage: [DRIVE.sata, DRIVE.sas] }, "storage", DRIVE.sas)?.level, "warn");
});

test("every cooler is checked, accessories are neutral", () => {
  const amdOnly = "Thermalright AMD Mounting Kit Bulk Square";
  const intelAir = "Deepcool Alta 9 Intel CPU Cooler";
  const aa13 = "MSI MAG COREFROZR AA13 Air CPU Cooler — 120mm ARGB Fan, 4× 6mm Direct-Touch Heat Pipes, Rifle Bearing, Compact Tower, Supports Intel LGA1700/1851 & AMD AM5/AM4";
  // the wrong cooler is caught even when it isn't the first one
  assert.ok(selHas({ cpu: CPU.am5, cooler: ["Thermalright TF9 (2.9g) Thermal Paste", intelAir] }, "warn", "for Intel but the CPU is AMD"));
  assert.ok(selHas({ cpu: CPU.am5, cooler: [aa13, intelAir] }, "warn", "for Intel"));
  assert.ok(selHas({ cpu: CPU.am5, cooler: [aa13, intelAir] }, "ok", "supports the AM5"));
  // two of the same cooler give one note
  assert.equal(selNotes({ cpu: CPU.am5, cooler: [aa13, aa13] }).filter((n) => n.includes("supports the AM5")).length, 1);
  // accessories never warn, even when they name the other maker
  for (const accessory of [amdOnly, "Thermalright TL-FAN and ARGB HUB x8", "Thermalright TL-M12Q X3 Fan Kit 120mm 3 Fan ARGB - White", "ARCTIC TP-3 (100x100mm - 1.5mm) Thermal Pad ACTPD00054A", "Cooler Master CryoFuze 5 Thermal Paste", "Arctic RGB Controller RGB x 4", "ASUS TUF Gaming TR120 ARGB Fan – Triple Pack", "XIGMATEK INFINITY G20A 120mm Fan Case - Black"]) {
    assert.ok(!selNotes({ cpu: CPU.lga1700, cooler: [accessory] }).some((n) => n.startsWith("warn") || n.startsWith("ok")), accessory);
    assert.equal(fitOf({ cpu: CPU.lga1700, cooler: [aa13] }, "cooler", accessory), undefined, accessory);
  }
  // the picker judges the candidate itself, not the coolers already chosen
  assert.equal(fitOf({ cpu: CPU.am5, cooler: [intelAir] }, "cooler", aa13)?.level, "ok");
  assert.equal(fitOf({ cpu: CPU.am5, cooler: [aa13] }, "cooler", intelAir)?.level, "warn");
  // real coolers with no socket or maker in the title stay neutral
  assert.equal(fitOf({ cpu: CPU.am5 }, "cooler", "Arctic Liquid Freezer III 360 A-RGB - Black"), undefined);
});

test("CPUs sold without a cooler", () => {
  const bare = (sel) => selHas(sel, "info", "comes without a cooler");
  // tray chips (sold without a box), K / KF Intel, and Ryzen X / X3D
  const cpus = [
    "Intel® Core™ i5-14400F Desktop Processor  - Tray", "AMD Ryzen™ 5 7600 Desktop Processor - Tray", "Intel® Core™ Ultra 5 225F Processor - Tray", "Intel Core i5-14400 Tray",
    "Intel® Core™ i9-14900K Processor - BOX", "Intel Core i7-14700KF Processor - BOX", "Intel® Core™ i5-10600KF Processor BOX", "AMD Ryzen™ 9 9900X Desktop Processor BOX",
    "AMD Ryzen 9 9950X3D Processor - BOX", "AMD Ryzen 7 5800X3D", "AMD Ryzen 7 5700X", CPU.am4,
  ];
  for (const cpu of cpus) {
    assert.ok(bare({ cpu }), cpu);
    assert.ok(!bare({ cpu, cooler: ["Arctic Liquid Freezer III 240 A-RGB - Black"] }), cpu + " + AIO");
    // paste or fans are not a cooler
    assert.ok(bare({ cpu, cooler: ["Thermalright TF9 (2.9g) Thermal Paste", "Thermalright TL-M12Q X3 Fan Kit 120mm 3 Fan ARGB - White"] }), cpu + " + accessories");
  }
  // boxed chips that include one: say nothing
  for (const cpu of ["Intel Core i5-14400F BOX", "AMD Ryzen 5 7600 BOX", "AMD Ryzen 5 5600X", "AMD Ryzen 5 5600G", "Intel Core i3-12100"]) assert.ok(!bare({ cpu }), cpu);
  // it is a dashboard hint, not a picker verdict
  assert.equal(partFit({}, "cpu", "Intel® Core™ i9-14900K Processor - BOX"), undefined);
});

test("memory sticks: only certain slot counts warn", () => {
  const kit = "CORSAIR VENGEANCE RGB DDR5 32GB (2x16GB) 6000MT/s CL36 Black";
  const MATX = "MSI PRO B760M-E D5, Motherboard";
  // many Micro-ATX boards have 2 slots, some 4: a heads-up
  assert.ok(has({ ram: [kit, 2], motherboard: MATX }, "info", "Many Micro-ATX motherboards have only 2 memory slots"));
  assert.ok(!has({ ram: [kit, 1], motherboard: MATX }, "info", "memory slots"));
  // no Micro-ATX or ATX board has more than 4
  assert.ok(has({ ram: [kit, 3], motherboard: MATX }, "warn", "only has 4"));
  assert.ok(has({ ram: [kit, 3], motherboard: "ASUS PRIME Z790-P WIFI, Motherboard" }, "warn", "only has 4"));
  assert.ok(!notes({ ram: [kit, 2], motherboard: "ASUS PRIME Z790-P WIFI, Motherboard" }).some((n) => n.includes("memory slots")));
  // two-slot overclocking boards
  assert.ok(has({ ram: [kit, 2], motherboard: "ASUS ROG MAXIMUS Z890 APEX , Motherboard" }, "warn", "only has 2"));
  assert.ok(!has({ ram: [kit, 1], motherboard: "ASUS ROG MAXIMUS Z890 APEX , Motherboard" }, "warn", "memory sticks"));
  // E-ATX and workstation boards: up to 8, often 4
  assert.ok(has({ ram: [kit, 3], motherboard: "ASUS ROG MAXIMUS Z890 EXTREME , Motherboard" }, "info", "Many E-ATX motherboards have only 4"));
  assert.ok(!notes({ ram: ["DDR4 3200 (4x16GB)", 2], motherboard: "ASRock TRX40 Taichi Motherboard" }).some((n) => n.startsWith("warn")));
});

test("workstation platforms", () => {
  const TRX40 = "ASRock TRX40 Taichi Motherboard";
  assert.ok(has({ cpu: "AMD Ryzen Threadripper 3960X", motherboard: TRX40 }, "ok", "sTRX4"));
  assert.ok(has({ cpu: "AMD Ryzen Threadripper PRO 5975WX", motherboard: TRX40 }, "warn", "sWRX8"));
  assert.ok(has({ cpu: "AMD Ryzen Threadripper 7970X", motherboard: "ASUS Pro WS TRX50-SAGE WIFI" }, "ok", "sTR5"));
  assert.ok(has({ cpu: "Intel Core i9-10900X", motherboard: "ASUS PRIME X299-A II" }, "ok", "LGA2066"));
  assert.ok(has({ cpu: "Intel Core i9-10900X", motherboard: BOARD.lga1200 }, "warn", "uses LGA2066"));
  for (const cpu of Object.values(CPU)) assert.ok(has({ cpu, motherboard: TRX40 }, "warn", "won't fit together"), cpu);
  // the platform decides the memory: TRX40 / X299 are DDR4, TRX50 / W790 DDR5
  assert.ok(has({ ram: "CORSAIR VENGEANCE RGB DDR5 32GB (2x16GB)", motherboard: TRX40 }, "warn", "takes DDR4"));
  assert.ok(has({ ram: "CORSAIR VENGEANCE RGB DDR5 32GB (2x16GB)", motherboard: "ASUS Pro WS W790-ACE" }, "ok", "DDR5"));
  assert.ok(has({ cpu: "AMD Ryzen Threadripper 3960X", cooler: "Arctic Freezer 50 TR mit A-RGB Controller For Threadripper" }, "ok", "sTRX4"));
});

test("case sizes the title doesn't give", () => {
  const verdict = (board, c) => levels({ motherboard: board, case: c })[0];
  const EATX = "ASUS ROG MAXIMUS Z890 EXTREME , Motherboard";
  const ATX = "ASUS PRIME Z790-P WIFI, Motherboard";
  const MATX = "MSI PRO B760M-E D5, Motherboard";
  const known = [
    ["XIGMATEK AQUA 7 BLACK", 3], ["Xigmatek Vision Pro  - Black", 3], ["CASE XIGNATEK PANO WHITE", 3],
    ["NZXT H510 ELITE  TEMPERED GLASS BLACK CASE", 2], ["HYTE X50 Mesh Side Panel Edition Case – BLACK", 2],
    ["COOLERMASTER HAF 700 BLACK", 3], ["ASUS GX601 ROG STRIX HELIOS WHITE", 3], ["AORUS AC700G GLASS CASE", 3],
    ["CASE GIGABYTE AC300G AORUS GLASS", 2], ["COOLERMASTER CMP520 ARGB", 2], ["ASUS A31 PLUS Case , 4 Fan ARGB - White", 2],
    ["CASE MSI MAG FORGE M100R", 1], ["MSI MAG PANO M100R PZ - White", 1], ["CASE ASUS A21 PLUS TG ARGB BLACK", 1], ["ASUS AP202 PRIME BLACK", 1],
  ];
  for (const [title, size] of known) {
    assert.equal(verdict(EATX, title), size >= 3 ? "ok" : "warn", `E-ATX in ${title}`);
    assert.equal(verdict(ATX, title), size >= 2 ? "ok" : "warn", `ATX in ${title}`);
    assert.equal(verdict(MATX, title), "ok", `mATX in ${title}`);
  }
});

test("power supply suggestion never goes below 450W", () => {
  assert.equal(powerEstimate(make({ cpu: "Intel Core i3-12100" })).needed, 450);
  assert.equal(powerEstimate(make({ cpu: "Intel Core i5-14400F", gpu: "GT 1030" })).needed, 450);
  assert.equal(powerReport(make({ cpu: "Intel Core i3-12100" })).tier, "80 PLUS Bronze");
  assert.equal(powerEstimate(make({ cpu: "Intel Core i9-14900K", gpu: "RTX 4090" })).needed, 900); // above the floor the build decides
});

test("monitors: wall load grows with screen size", () => {
  const wall = (title, n = 1) => powerReport(make({ cpu: "Intel Core i5-14400F" }), { monitor: [part(title, n)] }).wall - (Math.round(250 / 0.87) + 35);
  const table = {
    "LG 24MS500-B 24 inch, FHD (1920x1080) 100Hz 5Ms, IPS Flat, Monitor": 25,
    "Xiaomi A24I 24 FHD (1920 x 1080) 144Hz IPS Flat Monitor": 25,
    "Lenovo L22i-40 21.5 Monitor (Cloud Gray)": 25,
    'Hisense 27G6K-PRO - 27" 2K IPS 240Hz 1ms Gaming Monitor': 35,
    "GIGABYTE MO27U2-27″ QD-OLED Gaming Monitor 4K 240Hz": 35,
    "ASUS ProArt PA279CV 27 4K (3840x2160) 60Hz 5Ms IPS sRGB 100% , Monitor": 35,
    "SAMSUNG Smart Monitor M7 (M70B) 32″  4K 4Ms 60Hz VA TV – LS32BM700UMXZN": 45,
    "ASUS TUF Gaming VG32AQA1A 31.5 inch, 2K QHD (2560x1440) 170Hz 1Ms, Monitor": 45,
    "LG 34U511A 34 inch, UltraWide FHD (2560x1080) 100Hz 5Ms, IPS Flat, Monitor": 45,
    "Hisense 55U7N Mini-LED ULED 4K 55 Inch VIDAA Smart TV": 100,
    "Xiaomi TV A Pro 4K (3840 × 2160) 43 Inch 60Hz Smart": 100,
    "Raptor MF160T02 15.6 inch 60Hz IPS Portable Monitor": 10,
    "Xiaomi G34WQi 2K (3440 x 1440) 180Hz 1Ms VA Curved": 30, // no size in the title
  };
  for (const [title, watts] of Object.entries(table)) assert.equal(wall(title), watts, title);
  assert.equal(wall("LG 27GS60F-B 27 inch, FHD (1920x1080) 180Hz 1Ms, IPS Flat, Monitor", 2), 70);
});

test("UPS: the picker shows the capacity verdict, not the sine-wave caveat", () => {
  const build = make({ cpu: "Intel Core i5-14400F", gpu: "RTX 4060" });
  const ups850 = "UPS GeTX GXK-850-C (850VA), Line interactive, LCD Battery 12v-9a *1";
  assert.equal(partFit(build, "ups", "UPS GeTX GXK-1500-C (1500VA, 1.5KV), Line interactive, LCD Battery 12v-9a *2")?.level, "ok");
  assert.equal(partFit(build, "ups", ups850)?.level, "info");
  assert.equal(partFit(build, "ups", ups850)?.code, "ups-tight");
  assert.equal(partFit(build, "ups", "Mini UPS GeTX-GSP1 (Nano DC UPS)")?.level, "warn");
  // the dashboard still shows the caveat
  assert.ok(has({ cpu: "Intel Core i5-14400F", gpu: "RTX 4060", ups: "UPS GeTX GXK-1500-C (1500VA, 1.5KV), Line interactive" }, "info", "pure sine wave"));
});

// ---- descriptions: real snippets from product pages

const withSpecs = (slot, title, html) => ({ ...part(title), specs: partSpecs(slot, html) });
const described = (parts) => Object.fromEntries(Object.entries(parts).map(([slot, v]) => [slot, Array.isArray(v) ? withSpecs(slot, v[0], v[1]) : part(v)]));
const describedNotes = (parts) => checkCompatibility(described(parts)).map((n) => `${n.level}: ${fill(n)}`);

test("descriptions: tables, bullets, entities and odd dashes become plain lines", () => {
  assert.deepEqual(descriptionLines("<table><tbody><tr><td>Sockets Supported</td><td>AM5</td></tr></tbody></table>"), ["Sockets Supported: AM5"]);
  assert.deepEqual(descriptionLines("<p>• Socket: LGA 1700 • Chipset: Intel&#174; B760</p>"), ["Socket: LGA 1700", "Chipset: Intel® B760"]);
  assert.deepEqual(descriptionLines("<li>ITX, Micro‑ATX</li><li>2 &#215; 3.5&#8243; HDD</li>"), ["ITX, Micro-ATX", '2 × 3.5" HDD']);
});

test("descriptions: a heading with its values on the lines below", () => {
  const corsair = "<p><strong>Motherboard Support:</strong></p><ul><li>Mini-ITX</li><li>Micro-ATX</li><li>ATX</li><li>E-ATX (Up to 305 &#215; 277mm)</li></ul><p>Expansion Slots: 7</p>";
  assert.deepEqual(partSpecs("case", corsair), { maxBoard: 3, boardLimit: "305 × 277mm" });
  // headings without a colon, one after another
  const pano = "<p>CPU Cooler Clearance</p><p>160mm</p><p>VGA Length Limitation</p><p>410mm</p><p>PSU Length Limitation</p><p>220mm</p>";
  assert.deepEqual(partSpecs("case", pano), { coolerClearance: 160, gpuClearance: [410] });
  // "EATX/ATX /M ATX / ITX", and the "Compatiblity" typo
  assert.equal(partSpecs("case", "<p>Motherboard Compatiblity</p><p>EATX/ATX /M ATX / ITX</p>").maxBoard, 3);
  // an E-ATX item with a colon still belongs to the list
  assert.equal(partSpecs("case", "<p>Motherboard Compatibility</p><p>E-ATX: Up to 285 mm</p><p>ATX</p>").maxBoard, 3);
  assert.equal(partSpecs("case", "<p>Motherboard Support: ITX, Micro‑ATX</p>").maxBoard, 1);
  // two lengths: the longest, and the one with a radiator fitted
  assert.deepEqual(partSpecs("case", "<p>Maximum Graphics Card Length: 400mm (370mm with Side Radiator Installed)</p>").gpuClearance, [400, 370]);
  assert.equal(partSpecs("case", "<p>Maximum CPU Cooler Height 170</p>").coolerClearance, 170);
});

test("descriptions: card length is the longest side, though only the last number has a unit", () => {
  assert.equal(partSpecs("gpu", "<p>Dimensions 228 × 123 × 50 mm</p><p>Recommended PSU 550W</p>").length, 228);
  assert.equal(partSpecs("gpu", "<p>Dimensions (L × W × H) ~329 × 137 × 61 mm</p>").length, 329);
  assert.equal(partSpecs("gpu", "<p>Recommended PSU: 600 W Dimensions: 227 × 126 × 41 mm</p>").recPsu, 600);
});

test("descriptions: cooler sockets in every way they are written", () => {
  const sockets = (html) => partSpecs("cooler", html).sockets.sort();
  assert.deepEqual(sockets("<p>• CPU Compatibility: Intel LGA 1851 / 1700 / 1200 / 1150 / 1151 / 1155 / 1156, AMD AM5 / AM4</p>"), ["AM4", "AM5", "LGA1150", "LGA1151", "LGA1155", "LGA1156", "LGA1200", "LGA1700", "LGA1851"]);
  assert.deepEqual(sockets("<p>CPU Compatibility: Intel LGA 115X / 1200 / 1700 / 1851 / 2011 / 2066, AMD AM4 / AM5</p>"), ["AM4", "AM5", "LGA1151", "LGA1200", "LGA1700", "LGA1851", "LGA2011", "LGA2066"]);
  assert.deepEqual(sockets("<p>Socket Compatibility: Intel: LGA 20xx (v3), 1200, 115x, 17xx; AMD: AM5, AM4, AM3(+)</p>"), ["AM4", "AM5", "LGA1151", "LGA1200", "LGA1700", "LGA2066"]);
  assert.deepEqual(sockets("<p>Intel Socket Support: 1700</p><p>AMD Socket Support: AM5, AM4</p>"), ["AM4", "AM5", "LGA1700"]);
  assert.deepEqual(sockets("<p>CPU Socket: Intel 115x, 1200, 1700, 1851 | AMD AM5, AM4</p>"), ["AM4", "AM5", "LGA1151", "LGA1200", "LGA1700", "LGA1851"]);
  // marketing copy with no socket list says nothing
  assert.equal(partSpecs("cooler", "<p>LIGHT UP YOUR BUILD The Liquid Freezer II A-RGB combines the efficient pump...</p>"), undefined);
});

test("descriptions: an outdated cooler list is a heads-up, a list for the other maker is a warning", () => {
  // Arctic Liquid Freezer III 240: the page still lists the older sockets only, the cooler takes LGA1700
  const arctic = ["Arctic Liquid Freezer III 240 - Black", "<p>Intel Socket Support: 115x, 1200, 2011(-3), 2066</p><p>AMD Socket Support: AM4, sTRX4, sTR4</p>"];
  assert.ok(describedNotes({ cpu: "Intel Core i5-14400F", cooler: arctic }).some((n) => n.startsWith("info: This cooler's description doesn't list the LGA1700")));
  assert.ok(describedNotes({ cpu: "AMD Ryzen 5 7600", cooler: arctic }).includes("ok: This cooler supports the AM5 socket."));
  // Deepcool Alta 9 is for Intel only
  const alta = ["Deepcool Alta 9 Intel CPU Cooler", "<p>• CPU Compatibility: Intel LGA1200 / 1151 / 1150 / 1155 / 775 • Dimensions: 113 × 113 × 58.5 mm</p>"];
  assert.ok(describedNotes({ cpu: "AMD Ryzen 5 7600", cooler: alta }).includes("warn: This cooler doesn't list the AM5 socket as supported."));
  // a Threadripper cooler on a desktop Ryzen
  const tr = ["Arctic Freezer 50 TR mit A-RGB Controller For Threadripper", "<p>Socket: sTRX4, TR4</p>"];
  assert.ok(describedNotes({ cpu: "AMD Ryzen 5 7600", cooler: tr }).some((n) => n.startsWith("warn:")));
});

test("descriptions: N/A graphics is unknown, None is none", () => {
  assert.equal(partSpecs("cpu", "<p>Processor Graphics: N/A</p>")?.igpu, undefined);
  assert.equal(partSpecs("cpu", "<p>Processor Graphics: None (Requires discrete graphics card)</p>").igpu, false);
  // the Ryzen 7 9850X3D's page says N/A: no "needs a graphics card" note
  assert.ok(!describedNotes({ cpu: ["AMD Ryzen 7 9850X3D Processors - BOX", "<p>Processor Graphics: N/A</p><p>Sockets Supported: AM5</p>"] }).some((n) => n.includes("no integrated graphics")));
});

test("descriptions: the case's board list beats the title's guess", () => {
  const corsair5000d = ["CORSAIR 5000D AIRFLOW MT TEMP GLASS CASE BLACK", "<p>Motherboard Support:</p><p>Mini-ITX</p><p>Micro-ATX</p><p>ATX</p><p>E-ATX (Up to 305 × 277mm)</p>"];
  // "Mid Tower" alone would say ATX, and an E-ATX board would get a warning
  assert.ok(describedNotes({ motherboard: "MSI MEG X870E GODLIKE, Motherboard", case: corsair5000d }).some((n) => n.startsWith("info: This case takes E-ATX motherboards only up to")));
  assert.ok(describedNotes({ motherboard: "ASUS PRIME B550M-K", case: corsair5000d }).includes("ok: The Micro-ATX motherboard should fit the case."));
  // Xigmatek Vision Pro: the title rule says E-ATX, its page says up to ATX
  const vision = ["Xigmatek Vision Pro  - Black", "<p>Motherboard Support</p><p>Form Factors: ATX, Micro-ATX, Mini-ITX</p>"];
  assert.ok(describedNotes({ motherboard: "MSI MEG X870E GODLIKE, Motherboard", case: vision }).some((n) => n.startsWith("warn: This E-ATX motherboard is too big")));
  // MSI MEG Z490 ACE is ATX, though the title rule takes MEG ... ACE boards for E-ATX
  assert.ok(describedNotes({ motherboard: ["MSI MEG Z490 ACE (WI-FI)", "<p>Form Factor: ATX</p>"], case: vision }).includes("ok: The ATX motherboard should fit the case."));
});

test("descriptions: graphics card length and cooler height against the case", () => {
  const card = ["Palit GeForce RTX 5070 White 3X - 12GB", "<p>Dimensions (L × W × H) ~329 × 137 × 61 mm</p>"];
  const box = (len) => ["Some Mid Tower Case", `<p>Maximum Graphics Card Length: ${len}</p><p>Maximum CPU Cooler Height: 160mm</p>`];
  assert.ok(describedNotes({ gpu: card, case: box("300mm") }).some((n) => n.startsWith("warn: This 329mm graphics card is too long")));
  assert.ok(describedNotes({ gpu: card, case: box("400mm (320mm with Side Radiator Installed)") }).some((n) => n.startsWith("info: The 329mm graphics card fits the case (up to 400mm), but not")));
  assert.ok(describedNotes({ gpu: card, case: box("410mm") }).includes("ok: The 329mm graphics card fits the case (up to 410mm)."));
  // a 165mm air cooler in a 160mm case: the side order is a guess, so only a heads-up
  const freezer = ["Arctic Freezer 50 TR mit A-RGB Controller For Threadripper", "<p>Dimensions: 149.5 × 147.8 × 165 mm</p>"];
  assert.ok(describedNotes({ cooler: freezer, case: box("400mm") }).some((n) => n.startsWith("info: This cooler is about 165mm tall")));
  // liquid coolers are not judged by height
  assert.ok(!describedNotes({ cooler: ["ASUS ROG STRIX LC 120 RGB Liquid Cooler", "<p>Dimensions: 154 × 120 × 270 mm</p>"], case: box("400mm") }).some((n) => n.includes("tall")));
});

test("descriptions: exact memory slots and SATA ports replace the size guess", () => {
  const b760m = ["MSI PRO B760M-P D5, Motherboard", "<p>Memory Slots &amp; Max Capacity: 4x DIMM slots, Up to 256 GB</p><p>SATA Ports: 4x SATA 6Gb/s</p>"];
  // a Micro-ATX board "usually" has 2 slots; this one has 4
  const fourSticks = checkCompatibility({ ...described({ motherboard: b760m }), ram: part("Kingston FURY 32GB DDR5 5600 (2x16GB)", 2) }).map(fill);
  assert.ok(!fourSticks.some((n) => n.includes("memory slots")));
  assert.ok(notes({ motherboard: b760m[0], ram: ["Kingston FURY 32GB DDR5 5600 (2x16GB)", 2] }).some((n) => n.includes("memory slots")), "without the description it is a heads-up");
  const drives = [{ ...part('Seagate BarraCuda 2TB HDD 3.5" SATA', 4), id: "a" }, { ...part('WD Blue 1TB SATA SSD 2.5"'), id: "b" }];
  const ports = checkCompatibility({ ...described({ motherboard: b760m }), storage: drives[0] }, { storage: drives }).map(fill);
  assert.ok(ports.includes("5 SATA drives selected, but this motherboard has 4 SATA ports."));
  assert.equal(partSpecs("motherboard", "<p>Memory Support: 4× DDR5, up to 256GB</p>").dimmSlots, 4);
  assert.equal(partSpecs("motherboard", "<p>- 8 SATA3, 2 Ultra M.2</p>").sataPorts, 8);
});

test("descriptions: a board's DDR5 the title doesn't state", () => {
  assert.ok(describedNotes({ motherboard: ["ASUS PRIME Z790-P WIFI, Motherboard", "<p>Memory Support: DDR5 up to 7800+(OC)</p>"], ram: "CORSAIR VENGEANCE LPX 16GB DDR4 3200MHz" }).includes("warn: The memory is DDR4 but the motherboard takes DDR5."));
  // a "D4" in the title still wins over a description
  assert.ok(describedNotes({ motherboard: ["MSI PRO B760M-P DDR4, Motherboard", "<p>Memory Support: DDR4</p>"], ram: "CORSAIR VENGEANCE LPX 16GB DDR4 3200MHz" }).includes("ok: DDR4 memory matches the motherboard."));
});

test("descriptions: UPS title and description disagree, the smaller rating counts", () => {
  const getx = ["UPS GeTX GXK-850-C (850VA), Line interactive, LCD Battery 12v-9a *1", "<p>Capacity: 800VA / 480W</p>"];
  const notes = describedNotes({ cpu: "Intel Core i5-14400F", gpu: "RTX 4060", ups: getx });
  assert.ok(notes.includes("info: This UPS's title says 850VA but its description says 800VA. We used 800VA."));
  assert.ok(notes.some((n) => n.includes("about 480W")));
  // the real watts from the description beat the VA × 0.6 estimate
  assert.equal(partSpecs("ups", "<p>Capacity: 3000VA / 2700W</p>").watts, 2700);
});

test("descriptions: the picker judges a candidate with its specs", () => {
  const build = described({ cpu: "Intel Core i5-14400F" });
  const arctic = withSpecs("cooler", "Arctic Liquid Freezer III 280 - Black", "<p>Intel Socket Support: 1700</p><p>AMD Socket Support: AM5, AM4</p>");
  assert.equal(partFit(build, "cooler", arctic)?.level, "ok");
  // the same title without its description can't be judged
  assert.equal(partFit(build, "cooler", arctic.title), undefined);
});

test("a CPU bundle is noted before a motherboard is picked", () => {
  assert.ok(has({ cpu: CPU.am4 }, "info", "CPU bundle already includes a motherboard"));
});

// Run with: npm run example
import { ar, checkBuild, en, formatNote, parseDescription, powerReport, powerRowLabel } from "../dist/index.js";

const build = {
  cpu: { title: "AMD Ryzen 7 7700X" },
  motherboard: { title: "MSI PRO B650M-A WIFI" },
  ram: { title: "Corsair Vengeance DDR4 32GB (2x16GB) 3600MHz" },
  gpu: { title: "GeForce RTX 5070 Ti", specs: parseDescription("gpu", "<p>Dimensions: 329 x 137 x 61 mm</p>") },
  case: { title: "Some Mid Tower Case", specs: parseDescription("case", "<p>Maximum Graphics Card Length: 320mm</p>") },
  psu: { title: "650W 80+ Gold Power Supply" },
  ups: { title: "UPS 650VA Line Interactive" },
};

for (const messages of [en, ar]) {
  console.log("---");
  for (const note of checkBuild(build)) console.log(`[${note.level}] ${formatNote(note, messages)}`);
}

const power = powerReport(build);
console.log("---");
for (const row of power.rows) console.log(`${powerRowLabel(row, en)}: ${row.watts}W`);
console.log(`peak ${power.draw}W, PSU ${power.needed}W+, wall ${power.wall}W, UPS ${power.upsVa}VA+`);

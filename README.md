# pc-builder-compatible

Compatibility checks and power estimates for PC builds, working from **plain product titles and HTML descriptions**. No parts database needed. TypeScript, zero runtime dependencies, English and Arabic messages.

Extracted from the PC builder of the [Feesha](https://feesha.net) store.

## Install

Not on npm yet. Until then, build it from this repository:

```sh
git clone https://github.com/AhmedAbasss/pc-builder-compatible.git
cd pc-builder-compatible
npm install
npm run build
```

Then add it to your project by path:

```sh
npm install ../path/to/pc-builder-compatible
```

## Use

```ts
import { checkBuild, formatNote, en } from "pc-builder-compatible";

const notes = checkBuild({
  cpu: { title: "AMD Ryzen 5 7600" },
  motherboard: { title: "MSI PRO B760M-P DDR4" },
});

notes.map((n) => `${n.level}: ${formatNote(n, en)}`);
// ["warn: This CPU uses AM5 but the motherboard is LGA1700: they won't fit together."]
```

Each note is `{ level, code, vars, slots, scope }`. `code` is stable, so you can write your own wording or translation.

## API

| Function | Purpose |
|---|---|
| `checkBuild(build, { selection, options })` | Every verdict, warnings first |
| `partFit(build, slot, part, { selection, options })` | How one candidate fits: for part pickers |
| `powerReport(build, selection, options)` | Draw, PSU size, load, wall power, UPS size |
| `powerEstimate(build, selection, options)` | Draw, PSU rating, needed rating |
| `parseDescription(slot, html)` | Specs from a product description |
| `parseTitle.*` | The title parsers on their own |
| `formatNote(note, en \| ar)` | Note text |
| `sanitizeSpecs(value)` | Clean specs read back from untrusted storage |

Slots: `cpu`, `motherboard`, `ram`, `storage`, `gpu`, `psu`, `case`, `cooler`, `monitor`, `ups`.

`selection` holds several parts per slot (drives, coolers, monitors). `options` changes the power assumptions, for example `{ mainsVolts: 110 }` (default 220).

## What is checked

- CPU and motherboard: socket, LGA1151 generations, BIOS update hint, bundles, missing integrated graphics or cooler
- Memory: DDR type, laptop SO-DIMM, number of sticks, speed caps on some chipsets
- Storage: M.2 and SATA port counts, SAS and external drives
- Case: motherboard size, graphics card length, air cooler height
- Cooler: socket support
- Power: PSU rating against CPU and GPU draw
- UPS: capacity against wall draw, power strips and batteries sold as UPS

## Limits

The checks **advise, they do not guarantee**. A check that cannot read both parts stays silent, so no note does not mean "compatible". Power figures are rough estimates. Verdicts depend on the tables in [`src/data`](src/data) and the parsers in [`src/parse`](src/parse); newer hardware may be missing.

## Contributing

A new graphics card, chipset or case is usually a one-line change in `src/data`. Add a test with the product title.

```sh
npm install
npm test
npm run example
```

## بالعربية

مكتبة تفحص توافق قطع الحاسوب وتقدّر استهلاك الطاقة اعتماداً على **عنوان المنتج ووصفه فقط**، دون قاعدة بيانات قطع، مع رسائل عربية جاهزة:

```ts
import { checkBuild, formatNote, ar } from "pc-builder-compatible";

checkBuild(build).map((n) => formatNote(n, ar));
```

الملاحظات إرشادية وليست ضماناً. استُخرجت المكتبة من أداة تجميع الحاسوب في متجر [فيشة](https://feesha.net).

## License

MIT

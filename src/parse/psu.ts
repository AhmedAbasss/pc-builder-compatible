export const psuWatts = (title: string) => {
  const m = title.match(/(\d{3,4})\s?(?:W|watts?)\b/i);
  if (m) return Number(m[1]);
  // some PSU names only carry the rating inside the model code ("T750M", "UD1300M", "HX1200i", "GX-750")
  for (const [, digits] of title.matchAll(/[A-Za-z]-?(\d{3,4})(?![\d.])/g)) {
    const watts = Number(digits);
    if (watts >= 300 && watts <= 2000 && watts % 50 === 0) return watts;
  }
  return undefined;
};

export type Ups = { kind: "ups" | "strip" | "battery" | "mini"; va?: number; watts?: number; online: boolean; lineInteractive: boolean };

export const upsInfo = (title: string): Ups => {
  const kva = title.match(/(\d+(?:\.\d+)?)\s*k\s*va\b/i);
  const va = kva ? Math.round(Number(kva[1]) * 1000) : Number(title.match(/(\d{3,5})\s*va\b/i)?.[1]) || undefined;
  const watts = Number(title.match(/(\d{3,5})\s*w(?:atts?)?\b/i)?.[1]) || undefined;
  const ups = /\bups\b|uninterruptible|back-?ups|smart-?ups/i.test(title);
  // "مشترك" is Arabic for a power strip
  const kind = /power\s*strip|surge\s*protect|extension|مشترك/i.test(title)
    ? "strip"
    : /mini\s*ups|\bnano\b|\bdc\s*(?:ups|\d+\s*v)|\b(?:router|wi-?fi|cameras?)\b/i.test(title)
      ? "mini"
      : !ups && /batter(?:y|ies)|\d+\s*ah\b/i.test(title)
        ? "battery"
        : "ups";
  return { kind, va, watts, online: /\bonline\b|double[- ]conversion/i.test(title), lineInteractive: /line[- ]?interactive/i.test(title) };
};

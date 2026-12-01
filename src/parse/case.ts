import { KNOWN_CASES } from "../data/cases";

export const caseSize = (title: string): number | undefined => {
  const known = KNOWN_CASES.find(([re]) => re.test(title));
  if (known) return known[1];
  if (/\be-?atx\b|full[- ]?tower|super[- ]?tower|ssi[- ]?eeb/i.test(title)) return 3;
  // drop sizes smaller than ATX, and "ATX PSU" which says nothing about the board
  const rest = title.replace(/micro[- ]?atx|(?:^|[^a-z0-9])[muµμ]-?atx\b|mini[- ]?itx|atx\s*(?:psu|power|ps\b)|(?:psu|power\s*supply)\s*atx/gi, "");
  if (/\batx\b/i.test(rest)) return 2;
  if (/micro[- ]?atx|(?:^|[^a-z0-9])[muµμ]-?atx\b/i.test(title)) return 1;
  if (/itx/i.test(title)) return 0;
  if (/mini[- ]?tower/i.test(title)) return undefined;
  if (/mid[- ]?tower|\bmt\b|\btower\b/i.test(title)) return 2;
  return undefined;
};

// Cases the titles don't size: taken from the maker's spec for the model
export const KNOWN_CASES: [RegExp, number][] = [
  [/xig[mn]atek\s+(?:aqua\s*7|vision|pano)\b/i, 3],
  [/\bnzxt\s+h510/i, 2], [/\bhyte\s+x50\b/i, 2],
  [/\bhaf\s*700\b/i, 3], [/\bhelios\b/i, 3], [/\bac700g\b/i, 3],
  [/\bac300g\b/i, 2], [/\bcmp\s*520\b/i, 2], [/\basus\s+a31\b/i, 2],
  [/\bm100r\b/i, 1], [/\basus\s+a21\b/i, 1], [/\bap20[12]\b/i, 1],
];

// The code on a child's seat card: four letters, then four numbers, as in "kmpw 2947".

// Children type it when a scan fails and read it out to each other. So there is nothing that looks
// like something else (0/o, 1/l/i), and the letters can't spell a word: no vowels, no letter
// twice, and none of the ones rude abbreviations are made of.
const LETTERS = 'bdhjkmnpqrtwxyz';
const NUMBERS = '23456789';

function pick(from: string, count: number, random: (below: number) => number): string[] {
  const left = [...from];
  return Array.from({ length: count }, () => left.splice(random(left.length), 1)[0]);
}

/** A new code, from a source of random whole numbers below the one asked for. */
export function makeSeatCode(random: (below: number) => number): string {
  return [...pick(LETTERS, 4, random), ...pick(NUMBERS, 4, random)].join('');
}

/** What somebody typed, without the space the card prints and whatever capitals they used. */
export function plainCode(typed: string): string {
  return typed.replace(/\s+/g, '').toLowerCase();
}

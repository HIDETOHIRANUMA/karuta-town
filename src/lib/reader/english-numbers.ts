// Numbers on a card, as a reader says them: "1947" is nineteen forty-seven, "3rd" is third.

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES: [number, string][] = [
  [1e12, 'trillion'],
  [1e9, 'billion'],
  [1e6, 'million'],
  [1e3, 'thousand'],
  [100, 'hundred'],
];
const ORDINALS: Record<string, string> = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };

export function cardinal(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  const [size, name] = SCALES.find(([s]) => n >= s)!;
  const rest = n % size;
  return `${cardinal(Math.floor(n / size))} ${name}${rest ? (rest < 100 ? ' and ' : ' ') + cardinal(rest) : ''}`;
}

export function ordinal(n: number): string {
  const words = cardinal(n);
  const last = /[a-z]+$/.exec(words)![0];
  return words.slice(0, -last.length) + (ORDINALS[last] ?? (last.endsWith('y') ? `${last.slice(0, -1)}ieth` : `${last}th`));
}

/** 1776, 1900, 1905 and 2026 as years; other numbers are not years. */
export function year(n: number): string | null {
  if (n < 1100 || n > 2099 || (n >= 2000 && n < 2010)) return null;
  const [high, low] = [Math.floor(n / 100), n % 100];
  return `${cardinal(high)} ${low === 0 ? 'hundred' : low < 10 ? `oh ${ONES[low]}` : cardinal(low)}`;
}

/** Highway 101, Room 204, Route 495: a name made of figures, said one oh one, two oh four, four ninety-five. */
export function label(n: number): string {
  if (n < 100 || n > 999 || n % 100 === 0) return (n > 999 && year(n)) || cardinal(n);
  const low = n % 100;
  return `${ONES[Math.floor(n / 100)]} ${low < 10 ? `oh ${ONES[low]}` : cardinal(low)}`;
}

/** A number as it is written on a card: "1,200", "3.5", "1947", "21st", "50s". */
export function numberWords(written: string): string {
  const [, digits, ending] = /^([\d.,]*\d)(.*)$/.exec(written)!;
  const plain = digits.replaceAll(',', '');
  const [whole, ...parts] = plain.split('.');
  if (parts.length) return [whole, ...parts].map((part, i) => (i === 0 ? cardinal(Number(part)) : [...part].map((d) => ONES[Number(d)]).join(' '))).join(' point ');
  const n = Number(whole);
  if (n >= 1e15 || (whole.length > 1 && whole.startsWith('0'))) return [...whole].map((d) => ONES[Number(d)]).join(' ');
  if (/^(st|nd|rd|th)$/i.test(ending)) return ordinal(n);
  const said = (whole.length === 4 && !digits.includes(',') && year(n)) || cardinal(n);
  if (!/^['’]?s$/i.test(ending)) return said;
  return said.endsWith('y') ? `${said.slice(0, -1)}ies` : said.endsWith('x') ? `${said}es` : `${said}s`;
}

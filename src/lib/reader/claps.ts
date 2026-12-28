// A name typed in one piece, "albeeuh" or "dekora", cut where people clap: al-bee-uh, de-ko-ra.

/** Letters that stand for one vowel. Before another vowel "ah" and "aw" give their last letter away: ma-has-ka, wa-wo-na. */
const VOWEL = /^(?:eigh|igh|eye|aw(?![aeiou])|[aeio]h(?![aeiou])|uh|a[aeiuy]|e[aeiuwy]|ie(?![aou])|o(?:[aeiouy]|w(?!ah|ay|aw|ee|oo|uh|eye))|u[eiu]|[aeiouy])/;
const CONSONANT = /^(?:tch|dge|ch|ck|dh|gh|kh|ng|ph|qu|sh|th|wh|zh|[^aeiou])/;
/** Two consonants that start a syllable together: a-pple is ap-ple, but o-tron-to. */
const TOGETHER = /^(?:[bcfgkp]l|(?:[bcdfgkpt]|ph|sh|th)r|[dgkt]w|[bcdfghkmnpv]y(?:oo|u|ew))$/;

type Letters = { text: string; vowel: boolean };

function letters(word: string, whole: boolean): Letters[] {
  const out: Letters[] = [];
  for (let at = 0; at < word.length; ) {
    const rest = word.slice(at);
    // A y is a vowel unless one follows it. In a whole name it is one there too, right after the first consonants: "whyota", but "byoona".
    const y = rest[0] === 'y' && (!/^y[aeiou]/.test(rest) || (whole && at > 0 && !out.some((l) => l.vowel) && !/^y(?:oo|u|ew)/.test(rest)));
    const vowel = y || /^[aeiou]/.test(rest);
    const text = y ? 'y' : (vowel ? VOWEL : CONSONANT).exec(rest)![0];
    out.push({ text, vowel });
    at += text.length;
  }
  const last = out.findLastIndex((l) => l.vowel);
  const ending = out.slice(last).map((l) => l.text).join('');
  if (out.findIndex((l) => l.vowel) < last && /^es?$/.test(ending) && !out[last - 1].vowel) {
    const hisses = /^(?:s|z|x|ch|sh|tch|dge|j)$/.test(out[last - 1].text);
    // "strooble": the l is a syllable of its own. "kanoke", "kleeves": the e is not.
    if (out[last - 1].text === 'l' && last > 2 && !out[last - 2].vowel && out[last - 2].text !== 'l') out.splice(last - 1, 2, { text: 'u', vowel: true }, { text: 'l', vowel: false });
    else if (ending === 'e' || !hisses) out.splice(last - 1, 2, { text: `${out[last - 1].text}e`, vowel: false });
  }
  return out;
}

/** `whole` is false for a part of a name: "NYETS" is one clap. */
export function claps(word: string, whole = true): string[] {
  const all = letters(word, whole);
  const vowels = all.flatMap((l, i) => (l.vowel ? [i] : []));
  const text = (from: number, to?: number) => all.slice(from, to).map((l) => l.text).join('');
  const out: string[] = [];
  let start = 0;
  vowels.slice(1).forEach((next, k) => {
    const between = all.slice(vowels[k] + 1, next).map((l) => l.text);
    let split = between.length - 1;
    if (/^(?:ck|dge|ng|tch|x)$/.test(between[0]) && between.length === 1) split = 1;
    else if (between.length > 1 && between[0] !== between[1] && TOGETHER.test(between.slice(-2).join('') + (between.at(-1) === 'y' ? all[next].text : ''))) split--;
    // A short vowel keeps a consonant: "patrick" is pat-rick.
    if (split === 0 && between.length > 1 && between.at(-1) !== 'y' && /^[aeiu]$/.test(all[vowels[k]].text)) split = 1;
    const cut = vowels[k] + 1 + Math.max(0, split);
    // "maringo" has two sounds in its ng, "ankanee" an ng in its nk.
    out.push(text(start, cut).replace(/n$/, /^(?:k|c$|qu)/.test(all[cut].text) ? 'ng' : 'n'));
    if (between.length === 1 && between[0] === 'ng') all[next].text = `g${all[next].text}`;
    start = cut;
  });
  return [...out, text(start)];
}

/**
 * The same claps in the spelling of the reading book, once it is known which one is loud.
 * A single vowel letter says little by itself: full on the beat, "uh" beside it. de-ko-ra is duh-KOR-uh.
 */
export function inTheKey(cut: string[], main: number): string[] {
  return cut.map((clap, i) => {
    const [, onset, vowel, coda] = /^((?:qu|[^aeiouy]|y(?=[aeiou]))*)([aeiouy])([^aeiouy]*)$/.exec(clap) ?? [];
    if (!vowel) return clap;
    const next = cut[i + 1] ?? '';
    const alone = !next || /^(?:[aeiou]|y(?![aeiou]))/.test(next);
    const spell = (v: string) => onset + v + coda;
    if (coda) {
      if (coda === 'r' && next.startsWith('r') && i === main) return onset + ({ a: 'air', e: 'air', i: 'eer' }[vowel] ?? `${vowel}r`);
      if (vowel === 'y') return /e$/.test(coda) ? clap : spell('i');
      return i > 0 && i !== main && /[aeo]/.test(vowel) && /^(?:[lmn][dstz]?|s)$/.test(coda) ? spell('uh') : clap;
    }
    // "whyota", "festyna": whoever writes y in the middle means "eye", but not in "minnywashta".
    if (vowel === 'y') return spell(next && cut[i - 1]?.at(-1) !== onset ? 'y' : i === main ? 'y' : 'ee');
    // Next to the beat a vowel is weak; two claps before it, it is full again: at-uh-LISS-uh.
    if (i !== main && main - i !== 2) return spell({ a: 'uh', e: alone ? 'ee' : 'uh', i: alone ? 'ee' : 'ih', o: 'oh', u: alone ? 'oo' : 'uh' }[vowel]!);
    if (next.startsWith('r')) return onset + { a: /^r[ao]$/.test(next) ? 'ahr' : 'air', e: 'air', i: 'eer', o: 'or', u: 'oor' }[vowel]!;
    if (alone) return spell({ a: next ? 'ay' : 'ah', e: 'ee', i: next ? (onset ? 'y' : 'eye') : 'ee', o: 'oh', u: 'oo' }[vowel]!);
    if (vowel === 'a' && i === cut.length - 2 && /[^aeiou][ao]$/.test(next)) return spell('ah');
    return /[ou]/.test(vowel) ? spell({ o: 'oh', u: 'oo' }[vowel]!) : onset + vowel + (CONSONANT.exec(next)?.[0] ?? '');
  });
}

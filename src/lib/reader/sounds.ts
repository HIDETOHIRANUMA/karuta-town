// The alphabet the voice models read: IPA letters, with capitals for diphthongs
// (A say, I eye, O go, W now, Y boy) and T for the tapped t of "letter".

export const PRIMARY = 'ˈ';
export const SECONDARY = 'ˌ';
export const VOWELS = new Set('AIOQWYaiuæɑɐɒɔəɛɜɪʊʌᵊᵻ');
export const CONSONANTS = new Set('bdfhjklmnpstvwzðŋɡɹɾʃʒʤʧθT');
/** Marks the models take as a pause. */
export const PAUSES = new Set(';:,.!?—…');

export const isVowel = (sound: string) => VOWELS.has(sound);
const hasVowel = (sounds: string) => [...sounds].some(isVowel);
const isStressed = (sounds: string) => sounds.includes(PRIMARY) || sounds.includes(SECONDARY);

/** A stress mark sits right before its vowel: "ˈstɹit" becomes "stɹˈit". */
function settle(sounds: string): string {
  const mark = sounds[0];
  const body = [...sounds.slice(1)];
  const vowel = body.findIndex(isVowel);
  return body.slice(0, vowel).join('') + mark + body.slice(vowel).join('');
}

/**
 * Raise or lower the stress of a word, on misaki's scale: 2 stresses it, 0.5 gives an
 * unstressed word a light stress, -0.5 and -1 turn a full stress into a light one, -2 removes it.
 */
export function withStress(sounds: string, level: number | null): string {
  if (level === null || !sounds) return sounds;
  if (level < -1) return sounds.replaceAll(PRIMARY, '').replaceAll(SECONDARY, '');
  if (level === -1 || (level <= 0 && sounds.includes(PRIMARY))) return sounds.replaceAll(SECONDARY, '').replaceAll(PRIMARY, SECONDARY);
  if (level < 0) return sounds;
  if (isStressed(sounds)) return level >= 1 && !sounds.includes(PRIMARY) ? sounds.replaceAll(SECONDARY, PRIMARY) : sounds;
  return hasVowel(sounds) ? settle((level > 1 ? PRIMARY : SECONDARY) + sounds) : sounds;
}

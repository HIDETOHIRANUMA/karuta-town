import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { claps, inTheKey } from '../claps';
import { EnglishLexicon } from '../english-lexicon';
import { KNOWN_NAMES } from '../english-names';
import { respelled } from '../respelled';
import { plainly, respelling } from '../respelling';
import { WordFile } from '../word-file';

describe('a name typed in one piece', () => {
  it.each([
    ['wadeena', 'wa dee na'], ['anamosa', 'a na mo sa'], ['patrick', 'pat rick'], ['orlondo', 'or lon do'], ['otronto', 'o tron to'],
    ['howston', 'hows ton'], ['strooble', 'stroo bul'], ['kanoke', 'ka noke'], ['maringo', 'ma ring go'], ['kissimmee', 'kis sim mee'],
    ['mahaska', 'ma has ka'], ['albeeuh', 'al bee uh'], ['byoona', 'byoo na'], ['thames', 'thames'],
  ])('%s is clapped %s', (word, parts) => {
    expect(claps(word).join(' ')).toBe(parts);
  });
  it('says a vowel in full on the beat and slightly beside it', () => {
    expect(inTheKey(['de', 'ko', 'ra'], 1).join('-')).toBe('duh-kor-ruh');
  });
});

// These read the downloaded dictionaries (npm run voice:fetch).
const model = path.join(process.cwd(), 'voice-model');
describe.skipIf(!existsSync(path.join(model, 'ready')))('what a town types for a name', () => {
  const lexicon = existsSync(path.join(model, 'ready')) ? new EnglishLexicon(new WordFile(path.join(model, 'en-words.tsv'))) : (null as unknown as EnglishLexicon);
  const says = (surface: string, reading: string) => respelling(respelled(reading, surface, lexicon), lexicon);

  it.each(['HOW-stuhn', 'HOW-ston', 'How stun', 'how ston', 'house-ton', 'HOWS-ton', 'howston', 'Howstun', 'HOWSTON', 'HOUston', 'HOWston', 'how-sten', 'HOW-stn'])('Houston, as "%s", is HOW-stuhn', (reading) => {
    expect(says('Houston', reading)).toBe('HOW-stuhn');
  });

  it.each([
    // the loud part in capitals, or left to the name's own shape
    ['Nevada', 'ne-VAY-da', 'nuh-VAY-duh'], ['Wadena', 'wahDEEnuh', 'wah-DEE-nuh'], ['Calais', 'cal us', 'KAL-uhs'], ['Tripoli', 'trih po luh', 'trih-POH-luh'], ['Madrid', 'mad rid', 'MAD-rid'],
    ['Louisville', 'loo ee ville', 'LOO-ee-vil'], ['Sunbury', 'sun berry', 'SUHN-bair-ee'], ['Mississippi', 'MISS-iss-IPP-ee', 'mis-ih-SIP-ee'], ['Andover', 'AN-DOH-ver', 'AN-doh-ver'], ['Cherokee', 'CHAIR-OH-kee', 'CHAIR-oh-kee'], ['Pawhuska', 'PAW-HUHS-kuh', 'paw-HUHS-kuh'], ['Hanlontown', 'HAN-luhn-TOWN', 'HAN-luhn-town'],
    // letters that can be read in two ways
    ['Worcester', 'WUSS-ter', 'WUUS-ter'], ['Worcester', 'wooster', 'WUUS-ter'], ['Athens', 'AY-thens', 'AY-thenz'], ['Dubuque', 'duh-BYOOK', 'duh-BYOOK'], ['Toledo', 'tolido', 'tuh-LEE-doh'], ['Massillon', 'MASS-ih-lon', 'MAS-ih-luhn'],
    ['Michigan', 'MISH-i-gun', 'MISH-ih-guhn'], ['Colfax', 'colefax', 'KOHL-faks'], ['Delhi', 'DEL-high', 'DEL-hye'], ['Milan', 'MY-lun', 'MY-luhn'], ['Dallas', 'DAL-us', 'DAL-uhs'],
    ['Dubuque', 'da-BUKE', 'duh-BYOOK'], ['Holstein', 'HOL-steen', 'HOHL-steen'], ['Lineville', 'lineville', 'LYNE-vil'], ['Kimballton', 'kimbleton', 'KIM-buhl-tuhn'], ['Owasa', 'owahsa', 'oh-WAH-suh'],
    ['Rowley', 'ROW-lee', 'ROU-lee'], ['Roanoke', 'row uh NOKE', 'roh-uh-NOHK'], ['Akron', 'A-krun', 'AK-ruhn'], ['Prescott', 'PRES-kut', 'PRES-kuht'], ['Grafton', 'GRAf-tuhn', 'GRAF-tuhn'],
    // two words on the card
    ['San Rafael', 'san ruh fell', 'san ruh-FEL'], ['El Cajon', 'el ka hone', 'el kuh-HOHN'], ['Des Moines', 'demoyn', 'duh-MOYN'], ['Des Moines', 'duh moyn', 'duh moyn'], ['Arkansas City', 'ar kansas city', 'ar-KAN-zuhs SIT-ee'], ['Lake Orion', 'lake OR ee un', 'layk OR-ee-uhn'],
  ])('%s, as "%s", is %s', (surface, reading, said) => {
    expect(says(surface, reading)).toBe(said);
  });

  it('reads back what the app itself shows', () => {
    for (const { surface, reading } of KNOWN_NAMES) {
      const sounds = respelled(reading, surface, lexicon);
      expect([surface, plainly(respelled(respelling(sounds, lexicon), surface, lexicon))]).toEqual([surface, plainly(sounds)]);
    }
  });
  it.each([['Brice', 'bryce'], ['Einstein', 'EYEN-styne'], ['Cairo', 'KY-roh'], ['Mansfield', 'MANSS-feeld'], ['Joan', 'joan']])('shows %s as %s', (name, shown) => {
    expect(respelling(lexicon.say(name)!, lexicon)).toBe(shown);
  });
  it('is quick, whatever is typed', () => {
    const start = performance.now();
    respelled('a b c d e f g h i j k l m n o p q r s t u v w x', 'a b c d e f g h i j k l', lexicon);
    expect(performance.now() - start).toBeLessThan(500);
  });
});

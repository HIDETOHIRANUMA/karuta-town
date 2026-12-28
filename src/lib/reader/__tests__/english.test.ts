import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ReadingEntry } from '../../reading-book';
import { record, soundsLike, speechFor } from '../index';
import { numberWords } from '../english-numbers';

describe('numbers on an English card', () => {
  it.each([['1947', 'nineteen forty-seven'], ['1,204', 'one thousand two hundred and four'], ['3rd', 'third'], ['42', 'forty-two'], ['1905', 'nineteen oh five']])('%s is %s', (written, said) => {
    expect(numberWords(written)).toBe(said);
  });
});

// These read the downloaded dictionaries and the voice itself (npm run voice:fetch).
describe.skipIf(!existsSync(path.join(process.cwd(), 'voice-model', 'ready')))('an English card', () => {
  const speech = (text: string, readings: ReadingEntry[] = []) => speechFor({ text, readings, lang: 'en' });
  const says = (text: string, word: string, readings: ReadingEntry[] = []) => {
    const all = speech(text, readings);
    const found = all.words.find((w) => text.slice(w.start, w.end) === word)!;
    return `${soundsLike(all, found, 'en')}${found.taught ? '*' : ''}${found.guess ? '?' : ''}`;
  };

  it('reads a name the way the dictionary does, until the town says otherwise', () => {
    const card = 'Houston Street at dawn / the bakery’s lights come on';
    expect(says(card, 'Houston')).toBe('HYOO-stuhn');
    expect(says(card, 'Houston', [{ surface: 'Houston', reading: 'How stun' }])).toBe('HOW-stuhn*');
    // What the page shows can be typed back as it stands.
    expect(says(card, 'Houston', [{ surface: 'Houston', reading: 'HOW-stuhn' }])).toBe('HOW-stuhn*');
  });
  it('guesses at names no dictionary has, and says so', () => {
    expect(says('Skaneateles in June', 'Skaneateles')).toMatch(/\?$/);
    expect(says('Skaneateles in June', 'June')).not.toMatch(/\?$/);
  });
  it('keeps a taught name when it owns something, and asks about the name alone', () => {
    const card = 'Houston’s lights, Houston-area rain, Houstonia';
    const s = speech(card, [{ surface: 'Houston', reading: 'HOW-stuhn' }]);
    expect(s.words.filter((w) => w.taught).map((w) => `${card.slice(w.start, w.end)} ${soundsLike(s, w, 'en')}`)).toEqual(['Houston’s HOW-stuhnz', 'Houston HOW-stuhn']);
    const owner = s.words[0];
    expect(card.slice(owner.start, owner.stem!.end)).toBe('Houston');
    expect(soundsLike(s, { ...owner, to: owner.stem!.to }, 'en')).toBe('HOW-stuhn');
    expect(speech("it's the baker's").words.map((w) => !!w.stem)).toEqual([false, false, true]);
  });
  it.each([
    ['the wind winds the flag', 'wind', 'wind'], ['the wind winds the flag', 'winds', 'wyndz'], ['the creek winds through town', 'winds', 'wyndz'], ['north wind that smells of snow', 'wind', 'wind'],
    ['we live above the shop', 'live', 'liv'], ['we dance to live music', 'live', 'lyve'], ['she lives alone', 'lives', 'livz'], ['the lives we led', 'lives', 'lyvz'],
    ['shops close at five', 'close', 'klohz'], ['a close race', 'close', 'klohs'], ['Close the gate', 'Close', 'klohz'], ['close to home', 'close', 'klohs'],
    ['Grandpa read the tide table', 'read', 'red'], ['kids read to dogs', 'read', 'reed'], ['a tear in the sail', 'tear', 'tair'], ['a tear in her eye', 'tear', 'teer'],
    ['the bass drum is loud', 'bass', 'bays'], ['bass jump on the lake', 'bass', 'bas'], ['the tugboat’s bow', 'bow', 'bou'], ['a red bow', 'bow', 'boh'],
    ['a lead pipe', 'lead', 'led'], ['we lead the parade', 'lead', 'leed'], ['the road wound up the hill', 'wound', 'wownd'], ['two does by the creek', 'does', 'dohz'],
    ['fresh produce', 'produce', 'PROH-doos'], ['farmers produce corn', 'produce', 'pruh-DOOS'], ['everyone objects', 'objects', 'uhb-JEKTS'], ['old objects', 'objects', 'AHB-juhkts'],
    ['from past to present', 'present', 'PREZ-uhnt'], ['we present the prize', 'present', 'pree-ZENT'], ['from house to house', 'house', 'howss'], ['the brick house my father built', 'house', 'howss'],
  ])('%s: %s is %s', (card, word, said) => {
    expect(says(card, word)).toBe(said);
  });
  it.each([
    ['the AWS team', 'AWS', 'ay-duhb-uhl-yoo-ES'], ['my library ID', 'ID', 'eye-DEE'], ['two lost IDs', 'IDs', 'eye-DEEZ'], ['the YMCA pool', 'YMCA', 'wy-em-see-AY'], ['she has a PhD', 'PhD', 'pee-aych-DEE'],
    ['the POW memorial', 'POW', 'pee-oh-DUHB-uhl-yoo'], ['POW! goes the drum', 'POW', 'pow'], ['we moved from LA', 'LA', 'el-AY'], ['fa la la', 'la', 'lah'], ['come in, ME too', 'ME', 'mee'], ['NASA came to school', 'NASA', 'NAS-uh'],
  ])('%s: the short form %s is %s', (card, word, said) => {
    expect(says(card, word)).toBe(said);
  });
  it.each([
    ['St. Paul on Main St.', 'Saint Paul on Main Street.'], ['Main St parade', 'Main Street parade'], ['Mount St. Helens', 'Mount Saint Helens'],
    ['Dr. Lee on Maple Dr.', 'Doctor Lee on Maple Drive.'], ['Rte. 66 at 5th Ave', 'Route sixty-six at fifth Avenue'], ['#7 is 5 ft. tall', 'number seven is five feet tall'],
    ['2½ miles, ½ a pie, 1/2 mile', 'two and a half miles, half a pie, one half mile'], ['50¢, 72°F, a 2x4', 'fifty cents, seventy-two degrees, a two by four'],
    ['Nov. 19 in the rain', 'November nineteenth in the rain'], ['Sat. morning market', 'Saturday morning market'], ['July 4 on the lake', 'July fourth on the lake'], ['May 1947', 'May nineteen forty-seven'],
    ['Highway 101 in fog', 'Highway one oh one in fog'], ['Bus 204 is late', 'Bus two oh four is late'], ['Route 66 at dusk', 'Route sixty-six at dusk'], 
    ['Gary, IN and Salem, OR', 'Gary, Indiana and Salem, Oregon'], ['World War II', 'World War Two'], ['Queen Elizabeth II', 'Queen Elizabeth the second'], ['RAIN ON THE HILL', 'rain on the hill'],
  ])('%s is read as %s', (written, inFull) => {
    expect(speech(written).sounds).toBe(speech(inFull).sounds);
  });
  it('knows the names everybody agrees on, with or without their accents', () => {
    expect(says('Des Moines in June', 'Des Moines')).toBe('duh moyn');
    expect(says('a piñata in the elm', 'piñata')).toBe(says('a pinata in the elm', 'pinata'));
    expect(says('Hilo in the rain', 'Hilo', [{ surface: 'Hilo', reading: 'HY-loh' }])).toBe('HY-loh*');
  });
  it('says a name nobody taught it the same way when it owns something', () => {
    for (const name of ['Zanesville', 'Okafor', 'Zelienople', 'Smithville']) {
      const card = `${name}’s bridge`;
      const alone = says(`${name} wakes`, name).replace('?', '');
      expect(says(card, `${name}’s`).replace(/z\??$/i, '')).toBe(alone);
    }
  });
  it.each([
    ['The incline / climbs Mt. Washington', 'incline', 'IN-klyne'], ['tours of the mill', 'tours', 'toorz'], ['Boise in the snow', 'Boise', 'BOY-see'],
    ['Up the hill / incline up Mt. Washington', 'incline', 'IN-klyne'], ['a saguaro at dusk', 'saguaro', 'suh-WAHR-oh'], ['MoonPies fly', 'MoonPies', 'MOON-pyze'],
  ])('%s: %s is %s', (card, word, said) => {
    expect(says(card, word)).toBe(said);
  });
  it('hears a spelling the way it was meant', () => {
    const heard = (reading: string) => says('Turku in snow', 'Turku', [{ surface: 'Turku', reading }]);
    expect(heard('TUR-koo')).toBe('TUR-koo*');
    expect(heard('TOOR-koo')).toBe('TOOR-koo*');
  });
  it('rests where the verse breaks and never says "slash"', () => {
    const s = speech('Maple leaves come down / on the stalls');
    expect(s.lineBreaks).toHaveLength(1);
    expect(s.sounds[s.lineBreaks[0]]).toBe(',');
    expect(s.words).toHaveLength(7);
  });

  it('is voiced with the time of every word', async () => {
    const s = speech('Bells at noon / ring over the square');
    const clip = await record(s, { lang: 'en', voice: 'martha', pace: 'normal' });
    expect(clip.audio.length).toBeGreaterThan(8000);
    expect(clip.audio[0]).toBe(0xff);
    const times = s.words.map((w) => clip.startsMs[w.from]);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(times.at(-1)).toBeLessThan(clip.durationMs);
    // The rest between the lines is a real one.
    expect(times[3] - times[2]).toBeGreaterThan(600);
  });
});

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
  it('tells a verb from a noun, a saint from a street, and capitals from abbreviations', () => {
    expect(says('the wind winds the flag', 'wind')).toBe('wind');
    expect(says('the wind winds the flag', 'winds')).toBe('wyndz');
    expect(speech('St. Paul on Main St.').sounds).toBe(speech('Saint Paul on Main Street.').sounds);
    expect(speech('RAIN ON THE HILL').sounds).toBe(speech('rain on the hill').sounds);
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

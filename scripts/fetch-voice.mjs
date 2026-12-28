// Downloads the reader's voice: two small open speech models, their voices, and the
// dictionaries that turn words into sounds. Every file is pinned to one version and checked
// against its SHA-256. Runs before the dev server and before a build (npm run voice:fetch),
// and does nothing when voice-model/ is already complete.

import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';

const OUT = path.join(process.cwd(), 'voice-model');
/** Bump when the files this script writes change shape. */
const LAYOUT = 1;

const NANO = 'https://huggingface.co/KittenML/kitten-tts-2-nano/resolve/0843ae614780b04e4260c91b601e374c4b81250d';
const MINI = 'https://huggingface.co/KittenML/kitten-tts-2-mini/resolve/8e89ae2a718ee4bb893c67d67657e520e6112faf';

const SOURCES = {
  // Kitten TTS 2 by KittenML, Apache-2.0: "nano" reads English, "mini" reads Japanese.
  english: [`${NANO}/kitten_tts_2_nano_en.onnx`, '3a63a18b3f5cb1dbd99d7f53cb60fdb995e23a21e98d21f9f32d378668dab98e'],
  englishVoices: [`${NANO}/voices_en.npz`, '8dd673489b0130f23dd32d8c8b7cd49cf454cad029eaa6f0cd8c0f386c374e3e'],
  japanese: [`${MINI}/kitten_tts_2_mini.onnx`, 'fa821c1cdd8f7fbfdbd5d1cae0a767673871d62696b85af7db059a9bd26b42d2'],
  japaneseVoices: [`${MINI}/voices_ja.npz`, '17293773d30660c39120541586451aa66c0a8e8b58590e38381e22dc1bf6d271'],
  symbols: [`${MINI}/vocab.json`, 'b007200ac2a7973ac25c509f8346815076b9d9f33758cb0bfe4de99e2f58f851'],
  // CMUdict (BSD) in the models' alphabet, and a small network that guesses unknown words (Apache-2.0).
  cmudict: [`${MINI}/g2p/cmu_misaki_us.json`, 'ae564e1a76df3501058a5ec99d135d016759c9475042fb6c3811374daee1ef04'],
  spelling: [`${MINI}/g2p/g2p_bart_en_us/model.safetensors`, 'dc4a02e62d4fcb4bb4097ecf00db89b8e1a12a549a52ab6adfbba220b80a55c5'],
  // misaki by hexgrad, Apache-2.0: the English dictionaries and the Japanese word list.
  misaki: [
    'https://files.pythonhosted.org/packages/82/ec/0ee4110ddb54278b8f21c40a140370ae8f687036c4edf578316602697c56/misaki-0.9.4-py3-none-any.whl',
    '90e2eeb169786c014c429e5058d2ea6bcd02d651f2a24450ba6c9ffc0f8da15a',
  ],
};

const EN_VOICES = ['martha', 'iris', 'edith', 'vincent', 'danny'];
const JA_VOICES = ['aoi', 'yuki', 'haruto'];

async function download([url, sha256]) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const bytes = Buffer.from(await res.arrayBuffer());
      const got = createHash('sha256').update(bytes).digest('hex');
      if (got !== sha256) throw new Error(`checksum ${got}`);
      console.log(`  ${path.basename(url)}  ${(bytes.length / 1e6).toFixed(1)} MB`);
      return bytes;
    } catch (e) {
      if (attempt === 4) throw new Error(`${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, attempt * 1500));
    }
  }
}

/** The files of a zip archive (a Python wheel and NumPy's .npz are both zips). */
function* unzip(zip) {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let at = zip.readUInt32LE(end + 16);
  for (let i = zip.readUInt16LE(end + 10); i > 0; i--) {
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const local = zip.readUInt32LE(at + 42);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const body = zip.subarray(start, start + size);
    yield [zip.toString('utf8', at + 46, at + 46 + nameLength), () => (method === 8 ? inflateRawSync(body) : Buffer.from(body))];
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
}

/** One voice of a pack as bare float32: 510 rows of 256, one row per length of the text. */
function voiceTable(npy, name) {
  const header = npy.readUInt16LE(8);
  const about = npy.toString('latin1', 10, 10 + header);
  if (!about.includes("'<f4'") || !about.includes('(510, 256)')) throw new Error(`voice ${name}: ${about}`);
  return npy.subarray(10 + header);
}

const byBytes = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));

/**
 * One line per word, sorted by bytes so the reader can search the file without parsing it:
 *   word TAB source TAB phonemes
 * The hand-checked dictionary (g) wins over the larger one (s), and both over CMUdict (c).
 * A word said differently by its role lists them: "live g DEFAULT=lˈIv|VERB=lˈɪv".
 */
function wordFile(gold, silver, cmu) {
  const words = new Map();
  const add = (source, entries) => {
    for (const [word, said] of Object.entries(entries)) {
      if (!word || words.has(word) || /[\t\n]/.test(word)) continue;
      const sounds = typeof said === 'string' ? said : Object.entries(said).map(([role, ps]) => `${role}=${ps ?? ''}`).join('|');
      words.set(word, `${word}\t${source}\t${sounds}`);
    }
  };
  add('g', gold);
  add('s', silver);
  add('c', cmu);
  return [...words.keys()].sort(byBytes).map((w) => words.get(w)).join('\n') + '\n';
}

const stamp = createHash('sha256').update(JSON.stringify([LAYOUT, SOURCES, EN_VOICES, JA_VOICES])).digest('hex');
if ((await readFile(path.join(OUT, 'ready'), 'utf8').catch(() => '')) === stamp) {
  console.log('voice-model/ is ready');
} else {
  console.log('Fetching the voice (about 120 MB, once)…');
  await rm(OUT, { recursive: true, force: true });
  await mkdir(path.join(OUT, 'voices'), { recursive: true });
  const names = Object.keys(SOURCES);
  const files = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await download(SOURCES[n])])));

  await writeFile(path.join(OUT, 'en.onnx'), files.english);
  await writeFile(path.join(OUT, 'ja.onnx'), files.japanese);
  await writeFile(path.join(OUT, 'symbols.json'), files.symbols);
  await writeFile(path.join(OUT, 'spelling.safetensors'), files.spelling);
  for (const [lang, pack, wanted] of [['en', files.englishVoices, EN_VOICES], ['ja', files.japaneseVoices, JA_VOICES]]) {
    const inPack = new Map(unzip(pack));
    for (const name of wanted) await writeFile(path.join(OUT, 'voices', `${lang}-${name}.f32`), voiceTable(inPack.get(`${name}.npy`)(), name));
  }

  const wheel = new Map(unzip(files.misaki));
  const data = (name) => wheel.get(`misaki/data/${name}`)().toString('utf8');
  await writeFile(path.join(OUT, 'en-words.tsv'), wordFile(JSON.parse(data('us_gold.json')), JSON.parse(data('us_silver.json')), JSON.parse(files.cmudict.toString('utf8'))));
  const jaWords = new Set(data('ja_words.txt').split('\n').map((w) => w.trim()).filter(Boolean));
  await writeFile(path.join(OUT, 'ja-words.txt'), [...jaWords].sort(byBytes).join('\n') + '\n');
  await writeFile(path.join(OUT, 'ready'), stamp);
  console.log('voice-model/ is ready');
}

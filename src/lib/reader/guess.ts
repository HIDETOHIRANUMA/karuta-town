// A guess at a word no dictionary lists. This is the forward pass of a very small network
// (PeterReid/graphemes_to_phonemes_en_us, Apache-2.0: one encoder and one decoder layer,
// 0.75 million weights) that spells a word out in sounds, one symbol at a time.
// The app marks such words on the card, because a guess is where a town's own names go wrong.

import { readFileSync } from 'node:fs';

const GRAPHEMES = "____AIOWYbdfhijklmnpstuvwz'-.BCDEFGHJKLMNPQRSTUVXZacegoqrxy";
const PHONEMES = '____AIOWYbdfhijklmnpstuvwzæðŋɑɔəɛɜɡɪɹɾʃʊʌʒʔʤʧˈˌθᵊᵻ';
const START = 1;
const END = 2;
const SIZE = 128;
const LONGEST = 62;

/** Row vectors laid end to end, SIZE numbers each. */
type Rows = Float32Array;

export class Guesser {
  private readonly weights = new Map<string, Float32Array>();
  private readonly letterIds = new Map([...GRAPHEMES].map((c, i) => [c, i]));

  constructor(path: string) {
    // The .safetensors layout: a JSON header with byte ranges, then the numbers.
    const file = readFileSync(path);
    const headerLength = Number(file.readBigUInt64LE(0));
    const header = JSON.parse(file.toString('utf8', 8, 8 + headerLength)) as Record<string, { data_offsets?: [number, number] }>;
    for (const [name, { data_offsets: range }] of Object.entries(header)) {
      if (!range) continue;
      const bytes = file.subarray(8 + headerLength + range[0], 8 + headerLength + range[1]);
      this.weights.set(name.replace(/^model\./, ''), new Float32Array(new Uint8Array(bytes).buffer));
    }
  }

  private get(name: string): Float32Array {
    const w = this.weights.get(name);
    if (!w) throw new Error(`no weights: ${name}`);
    return w;
  }

  private embed(ids: number[], part: string): Rows {
    const shared = this.get('shared.weight');
    // BART's learned positions start at row 2.
    const positions = this.get(`${part}.embed_positions.weight`);
    const out = new Float32Array(ids.length * SIZE);
    ids.forEach((id, row) => {
      for (let k = 0; k < SIZE; k++) out[row * SIZE + k] = shared[id * SIZE + k] + positions[(row + 2) * SIZE + k];
    });
    return this.normalize(out, `${part}.layernorm_embedding`);
  }

  private normalize(rows: Rows, name: string): Rows {
    const scale = this.get(`${name}.weight`);
    const shift = this.get(`${name}.bias`);
    const out = new Float32Array(rows.length);
    for (let at = 0; at < rows.length; at += SIZE) {
      let mean = 0;
      for (let k = 0; k < SIZE; k++) mean += rows[at + k] / SIZE;
      let variance = 0;
      for (let k = 0; k < SIZE; k++) variance += (rows[at + k] - mean) ** 2 / SIZE;
      const spread = Math.sqrt(variance + 1e-5);
      for (let k = 0; k < SIZE; k++) out[at + k] = ((rows[at + k] - mean) / spread) * scale[k] + shift[k];
    }
    return out;
  }

  private linear(rows: Rows, name: string): Rows {
    const weight = this.get(`${name}.weight`);
    const bias = this.get(`${name}.bias`);
    const inputs = weight.length / bias.length;
    const count = rows.length / inputs;
    const out = new Float32Array(count * bias.length);
    for (let r = 0; r < count; r++) {
      for (let o = 0; o < bias.length; o++) {
        let sum = bias[o];
        for (let i = 0; i < inputs; i++) sum += rows[r * inputs + i] * weight[o * inputs + i];
        out[r * bias.length + o] = sum;
      }
    }
    return out;
  }

  /** One-headed attention. `causal` stops a sound from looking at the sounds after it. */
  private attend(from: Rows, to: Rows, name: string, causal: boolean): Rows {
    const query = this.linear(from, `${name}.q_proj`);
    const key = this.linear(to, `${name}.k_proj`);
    const value = this.linear(to, `${name}.v_proj`);
    const out = new Float32Array(from.length);
    const [rows, columns] = [from.length / SIZE, to.length / SIZE];
    for (let r = 0; r < rows; r++) {
      const reach = causal ? r + 1 : columns;
      const scores = Array.from({ length: reach }, (_, c) => {
        let dot = 0;
        for (let k = 0; k < SIZE; k++) dot += query[r * SIZE + k] * key[c * SIZE + k];
        return dot / Math.sqrt(SIZE);
      });
      const top = Math.max(...scores);
      const shares = scores.map((s) => Math.exp(s - top));
      const total = shares.reduce((a, b) => a + b, 0);
      shares.forEach((share, c) => {
        for (let k = 0; k < SIZE; k++) out[r * SIZE + k] += (share / total) * value[c * SIZE + k];
      });
    }
    return this.linear(out, `${name}.out_proj`);
  }

  private add(a: Rows, b: Rows): Rows {
    return a.map((v, i) => v + b[i]);
  }

  private feedForward(rows: Rows, name: string): Rows {
    const wide = this.linear(rows, `${name}.fc1`).map(gelu);
    return this.normalize(this.add(rows, this.linear(wide, `${name}.fc2`)), `${name}.final_layer_norm`);
  }

  guess(word: string): string {
    const letters = [...word.normalize('NFKD')].flatMap((c) => this.letterIds.get(c) ?? []).slice(0, LONGEST);
    if (!letters.length) return '';
    let read = this.embed([START, ...letters, END], 'encoder');
    read = this.normalize(this.add(read, this.attend(read, read, 'encoder.layers.0.self_attn', false)), 'encoder.layers.0.self_attn_layer_norm');
    read = this.feedForward(read, 'encoder.layers.0');

    const shared = this.get('shared.weight');
    const bias = this.get('final_logits_bias');
    const said = [START];
    while (said.length < LONGEST) {
      let rows = this.embed(said, 'decoder');
      rows = this.normalize(this.add(rows, this.attend(rows, rows, 'decoder.layers.0.self_attn', true)), 'decoder.layers.0.self_attn_layer_norm');
      rows = this.normalize(this.add(rows, this.attend(rows, read, 'decoder.layers.0.encoder_attn', false)), 'decoder.layers.0.encoder_attn_layer_norm');
      rows = this.feedForward(rows, 'decoder.layers.0');
      const last = rows.subarray(rows.length - SIZE);
      let best = END;
      let bestScore = -Infinity;
      for (let id = 0; id < bias.length; id++) {
        let score = bias[id];
        for (let k = 0; k < SIZE; k++) score += last[k] * shared[id * SIZE + k];
        if (score > bestScore) [best, bestScore] = [id, score];
      }
      if (best === END) break;
      said.push(best);
    }
    return said.slice(1).map((id) => (id > 3 ? (PHONEMES[id] ?? '') : '')).join('');
  }
}

/** Exact GELU, with the error function from Abramowitz and Stegun 7.1.26. */
function gelu(x: number): number {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return 0.5 * x * (1 + (x < 0 ? -erf : erf));
}

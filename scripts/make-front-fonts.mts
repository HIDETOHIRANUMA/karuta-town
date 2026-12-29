// Cuts the Japanese fonts of the front pages down to the letters they show (src/app/front-fonts/letters.ts).
//
//   npm run front:fonts
//
// Google Fonts does the cutting. Each weight becomes two files: the letters either language needs,
// and those only the Japanese pages add. The style sheet says which letters are in which file, and
// a test compares it with the texts. Both fonts are under the SIL Open Font License (OFL.txt).

import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { frontLetters } from '@/app/front-fonts/letters';

const OUT = path.join(process.cwd(), 'src', 'app', 'front-fonts');
const FONTS = [
  // The stand-in keeps every line where it is until the font has come. It has the measures next/font gives
  // it in the app; Linux and Android name their own fonts of that width.
  { name: 'Shippori Mincho B1', file: 'mincho', variable: '--font-mincho', weights: [500, 700, 800], standIn: "src: local('Times New Roman'), local('Liberation Serif'); ascent-override: 98.59%; descent-override: 24.48%; line-gap-override: 0%; size-adjust: 117.66%;" },
  { name: 'Zen Kaku Gothic New', file: 'gothic', variable: '--font-zen-kaku', weights: [400, 500, 700], standIn: "src: local('Arial'), local('Liberation Sans'), local('Roboto'); ascent-override: 117%; descent-override: 29.05%; line-gap-override: 0%; size-adjust: 99.15%;" },
];
/** Google sends woff2 only to a browser that says it can read it. */
const BROWSER = { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36' };

async function ask(url: string): Promise<Response> {
  const res = await fetch(url, { headers: BROWSER });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res;
}

function unicodeRange(letters: string[]): string {
  const codes = letters.map((c) => c.codePointAt(0)!).sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (const code of codes) {
    const last = runs.at(-1);
    if (last && code === last[1] + 1) last[1] = code;
    else runs.push([code, code]);
  }
  const hex = (n: number) => n.toString(16).toUpperCase();
  return runs.map(([a, z]) => (a === z ? `U+${hex(a)}` : `U+${hex(a)}-${hex(z)}`)).join(', ');
}

await mkdir(OUT, { recursive: true });
for (const old of await readdir(OUT)) if (old.endsWith('.woff2')) await rm(path.join(OUT, old));

const sets = frontLetters();
const rules = ['/* Made by npm run front:fonts. Which letters: letters.ts. */'];
let total = 0;
for (const { name, file, variable, weights, standIn } of FONTS) {
  for (const weight of weights) {
    for (const [part, letters] of Object.entries(sets)) {
      const css = await (await ask(`https://fonts.googleapis.com/css2?family=${name.replaceAll(' ', '+')}:wght@${weight}&text=${encodeURIComponent(letters.join(''))}`)).text();
      const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\) format\('woff2'\)/g)];
      if (urls.length !== 1) throw new Error(`${name} ${weight}: expected one file, got ${urls.length}`);
      const bytes = new Uint8Array(await (await ask(urls[0][1])).arrayBuffer());
      const woff2 = `${file}-${weight}-${part}.woff2`;
      await writeFile(path.join(OUT, woff2), bytes);
      total += bytes.length;
      console.log(woff2.padEnd(24), letters.length, 'letters', Math.round(bytes.length / 1024), 'KB');
      rules.push(`@font-face {\n  font-family: '${name}';\n  font-weight: ${weight};\n  font-display: swap;\n  src: url('./${woff2}') format('woff2');\n  unicode-range: ${unicodeRange(letters)};\n}`);
    }
  }
  rules.push(`@font-face {\n  font-family: '${name} Fallback';\n  ${standIn.replaceAll('; ', ';\n  ')}\n}`);
  rules.push(`:root {\n  ${variable}: '${name}', '${name} Fallback';\n}`);
}
await writeFile(path.join(OUT, 'front-fonts.css'), `${rules.join('\n\n')}\n`);
console.log('together', Math.round(total / 1024), 'KB');

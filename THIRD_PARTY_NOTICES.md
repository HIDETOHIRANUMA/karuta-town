# Third-party notices

Karuta Town is MIT-licensed. It stands on the work below. Nothing here is copied into this
repository, except where the table says so: npm installs the packages, and
[`scripts/fetch-voice.mjs`](scripts/fetch-voice.mjs) downloads the voice and the dictionaries, each
file pinned to one version and checked against its SHA-256.

## The voice

| Part | By | Licence | Used for |
|---|---|---|---|
| [Kitten TTS 2 nano](https://huggingface.co/KittenML/kitten-tts-2-nano) | KittenML | Apache-2.0 | The English voice (17 MB) |
| [Kitten TTS 2 mini](https://huggingface.co/KittenML/kitten-tts-2-mini) | KittenML | Apache-2.0 | The Japanese voice (83 MB), and the small network that guesses how an unknown English word is said |
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) | Microsoft | MIT | Running both models on the server's processor |
| [wasm-media-encoders](https://github.com/arseneyr/wasm-media-encoders) | arseneyr | MIT; it contains [LAME](https://lame.sourceforge.io/), LGPL | Writing the clip as an MP3 |

## The dictionaries

| Part | By | Licence | Used for |
|---|---|---|---|
| [misaki](https://github.com/hexgrad/misaki) | hexgrad | Apache-2.0 | English dictionaries and the Japanese word list. The rules for turning them into sounds in [`src/lib/reader/`](src/lib/reader/) follow misaki's and are rewritten in TypeScript |
| [CMU Pronouncing Dictionary](http://www.speech.cs.cmu.edu/cgi-bin/cmudict) | Carnegie Mellon University | BSD-style | English words misaki does not list |
| [cutlet](https://github.com/polm/cutlet) | Paul O'Leary McCann | MIT | The table from kana to sounds, copied into [`kana-sounds.ts`](src/lib/reader/kana-sounds.ts) as misaki adapted it |
| [lindera](https://github.com/lindera/lindera) | The lindera authors | MIT | Cutting Japanese into words |
| [IPADIC](https://github.com/lindera/lindera/tree/main/lindera-ipadic) | Nara Institute of Science and Technology, ICOT | IPADIC licence | Japanese words and their readings, inside lindera's package |

## The app

| Part | By | Licence |
|---|---|---|
| [Next.js](https://github.com/vercel/next.js), [React](https://github.com/facebook/react) | Vercel; Meta | MIT |
| [@aws-amplifygen3 client packages](https://www.npmjs.com/search?q=%40aws-amplifygen3), [AWS SDK for JavaScript](https://github.com/aws/aws-sdk-js-v3) | Amazon Web Services | Apache-2.0 |
| [qrcode](https://github.com/soldair/node-qrcode) | Ryan Day | MIT |

## Type and pictures

| Part | By | Licence |
|---|---|---|
| Fraunces, Shippori Mincho B1, Zen Kaku Gothic New, Klee One | Their authors, through Google Fonts. Two of them, cut down to the letters of the front pages, are in [`src/app/front-fonts`](src/app/front-fonts) with [their licence](src/app/front-fonts/OFL.txt) | SIL Open Font License 1.1 |
| *Young Women Playing Poem Cards*, Suzuki Harunobu, c. 1766/67 (on the front page) | [The Art Institute of Chicago](https://www.artic.edu/artworks/90463) | CC0 |

## Licence text for the copied table

The kana table in [`src/lib/reader/kana-sounds.ts`](src/lib/reader/kana-sounds.ts) comes from cutlet:

> MIT License
>
> Copyright (c) 2020 Paul O'Leary McCann
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
> associated documentation files (the "Software"), to deal in the Software without restriction,
> including without limitation the rights to use, copy, modify, merge, publish, distribute,
> sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or
> substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
> NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
> NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
> DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT
> OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

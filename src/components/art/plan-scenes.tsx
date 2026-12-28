// Six more paper-cut pictures, for the cards of the lesson plan (content/plan.ts).

import type { ReactElement, ReactNode } from 'react';
import { Bird, C, Layer, Scene, Walker, hill } from './kit';

/** A sleeve and a flat hand, cut from one sheet, reaching towards (0, 0) from below. */
function PaperHand({ x, y, turn, s = 1, fill, sleeve }: { x: number; y: number; turn: number; s?: number; fill: string; sleeve: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <rect x="-27" y="112" width="54" height="80" fill={fill} />
      <path d="M-46 170 L46 170 L58 470 L-58 470 Z" fill={sleeve} />
      <rect x="-42" y="42" width="84" height="84" rx="30" fill={fill} />
      <rect x="-42" y="-14" width="19" height="86" rx="9.5" fill={fill} />
      <rect x="-20.5" y="-30" width="19" height="100" rx="9.5" fill={fill} />
      <rect x="1.5" y="-26" width="19" height="96" rx="9.5" fill={fill} />
      <rect x="23" y="-8" width="19" height="80" rx="9.5" fill={fill} />
      <rect x="30" y="34" width="20" height="78" rx="10" fill={fill} transform="rotate(34 36 104)" />
    </g>
  );
}

/** A picture card seen from above: 92 × 130, with a small picture and its letter's red dot. */
function FloorCard({ x, y, turn = 0, children, edge }: { x: number; y: number; turn?: number; children: ReactNode; edge?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x="-46" y="-65" width="92" height="130" rx="7" fill={edge ?? C.paper} />
      <rect x="-39" y="-58" width="78" height="116" rx="3" fill={C.cream} />
      {children}
      <circle cx="-27" cy="-46" r="8" fill={C.red} />
    </g>
  );
}

const HILL = <path d="M-39 20 Q-10 -8 14 10 T39 2 V58 H-39 Z" fill={C.sage2} />;
const SEA = <path d="M-39 14 q10 -9 20 0 t20 0 t20 0 t18 0 V58 H-39 Z" fill={C.water} />;
const SUN = <circle cx="8" cy="6" r="21" fill={C.gold} />;
const HOUSE = (
  <g>
    <rect x="-20" y="6" width="44" height="34" fill={C.paper} />
    <path d="M-28 8 L2 -20 L32 8 Z" fill={C.slate} />
    <rect x="-4" y="20" width="12" height="20" fill={C.ink2} />
  </g>
);
const TREE = (
  <g>
    <rect x="-4" y="20" width="8" height="28" fill={C.wood} />
    <circle cx="0" cy="6" r="22" fill={C.sage3} />
  </g>
);
const MOON = (
  <g>
    <rect x="-39" y="-58" width="78" height="116" rx="3" fill={C.slate} />
    <circle cx="6" cy="0" r="17" fill={C.glow} />
  </g>
);

/** Lesson 1: cards on the mat, and three hands after the same one. */
function PlayFirst() {
  return (
    <Scene sky={C.creamWarm}>
      <Layer soft>
        <path d="M-20 214 L540 168 V760 H-20 Z" fill={C.leaf} />
        <path d="M-20 214 L540 168 V190 L-20 236 Z" fill={C.sage4} />
      </Layer>
      <g stroke={C.sage2} strokeWidth="2.5" opacity="0.7">
        {[286, 338, 390, 442, 494, 546, 598, 650, 702].map((y) => (
          <path key={y} d={`M-10 ${y} L530 ${y - 44}`} />
        ))}
      </g>
      <Layer>
        <FloorCard x={96} y={330} turn={-9}>{SEA}</FloorCard>
        <FloorCard x={226} y={302} turn={5}>{TREE}</FloorCard>
        <FloorCard x={424} y={284} turn={10}>{MOON}</FloorCard>
        <FloorCard x={92} y={506} turn={7}>{SUN}</FloorCard>
        <FloorCard x={446} y={470} turn={-8}>{HILL}</FloorCard>
      </Layer>
      <Layer>
        <FloorCard x={272} y={456} turn={-3} edge={C.red}>{HOUSE}</FloorCard>
      </Layer>
      <Layer>
        <PaperHand x={262} y={486} turn={4} s={1.02} fill={C.paper} sleeve={C.red} />
      </Layer>
      <Layer>
        <PaperHand x={160} y={592} turn={42} s={0.92} fill={C.ochre} sleeve={C.water} />
        <PaperHand x={400} y={604} turn={-38} s={0.9} fill={C.wood} sleeve={C.gold} />
      </Layer>
    </Scene>
  );
}

/** Lesson 2: a lit window in the evening, and a word that only this house says that way. */
function AskAtHome() {
  return (
    <Scene sky={C.dusk}>
      <Layer>
        <path d={hill([[0, 470], [160, 430], [340, 462], [520, 420]])} fill={C.sage3} />
      </Layer>
      <Layer>
        {/* the house */}
        <path d="M22 388 L262 258 L502 388 L502 412 L22 412 Z" fill={C.slate} />
        <rect x="60" y="410" width="404" height="340" fill={C.stone2} />
      </Layer>
      <Layer soft>
        <rect x="104" y="446" width="316" height="196" rx="4" fill={C.wood} />
        <rect x="116" y="458" width="292" height="172" fill={C.glow} />
      </Layer>
      <g>
        {/* grandmother, her hair in a bun, and a child, over their tea */}
        <circle cx="188" cy="528" r="25" fill={C.ink2} />
        <circle cx="168" cy="500" r="13" fill={C.ink2} />
        <path d="M150 610 Q150 556 190 556 Q230 556 230 610 Z" fill={C.ink2} />
        <circle cx="328" cy="556" r="21" fill={C.redDeep} />
        <path d="M296 610 Q296 580 328 580 Q360 580 360 610 Z" fill={C.redDeep} />
        <rect x="116" y="606" width="292" height="24" fill={C.wood} />
        <path d="M246 588 h26 v12 a8 8 0 0 1 -8 8 h-10 a8 8 0 0 1 -8 -8 Z" fill={C.paper} />
      </g>
      <Layer>
        {/* what she says goes up over the roof */}
        <path d="M206 100 H468 Q488 100 488 120 V268 Q488 288 468 288 H304 L246 352 L258 288 H206 Q186 288 186 268 V120 Q186 100 206 100 Z" fill={C.paper} />
      </Layer>
      <g>
        <rect x="216" y="134" width="150" height="17" rx="8.5" fill={C.stone2} />
        <rect x="380" y="134" width="74" height="17" rx="8.5" fill={C.stone2} />
        <rect x="216" y="172" width="70" height="17" rx="8.5" fill={C.stone2} />
        <rect x="216" y="236" width="190" height="17" rx="8.5" fill={C.stone2} />
      </g>
      <Layer soft>
        <rect x="300" y="162" width="154" height="38" rx="19" fill={C.red} />
        <path d="M324 181 q8 -13 16 0 t16 0 t16 0 t16 0 t16 0 t16 0" stroke={C.paper} strokeWidth="6" fill="none" strokeLinecap="round" />
      </Layer>
      <Layer>
        <path d={hill([[0, 676], [180, 660], [340, 684], [520, 664]])} fill={C.sage4} />
      </Layer>
    </Scene>
  );
}

/** Lessons 3 and 4: the whole class on the road, and one good photo. */
function RoundTheDistrict() {
  return (
    <Scene sky={C.cream}>
      <Layer soft>
        <circle cx="404" cy="140" r="44" fill={C.gold} />
      </Layer>
      <Layer>
        <path d={hill([[0, 330], [170, 268], [330, 312], [520, 250]])} fill={C.sage1} />
      </Layer>
      <Layer soft>
        <Bird x={250} y={170} s={1.5} />
        <Bird x={304} y={204} s={1.1} />
      </Layer>
      <Layer>
        <path d={hill([[0, 424], [150, 384], [320, 420], [520, 372]])} fill={C.sage2} />
        {/* a storehouse and a shrine gate to choose from */}
        <rect x="52" y="330" width="86" height="66" fill={C.paper} />
        <path d="M40 334 L95 296 L150 334 Z" fill={C.slate} />
        <rect x="84" y="358" width="22" height="38" fill={C.ink2} />
        <rect x="398" y="316" width="12" height="76" fill={C.red} />
        <rect x="462" y="316" width="12" height="70" fill={C.red} />
        <path d="M380 306 Q436 318 492 304 V318 Q436 330 380 320 Z" fill={C.red} />
        <rect x="394" y="334" width="84" height="8" fill={C.red} />
      </Layer>
      <Layer>
        <path d={hill([[0, 520], [180, 486], [350, 520], [520, 480]])} fill={C.sage3} />
      </Layer>
      <Layer>
        <path d="M-20 636 C90 560 260 640 360 580 S500 520 540 516 V612 C470 620 430 650 360 684 S150 700 -20 760 Z" fill={C.creamWarm} />
      </Layer>
      <Layer>
        <Walker x={96} y={676} s={2.3} fill={C.ink} step={1} />
        <Walker x={172} y={672} s={1.75} fill={C.ink2} pack={C.red} step={-1} />
        <Walker x={236} y={668} s={1.65} fill={C.ink} pack={C.gold} />
        <Walker x={296} y={658} s={1.7} fill={C.ink2} pack={C.water} step={-1} />
      </Layer>
      <Layer>
        {/* the one in front has stopped, and holds up a camera */}
        <Walker x={394} y={628} s={2} fill={C.ink} pack={C.red} />
        <path d="M400 566 L436 536" stroke={C.ink} strokeWidth="13" strokeLinecap="round" />
        <rect x="420" y="506" width="56" height="38" rx="6" fill={C.slate} />
        <rect x="434" y="498" width="20" height="10" rx="3" fill={C.slate} />
        <circle cx="450" cy="525" r="13" fill={C.paper} />
        <circle cx="450" cy="525" r="7" fill={C.ink} />
      </Layer>
    </Scene>
  );
}

/** `n` beats on their way to the ear at (150, 566), on a ring of radius `r`. */
const beats = (n: number, r: number, from: number, to: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
    return [Math.round((150 + r * Math.cos(a)) * 10) / 10, Math.round((566 + r * Math.sin(a)) * 10) / 10] as const;
  });

/** Lessons 5 and 6: press play, and five beats, seven, five come in at the ear. */
function UseYourEars() {
  return (
    <Scene sky={C.snowSky}>
      <Layer>
        {/* the card, being read */}
        <g transform="translate(410 150) rotate(9)">
          <rect x="-56" y="-86" width="112" height="172" rx="13" fill={C.slate} />
          <rect x="-46" y="-70" width="92" height="140" rx="4" fill={C.paper} />
          <circle cx="0" cy="8" r="27" fill={C.red} />
          <path d="M-8 -5 L16 8 L-8 21 Z" fill={C.paper} />
          <rect x="-30" y="-54" width="60" height="9" rx="4.5" fill={C.stone2} />
          <rect x="-30" y="-38" width="42" height="9" rx="4.5" fill={C.stone2} />
        </g>
      </Layer>
      <Layer soft>
        {beats(5, 338, -73, -9).map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="23" fill={C.sage2} />
        ))}
      </Layer>
      <Layer>
        {beats(7, 258, -78, -6).map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r="19" fill={i === 3 ? C.red : C.gold} />
        ))}
      </Layer>
      <Layer>
        {beats(5, 182, -66, -4).map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="15" fill={C.water} />
        ))}
      </Layer>
      <Layer>
        {/* a child, facing the sound */}
        <path d="M-20 750 Q-6 668 110 664 Q232 668 252 750 Z" fill={C.red} />
        <path d="M104 640 h62 v44 q-31 20 -62 0 Z" fill={C.dusk} />
        <circle cx="146" cy="566" r="98" fill={C.creamWarm} />
        <path d="M238 552 q22 18 6 32 l-12 4 Z" fill={C.creamWarm} />
        <path d="M150 452 Q246 450 246 528 Q206 536 184 506 Q172 540 128 532 Q112 556 112 596 Q104 640 74 646 Q30 612 32 556 Q36 456 150 452 Z" fill={C.ink} />
      </Layer>
      <g fill={C.ink}>
        <circle cx="206" cy="562" r="7.5" />
        <path d="M186 610 q17 15 36 2" stroke={C.ink} strokeWidth="6.5" fill="none" strokeLinecap="round" />
      </g>
      <Layer soft>
        <path d="M122 578 q-2 -34 24 -34 q24 0 23 27 q0 18 -14 24 q-6 24 -21 18 q-12 -6 -12 -35 Z" fill={C.dusk} />
      </Layer>
      <Layer>
        {/* a hand behind the ear */}
        <path d="M34 750 L52 664 Q38 632 56 606 L92 540 Q101 526 111 533 Q119 539 113 553 L96 588 L124 541 Q133 530 142 537 Q148 543 143 553 L118 602 Q124 598 130 604 Q136 612 128 622 Q112 652 100 668 L108 750 Z" fill={C.creamWarm} />
        <path d="M26 700 L118 690 L130 760 L16 760 Z" fill={C.redDeep} />
      </Layer>
    </Scene>
  );
}

/** Lesson 7: a wall of letters, one still open, and somebody on tiptoe. */
function OpenLetters() {
  const fills = [C.water, C.gold, C.sage2, C.brick, C.water2, C.sage3, C.ochre, C.slate];
  const cells: ReactNode[] = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const x = 66 + col * 80;
      const y = 186 + row * 80;
      const k = row * 5 + col;
      if (k === 0) continue;
      if (k === 13 || k === 8) {
        cells.push(<rect key={k} x={x + 4} y={y + 4} width="60" height="60" rx="5" fill="none" stroke={C.stone} strokeWidth="4" strokeDasharray="10 9" />);
        continue;
      }
      cells.push(
        <g key={k} filter="url(#kt-cut-soft)">
          <rect x={x} y={y} width="68" height="68" rx="5" fill={C.paper} />
          <rect x={x + 8} y={y + 8} width="52" height="52" rx="2" fill={fills[(k * 5 + row) % fills.length]} opacity="0.92" />
          {k % 3 === 0 ? <circle cx={x + 34} cy={y + 34} r="13" fill={C.paper} /> : k % 3 === 1 ? <path d={`M${x + 8} ${y + 46} q13 -22 26 -8 t26 -6 V${y + 60} H${x + 8} Z`} fill={C.paper} /> : <path d={`M${x + 18} ${y + 52} L${x + 34} ${y + 20} L${x + 50} ${y + 52} Z`} fill={C.paper} />}
        </g>,
      );
    }
  }
  return (
    <Scene sky={C.creamWarm}>
      <Layer soft>
        <rect x="40" y="150" width="440" height="460" rx="10" fill={C.stone2} />
      </Layer>
      {cells}
      <Layer>
        <rect x="-10" y="668" width="540" height="80" fill={C.wood} />
      </Layer>
      <Layer>
        {/* a stool, and a child on tiptoe with the last card */}
        <rect x="296" y="620" width="112" height="16" rx="4" fill={C.brick} />
        <path d="M308 636 L298 690 H312 L322 636 Z M382 636 L392 690 H406 L396 636 Z" fill={C.brick} />
        <path d="M336 622 L340 560 H372 L374 622 H360 L356 580 L350 622 Z" fill={C.slate} />
        <path d="M328 566 Q326 482 354 478 Q386 480 384 566 Z" fill={C.red} />
        <path d="M340 500 L330 424" stroke={C.red} strokeWidth="19" strokeLinecap="round" />
        <path d="M374 500 L396 540" stroke={C.red} strokeWidth="18" strokeLinecap="round" />
        <circle cx="330" cy="412" r="11" fill={C.creamWarm} />
        <circle cx="358" cy="448" r="33" fill={C.ink} />
      </Layer>
      <Layer>
        <rect x="294" y="334" width="66" height="66" rx="5" fill={C.paper} transform="rotate(-9 327 367)" />
        <rect x="303" y="343" width="48" height="48" rx="2" fill={C.red} transform="rotate(-9 327 367)" />
      </Layer>
      <Layer>
        {/* the cat waits */}
        <path d="M120 690 Q112 628 146 616 L142 590 L158 602 H172 L188 590 L184 618 Q206 640 198 690 Z" fill={C.ink} />
        <path d="M196 688 Q236 684 226 650" stroke={C.ink} strokeWidth="11" fill="none" strokeLinecap="round" />
        <circle cx="156" cy="616" r="3.6" fill={C.gold} />
        <circle cx="173" cy="616" r="3.6" fill={C.gold} />
      </Layer>
    </Scene>
  );
}

/** Lesson 8: the sheet, the scissors, and the first bundle tied with a string. */
function AllPlay() {
  const small = [
    [C.water, 0],
    [C.gold, 1],
    [C.sage2, 2],
    [C.brick, 1],
    [C.sage3, 0],
    [C.ochre, 2],
    [C.slate, 1],
    [C.water2, 2],
    [C.red, 0],
  ] as const;
  return (
    <Scene sky={C.leaf}>
      <Layer>
        <g transform="translate(276 330) rotate(-8)">
          <rect x="-172" y="-226" width="344" height="452" fill={C.paper} />
          {small.map(([fill, kind], i) => {
            const x = -156 + (i % 3) * 106;
            const y = -210 + Math.floor(i / 3) * 142;
            return (
              <g key={i}>
                <rect x={x} y={y} width="100" height="136" fill={C.cream} />
                <rect x={x + 7} y={y + 7} width="86" height="122" fill={fill} />
                {kind === 0 ? <circle cx={x + 52} cy={y + 66} r="22" fill={C.paper} /> : kind === 1 ? <path d={`M${x + 7} ${y + 92} q22 -36 44 -12 t42 -10 V${y + 129} H${x + 7} Z`} fill={C.paper} /> : <path d={`M${x + 22} ${y + 104} L${x + 50} ${y + 42} L${x + 78} ${y + 104} Z`} fill={C.paper} />}
              </g>
            );
          })}
          <path d="M-172 -71 H172 M-172 71 H172 M-53 -226 V226 M53 -226 V226" stroke={C.stone} strokeWidth="2.5" strokeDasharray="9 8" />
        </g>
      </Layer>
      <Layer>
        {/* the scissors come in along the lower line */}
        <g transform="translate(330 452) rotate(-8)">
          <path d="M-118 -22 L52 6 L48 26 L-124 -8 Z" fill={C.slate} />
          <path d="M-118 26 L52 2 L52 -18 L-124 12 Z" fill="#6d7886" />
          <path d="M40 -6 L78 -34 M40 10 L78 40" stroke={C.red} strokeWidth="17" strokeLinecap="round" />
          <ellipse cx="116" cy="-50" rx="37" ry="27" transform="rotate(-24 116 -50)" fill="none" stroke={C.red} strokeWidth="16" />
          <ellipse cx="116" cy="56" rx="37" ry="27" transform="rotate(24 116 56)" fill="none" stroke={C.red} strokeWidth="16" />
          <circle cx="34" cy="3" r="8" fill={C.gold} />
        </g>
      </Layer>
      <Layer>
        {/* a bundle, ready to shuffle */}
        <g transform="translate(150 626) rotate(9)">
          <rect x="-74" y="-52" width="148" height="104" rx="6" fill={C.stone} transform="translate(9 12)" />
          <rect x="-74" y="-52" width="148" height="104" rx="6" fill={C.stone2} transform="translate(4 6)" />
          <rect x="-74" y="-52" width="148" height="104" rx="6" fill={C.paper} />
          <rect x="-66" y="-44" width="132" height="88" rx="2" fill={C.water2} />
          <path d="M-66 16 q22 -26 44 -8 t44 -4 t44 -6 V44 H-66 Z" fill={C.water} />
          <rect x="-7" y="-54" width="14" height="108" fill={C.red} />
          <path d="M0 -6 C-40 -40 -48 2 0 0 C48 2 40 -40 0 -6 Z" fill={C.red} />
          <path d="M-2 0 L-22 30 M2 0 L24 28" stroke={C.red} strokeWidth="7" strokeLinecap="round" />
        </g>
      </Layer>
      <Layer soft>
        {[
          [430, 640, 24, 30, 24],
          [468, 684, -14, 22, 32],
          [366, 690, 50, 18, 26],
        ].map(([x, y, a, w, h]) => (
          <rect key={x} x={x} y={y} width={w} height={h} fill={C.paper} transform={`rotate(${a} ${x} ${y})`} />
        ))}
      </Layer>
    </Scene>
  );
}

const PLAN_SCENES = {
  'play-first': PlayFirst,
  'ask-at-home': AskAtHome,
  'round-the-district': RoundTheDistrict,
  'use-your-ears': UseYourEars,
  'open-letters': OpenLetters,
  'all-play': AllPlay,
} satisfies Record<string, () => ReactElement>;

export type PlanSceneId = keyof typeof PLAN_SCENES;

export function PlanArt({ id }: { id: PlanSceneId }) {
  const Picture = PLAN_SCENES[id];
  return <Picture />;
}

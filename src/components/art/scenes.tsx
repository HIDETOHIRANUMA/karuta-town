// Paper-cut pictures for the sample decks. They are pictures of made-up places,
// cut in the same style, so a sample deck never pretends a child drew it.

import type { ReactElement } from 'react';
import { Bird, C, FlyingHeron, H, Heron, Lantern, Layer, Pine, Pinwheel, Ripples, RoundTree, Scene, W, Walker, hill } from './kit';

/** Trig results differ in the last bits between Node and browsers; round so hydration matches. */
const r2 = (v: number) => Math.round(v * 100) / 100;

function BridgeSchool() {
  return (
    <Scene sky={C.cream}>
      <Layer soft>
        <circle cx="405" cy="150" r="46" fill={C.gold} />
      </Layer>
      <Layer>
        <path d={hill([[0, 336], [150, 300], [300, 318], [520, 282]])} fill={C.sage1} />
      </Layer>
      <Layer>
        {/* the school on the far hill */}
        <rect x="292" y="232" width="164" height="88" fill={C.paper} />
        <path d="M280 238 L374 196 L468 238 Z" fill={C.slate} />
        <rect x="358" y="176" width="32" height="34" fill={C.paper} />
        <path d="M352 180 L374 162 L396 180 Z" fill={C.slate} />
        <circle cx="374" cy="194" r="9" fill={C.red} />
        {[306, 334, 402, 430].map((x) => (
          <rect key={x} x={x} y="252" width="16" height="20" fill={C.ink2} />
        ))}
        <rect x="364" y="276" width="20" height="44" fill={C.ink2} />
      </Layer>
      <Layer>
        <path d={hill([[0, 404], [130, 376], [280, 398], [520, 366]])} fill={C.sage2} />
        <Pine x={70} y={398} h={120} fill={C.sage4} />
        <Pine x={118} y={392} h={92} fill={C.sage3} />
      </Layer>
      <Layer>
        <path d="M-10 512 C120 488 260 528 380 510 S500 494 530 498 V620 C420 628 300 606 180 622 S40 630 -10 628 Z" fill={C.water} />
        <Ripples y={528} count={5} seed={2} />
      </Layer>
      <Layer>
        {/* the vermilion bridge */}
        <path d="M44 540 Q260 404 476 540" stroke={C.red} strokeWidth="18" fill="none" />
        <path d="M54 500 Q260 368 466 500" stroke={C.red} strokeWidth="8" fill="none" />
        {[96, 150, 205, 260, 315, 370, 424].map((x) => {
          // Each post stands on the deck's curve and ends under the rail's: y = y0 - 2ht(1 - t).
          const d = (x - 44) / 432;
          const r = (x - 54) / 412;
          const yDeck = r2(540 - 2 * 136 * d * (1 - d));
          const yRail = r2(500 - 2 * 132 * r * (1 - r));
          return <rect key={x} x={x - 3} y={yRail} width="6" height={r2(yDeck - yRail)} fill={C.red} />;
        })}
        <rect x="30" y="534" width="34" height="96" fill={C.redDeep} />
        <rect x="456" y="534" width="34" height="96" fill={C.redDeep} />
      </Layer>
      <Layer soft>
        <Walker x={236} y={462} s={0.9} pack={C.red} />
        <Walker x={278} y={459} s={0.78} pack={C.gold} step={-1} />
      </Layer>
      <Layer>
        <path d={hill([[0, 658], [160, 632], [340, 660], [520, 640]])} fill={C.sage3} />
        {[40, 62, 458, 480].map((x, i) => (
          <path key={x} d={`M${x} 672 Q${x + 4} ${630 - i * 6} ${x + 14} ${612 - i * 4}`} stroke={C.sage4} strokeWidth="5" fill="none" strokeLinecap="round" />
        ))}
      </Layer>
    </Scene>
  );
}

function Pinwheels() {
  return (
    <Scene sky={C.cream}>
      <g stroke="#e4d8c3" strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M190 120 Q300 96 420 128 T520 120" />
        <path d="M230 196 Q330 176 450 204" />
        <path d="M150 260 Q250 244 340 262" />
      </g>
      <Layer>
        <path d={hill([[0, 430], [200, 380], [380, 410], [520, 372]])} fill={C.sage1} />
      </Layer>
      <Layer>
        <path d={hill([[0, 540], [180, 486], [360, 520], [520, 470]])} fill={C.sage2} />
      </Layer>
      <Layer>
        <Pinwheel cx={352} cy={318} r={92} colors={[C.red, C.paper, C.gold, C.water]} angle={14} />
      </Layer>
      <Layer>
        <Pinwheel cx={160} cy={430} r={58} colors={[C.water, C.paper, C.red, C.gold]} angle={-22} />
        <Pinwheel cx={452} cy={500} r={44} colors={[C.gold, C.red, C.paper, C.water]} angle={36} />
      </Layer>
      <Layer>
        <path d={hill([[0, 640], [150, 612], [320, 640], [520, 600]])} fill={C.sage3} />
      </Layer>
      <Layer soft>
        {[
          [250, 210, 7],
          [470, 250, 6],
          [96, 330, 5],
          [300, 520, 6],
        ].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={C.red} />
        ))}
      </Layer>
    </Scene>
  );
}

function Herons() {
  return (
    <Scene sky={C.cream}>
      <Layer soft>
        <circle cx="140" cy="290" r="40" fill={C.gold} />
      </Layer>
      <Layer>
        <path d={hill([[0, 372], [120, 360], [260, 380], [520, 352]])} fill={C.sage2} />
        {[30, 92, 160, 228, 300, 372, 438, 500].map((x, i) => (
          <Pine key={x} x={x} y={392 + (i % 2) * 6} h={150 + (i % 3) * 34} fill={i % 2 ? C.sage4 : C.sage3} />
        ))}
      </Layer>
      <Layer>
        <path d="M-10 470 C140 452 360 476 530 458 V740 H-10 Z" fill={C.water2} />
        <Ripples y={500} color={C.foam} count={6} seed={4} />
      </Layer>
      <Layer>
        <Heron x={170} y={560} s={1.25} />
        <Heron x={350} y={600} s={1.05} flip />
      </Layer>
      <Layer soft>
        <FlyingHeron x={400} y={142} s={1.1} />
      </Layer>
      <Layer>
        {[20, 46, 70, 476, 500].map((x, i) => (
          <path key={x} d={`M${x} 740 Q${x - 6} ${650 - i * 10} ${x + 8} ${600 - i * 8}`} stroke={C.sage4} strokeWidth="6" fill="none" strokeLinecap="round" />
        ))}
      </Layer>
    </Scene>
  );
}

function Lanterns() {
  return (
    <Scene sky={C.dusk}>
      <Layer soft>
        <circle cx="420" cy="132" r="30" fill={C.paper} />
      </Layer>
      <Layer>
        <path d={hill([[0, 330], [220, 300], [520, 250]])} fill={C.sage3} />
        <RoundTree x={460} y={262} r={46} fill={C.sage4} />
        <RoundTree x={380} y={280} r={36} fill={C.sage4} />
      </Layer>
      <Layer>
        {/* the torii at the top of the slope */}
        <rect x="318" y="196" width="14" height="110" fill={C.red} />
        <rect x="410" y="196" width="14" height="110" fill={C.red} />
        <path d="M296 186 Q371 172 446 186 L448 200 Q371 188 294 200 Z" fill={C.ink} />
        <rect x="306" y="212" width="130" height="10" fill={C.red} />
      </Layer>
      <Layer>
        {/* stone steps climbing to the right */}
        {Array.from({ length: 9 }, (_, i) => {
          const y = 690 - i * 44;
          const x = 40 + i * 30;
          return <rect key={i} x={x} y={y} width={300 - i * 6} height="22" fill={i % 2 ? C.stone : C.stone2} />;
        })}
      </Layer>
      <path d="M-10 250 Q140 330 300 300 T530 330" stroke={C.ink2} strokeWidth="2.5" fill="none" />
      <Layer soft>
        {[40, 112, 186, 260, 336, 412, 486].map((x, i) => {
          const t = (x + 10) / 540;
          const y = r2(250 + 80 * Math.sin(Math.PI * t * 0.9) - 6 + (i % 2) * 4);
          return <Lantern key={x} x={x} y={y + 4} s={0.95} fill={i % 3 === 1 ? C.paper : C.red} />;
        })}
      </Layer>
      <Layer soft>
        <Walker x={172} y={560} s={1.15} />
        <Walker x={210} y={528} s={0.95} fill={C.ink2} step={-1} />
      </Layer>
    </Scene>
  );
}

function StationBakery() {
  return (
    <Scene sky={C.creamWarm}>
      <Layer soft>
        <circle cx="96" cy="372" r="54" fill={C.gold} />
      </Layer>
      <g stroke="#e6d6bd" strokeWidth="6" fill="none" strokeLinecap="round">
        <path d="M376 330 q-22 -36 4 -70 t0 -76" />
        <path d="M414 322 q-20 -30 6 -60 t2 -64" />
      </g>
      <Layer>
        <path d={hill([[0, 420], [260, 404], [520, 410]])} fill={C.sage1} />
      </Layer>
      <Layer>
        {/* the station */}
        <rect x="30" y="420" width="210" height="120" fill={C.paper} />
        <path d="M14 424 L135 384 L256 424 Z" fill={C.slate} />
        <rect x="88" y="402" width="94" height="22" fill={C.red} />
        <rect x="56" y="452" width="30" height="40" fill={C.ink2} />
        <rect x="112" y="452" width="46" height="88" fill={C.ink2} />
        <rect x="184" y="452" width="30" height="40" fill={C.ink2} />
      </Layer>
      <Layer>
        {/* the bakery */}
        <rect x="290" y="396" width="200" height="144" fill={C.paper} />
        <path d="M282 400 L390 360 L498 400 Z" fill={C.brick} />
        <path d="M290 428 H490 L478 458 H302 Z" fill={C.red} />
        {[302, 342, 382, 422, 462].map((x) => (
          <path key={x} d={`M${x} 428 h20 l-4 30 h-14 z`} fill={C.paper} opacity="0.9" />
        ))}
        <rect x="306" y="470" width="120" height="58" fill={C.glow} />
        <ellipse cx="336" cy="510" rx="20" ry="11" fill={C.ochre} />
        <ellipse cx="376" cy="506" rx="22" ry="13" fill={C.ochre} />
        <ellipse cx="406" cy="514" rx="14" ry="9" fill={C.wood} />
        <rect x="440" y="470" width="34" height="70" fill={C.ink2} />
      </Layer>
      <Layer>
        <path d="M-10 540 H530 V740 H-10 Z" fill={C.stone2} />
        <path d="M-10 590 H530" stroke={C.stone} strokeWidth="6" />
        <path d="M-10 630 H530" stroke={C.stone} strokeWidth="3" />
      </Layer>
      <Layer soft>
        <Walker x={250} y={620} s={1.2} pack={C.red} />
      </Layer>
    </Scene>
  );
}

function Ayu() {
  return (
    <Scene sky={C.cream}>
      <Layer>
        <path d={hill([[0, 300], [140, 220], [300, 280], [420, 214], [520, 250]])} fill={C.sage2} />
      </Layer>
      <Layer>
        <path d={hill([[0, 360], [200, 320], [360, 350], [520, 330]])} fill={C.sage3} />
      </Layer>
      <Layer>
        <path d="M-10 400 C160 380 360 410 530 388 V740 H-10 Z" fill={C.water} />
        <Ripples y={440} count={7} seed={1} />
        <Ripples y={560} count={6} seed={6} color={C.foam} />
      </Layer>
      <Layer soft>
        <ellipse cx="300" cy="572" rx="72" ry="14" fill="none" stroke={C.foam} strokeWidth="6" />
        {[
          [262, 520, 7],
          [330, 506, 6],
          [352, 540, 5],
          [240, 548, 4],
        ].map(([x, y, r]) => (
          <circle key={`${x}`} cx={x} cy={y} r={r} fill={C.foam} />
        ))}
      </Layer>
      <Layer>
        {/* the ayu, mid-leap */}
        <g transform="translate(300 400) rotate(-28)">
          <path d="M-96 0 Q-30 -40 60 -12 Q86 -2 92 6 Q60 22 -10 22 Q-60 20 -96 0 Z" fill="#9fb3a5" />
          <path d="M-96 0 L-132 -26 L-124 2 L-136 26 Z" fill="#8ba293" />
          <path d="M-20 -26 Q0 -44 24 -30" fill="#8ba293" />
          <ellipse cx="10" cy="-6" rx="12" ry="6" fill={C.gold} />
          <circle cx="68" cy="-2" r="4.5" fill={C.ink} />
        </g>
      </Layer>
    </Scene>
  );
}

function SnowMountain() {
  return (
    <Scene sky={C.snowSky}>
      <Layer>
        <path d="M-10 470 L170 250 Q260 150 300 160 Q350 170 420 250 L530 380 V740 H-10 Z" fill="#b8c2c8" />
        <path d="M170 250 Q260 150 300 160 Q350 170 420 250 L392 270 L350 236 L318 268 L282 230 L240 274 L206 244 Z" fill={C.paper} />
      </Layer>
      <Layer>
        <path d={hill([[0, 500], [180, 470], [360, 492], [520, 460]])} fill={C.paper} />
        {[60, 120, 420, 476].map((x, i) => (
          <Pine key={x} x={x} y={512 - (i % 2) * 8} h={110 + (i % 2) * 30} fill={C.sage4} snow />
        ))}
      </Layer>
      <Layer>
        {/* a village under snow */}
        {[
          [190, 560, 96],
          [300, 572, 80],
        ].map(([x, y, w]) => (
          <g key={x}>
            <rect x={x} y={y} width={w} height="56" fill={C.wood} />
            <path d={`M${x - 14} ${y + 4} L${x + w / 2} ${y - 34} L${x + w + 14} ${y + 4} Z`} fill={C.paper} />
            <rect x={x + w / 2 - 10} y={y + 20} width="20" height="22" fill={C.glow} />
          </g>
        ))}
      </Layer>
      <Layer>
        <path d={hill([[0, 660], [200, 632], [380, 654], [520, 628]])} fill={C.paper} />
      </Layer>
      <g fill={C.paper}>
        {Array.from({ length: 34 }, (_, i) => (
          <circle key={i} cx={(i * 97 + 31) % 520} cy={(i * 61 + 13) % 470} r={3 + (i % 3)} opacity="0.95" />
        ))}
      </g>
    </Scene>
  );
}

function Paddies() {
  return (
    <Scene sky={C.cream}>
      <Layer>
        <path d={hill([[0, 300], [200, 268], [380, 290], [520, 262]])} fill={C.sage2} />
      </Layer>
      <Layer>
        <path d="M-10 330 H530 V400 H-10 Z" fill={C.leaf} />
        <path d="M-10 400 H530 V470 H-10 Z" fill={C.water2} />
        <path d="M-10 470 H530 V560 H-10 Z" fill={C.leaf} />
        <path d="M-10 560 H530 V740 H-10 Z" fill={C.water2} />
        <path d="M230 330 L290 330 L380 740 L150 740 Z" fill={C.stone2} />
      </Layer>
      <g stroke={C.sage3} strokeWidth="3" strokeLinecap="round">
        {Array.from({ length: 22 }, (_, i) => {
          const x = 14 + (i % 11) * 48 + (i > 10 ? 22 : 0);
          const y = i > 10 ? 520 : 380;
          return x > 214 && x < 304 ? null : <path key={i} d={`M${x} ${y} v-22 M${x} ${y} l-8 -16 M${x} ${y} l8 -16`} />;
        })}
      </g>
      <Layer soft>
        <Walker x={262} y={420} s={0.8} pack={C.red} />
      </Layer>
      <Layer>
        {/* a tree frog, holding on to the top of a stalk; the empty rects give the soft shadow room beside thin strokes */}
        <g transform="translate(410 588)" stroke={C.sage3} strokeWidth="13" strokeLinecap="round" fill="none">
          <rect x="-84" y="-40" width="168" height="160" stroke="none" />
          <path d="M-22 58 Q-64 40 -54 78 Q-48 96 -12 90" />
          <path d="M22 58 Q64 40 54 78 Q48 96 14 94" />
          <path d="M-24 8 Q-44 52 -28 78 Q0 98 28 78 Q44 52 24 8 Z" fill={C.sage3} stroke="none" />
          <ellipse cx="0" cy="50" rx="20" ry="30" fill={C.leaf} stroke="none" />
        </g>
      </Layer>
      <Layer>
        <rect x="370" y="560" width="90" height="190" fill="none" />
        <path d="M424 750 Q406 680 410 600" stroke={C.sage4} strokeWidth="8" fill="none" />
      </Layer>
      <Layer>
        <g transform="translate(410 588)">
          <rect x="-84" y="-60" width="168" height="180" fill="none" />
          <path d="M-28 18 Q-52 34 -38 48 Q-26 56 -5 50 M28 18 Q52 32 38 44 Q26 52 5 42" stroke={C.sage3} strokeWidth="9" strokeLinecap="round" fill="none" />
          <circle cx="-4" cy="90" r="6.5" fill={C.sage3} />
          <circle cx="8" cy="95" r="6.5" fill={C.sage3} />
          <ellipse cx="0" cy="0" rx="40" ry="26" fill={C.sage3} />
          <ellipse cx="0" cy="8" rx="26" ry="14" fill={C.gold} />
          <circle cx="-20" cy="-24" r="11" fill={C.sage3} />
          <circle cx="18" cy="-24" r="11" fill={C.sage3} />
          <circle cx="-20" cy="-25" r="4.5" fill={C.ink} />
          <circle cx="18" cy="-25" r="4.5" fill={C.ink} />
        </g>
      </Layer>
      <g stroke={C.red} strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M352 560 q-14 -18 0 -36" />
        <path d="M330 568 q-22 -28 0 -56" />
      </g>
    </Scene>
  );
}

function TempleWell() {
  return (
    <Scene sky={C.cream}>
      <Layer>
        <path d={hill([[0, 330], [520, 320]])} fill={C.sage1} />
        <RoundTree x={70} y={330} r={52} fill={C.sage3} />
      </Layer>
      <Layer>
        {/* temple hall */}
        <rect x="220" y="238" width="270" height="110" fill={C.wood} />
        <path d="M170 248 Q300 210 355 168 Q410 210 540 248 L520 262 Q420 232 355 196 Q290 232 190 262 Z" fill={C.slate} />
        {[244, 300, 356, 412, 460].map((x) => (
          <rect key={x} x={x} y="270" width="10" height="78" fill={C.ink2} />
        ))}
      </Layer>
      <Layer>
        <path d="M-10 348 H530 V740 H-10 Z" fill={C.stone2} />
      </Layer>
      <Layer>
        {/* the old well */}
        <rect x="120" y="402" width="12" height="190" fill={C.wood} />
        <rect x="318" y="402" width="12" height="190" fill={C.wood} />
        <path d="M96 396 L225 360 L354 396 L354 408 L225 374 L96 408 Z" fill={C.ink2} />
        <circle cx="225" cy="420" r="16" fill={C.wood} />
        <path d="M225 436 V520" stroke={C.ink2} strokeWidth="3" />
        <rect x="205" y="520" width="40" height="38" rx="4" fill={C.wood} />
      </Layer>
      <Layer>
        <path d="M92 560 H358 V660 Q225 690 92 660 Z" fill={C.stone} />
        {[110, 170, 230, 290].map((x, i) => (
          <rect key={x} x={x + (i % 2) * 12} y={584 + (i % 2) * 30} width="46" height="22" rx="6" fill={C.stone2} />
        ))}
        <ellipse cx="225" cy="562" rx="133" ry="16" fill={C.water} />
      </Layer>
      <Layer soft>
        <path d="M150 548 q0 10 6 14 q6 -4 6 -14 l-6 -12 z" fill={C.water2} />
        <path d="M300 546 q0 10 6 14 q6 -4 6 -14 l-6 -12 z" fill={C.water2} />
      </Layer>
      <Layer soft>
        {[
          [420, 470],
          [452, 520],
          [404, 560],
          [470, 600],
        ].map(([x, y]) => (
          <path key={x} transform={`translate(${x} ${y}) scale(1.3)`} d="M0 -15 L3.4 -7.5 L8.6 -9.6 L6.6 -3.2 L14 -4.4 L8.8 2 L11 5.6 L3.2 4.2 L1.2 9.6 L1.2 15 L-1.2 15 L-1.2 9.6 L-3.2 4.2 L-11 5.6 L-8.8 2 L-14 -4.4 L-6.6 -3.2 L-8.6 -9.6 L-3.4 -7.5 Z" fill={C.red} />
        ))}
      </Layer>
    </Scene>
  );
}

// ---------------------------------------------------------------- English sample deck

function DawnStreet() {
  return (
    <Scene sky={C.creamWarm}>
      <Layer soft>
        <circle cx="400" cy="300" r="40" fill={C.gold} />
      </Layer>
      <Layer>
        {[
          [0, 210, 120, C.brick],
          [120, 250, 110, C.paper],
          [230, 196, 130, C.sage3],
          [360, 260, 170, C.paper],
        ].map(([x, y, w, fill]) => (
          <g key={x as number}>
            <rect x={x as number} y={y as number} width={w as number} height={540 - (y as number)} fill={fill as string} />
            {[0, 1, 2].map((r) =>
              [0, 1].map((c) => (
                <rect key={`${r}-${c}`} x={(x as number) + 20 + c * ((w as number) / 2 - 8)} y={(y as number) + 26 + r * 66} width="26" height="34" fill={r === 2 && c === 0 ? C.glow : C.ink2} />
              )),
            )}
          </g>
        ))}
      </Layer>
      <Layer>
        <path d="M360 430 H530 L518 462 H372 Z" fill={C.red} />
        <rect x="378" y="474" width="100" height="66" fill={C.glow} />
        <ellipse cx="404" cy="520" rx="18" ry="10" fill={C.ochre} />
        <ellipse cx="444" cy="516" rx="20" ry="12" fill={C.ochre} />
      </Layer>
      <Layer>
        <path d="M-10 540 H530 V740 H-10 Z" fill={C.stone2} />
        <path d="M-10 600 H530" stroke={C.stone} strokeWidth="6" />
      </Layer>
      <Layer>
        {/* lamp post and the street sign */}
        <rect x="96" y="380" width="10" height="260" fill={C.ink} />
        <path d="M80 380 H122 L114 352 H88 Z" fill={C.ink} />
        <circle cx="101" cy="392" r="22" fill={C.glow} opacity="0.6" />
        <rect x="54" y="456" width="96" height="30" rx="4" fill={C.red} />
      </Layer>
      <g stroke="#e8d7bc" strokeWidth="6" fill="none" strokeLinecap="round">
        <path d="M418 470 q-20 -30 4 -60 t2 -62" />
        <path d="M452 466 q-18 -26 6 -52" />
      </g>
      <Layer soft>
        <Walker x={250} y={650} s={1.25} />
      </Layer>
    </Scene>
  );
}

function BellHall() {
  return (
    <Scene sky={C.cream}>
      <Layer soft>
        <Bird x={360} y={150} s={1.4} />
        <Bird x={410} y={186} s={1} />
        <Bird x={300} y={196} s={0.8} />
      </Layer>
      <Layer>
        <rect x="200" y="160" width="120" height="240" fill={C.brick} />
        <path d="M190 166 L260 92 L330 166 Z" fill={C.slate} />
        <rect x="232" y="196" width="56" height="72" fill={C.ink2} />
        <path d="M244 214 Q260 196 276 214 L280 252 H240 Z" fill={C.gold} />
        <circle cx="260" cy="306" r="22" fill={C.paper} />
        <path d="M260 306 V292 M260 306 L270 312" stroke={C.ink} strokeWidth="3" />
      </Layer>
      <Layer>
        <rect x="60" y="360" width="400" height="244" fill={C.brick} />
        <path d="M40 366 H480 L460 340 H60 Z" fill={C.slate} />
        {[90, 170, 330, 410].map((x) => (
          <rect key={x} x={x} y="400" width="40" height="70" rx="20" fill={C.paper} />
        ))}
        <rect x="226" y="440" width="68" height="170" rx="34" fill={C.ink2} />
      </Layer>
      <Layer>
        <path d={hill([[0, 590], [260, 570], [520, 592]])} fill={C.sage2} />
        <RoundTree x={40} y={590} r={56} fill={C.sage3} />
        <RoundTree x={480} y={596} r={50} fill={C.sage3} />
      </Layer>
      <Layer>
        <path d={hill([[0, 670], [260, 650], [520, 668]])} fill={C.sage3} />
      </Layer>
    </Scene>
  );
}

function CoveredBridge() {
  return (
    <Scene sky={C.cream}>
      <Layer>
        <path d={hill([[0, 330], [200, 300], [520, 320]])} fill={C.sage2} />
        {[40, 110, 400, 470].map((x, i) => (
          <RoundTree key={x} x={x} y={342} r={40 + (i % 2) * 10} fill={i % 2 ? C.sage4 : C.sage3} />
        ))}
      </Layer>
      <Layer>
        <path d="M-10 470 C160 452 360 480 530 458 V600 C360 616 160 590 -10 610 Z" fill={C.water} />
        <Ripples y={500} count={5} seed={3} />
      </Layer>
      <Layer>
        <rect x="40" y="350" width="440" height="120" fill={C.red} />
        <path d="M24 356 L260 270 L496 356 Z" fill={C.ink2} />
        <path d="M150 470 V390 Q260 340 370 390 V470 Z" fill={C.ink} />
        {[60, 90, 120, 400, 430, 460].map((x) => (
          <rect key={x} x={x} y="372" width="4" height="98" fill={C.redDeep} />
        ))}
        <rect x="30" y="470" width="40" height="140" fill={C.stone} />
        <rect x="450" y="470" width="40" height="140" fill={C.stone} />
      </Layer>
      <Layer>
        <path d={hill([[0, 660], [220, 628], [520, 650]])} fill={C.sage3} />
      </Layer>
    </Scene>
  );
}

function MapleMarket() {
  return (
    <Scene sky={C.cream}>
      <Layer>
        <path d="M300 740 V300" stroke={C.wood} strokeWidth="26" />
        <path d="M300 420 L210 340 M300 380 L390 300" stroke={C.wood} strokeWidth="12" />
        {[
          [300, 250, 96, C.red],
          [214, 300, 70, C.redDeep],
          [392, 290, 74, C.red],
          [352, 196, 70, C.ochre],
          [246, 200, 64, C.red],
          [300, 330, 60, C.ochre],
        ].map(([x, y, r, fill]) => (
          <circle key={`${x}-${y}`} cx={x as number} cy={y as number} r={r as number} fill={fill as string} />
        ))}
      </Layer>
      <Layer>
        {[
          [20, C.red],
          [180, C.water],
          [340, C.red],
        ].map(([x, fill]) => (
          <g key={x as number}>
            <rect x={(x as number) + 10} y="520" width="140" height="120" fill={C.paper} />
            <path d={`M${x} 520 H${(x as number) + 160} L${(x as number) + 150} 480 H${(x as number) + 10} Z`} fill={fill as string} />
            {[0, 1, 2, 3].map((k) => (
              <circle key={k} cx={(x as number) + 34 + k * 32} cy="560" r="12" fill={k % 2 ? C.ochre : C.red} />
            ))}
          </g>
        ))}
      </Layer>
      <Layer>
        <path d="M-10 640 H530 V740 H-10 Z" fill={C.stone2} />
      </Layer>
      <Layer soft>
        {[
          [104, 252],
          [90, 420],
          [460, 420],
          [250, 450],
          [430, 140],
        ].map(([x, y], i) => (
          <path key={i} transform={`translate(${x} ${y}) rotate(${i * 40}) scale(1.6)`} d="M0 -15 L3.4 -7.5 L8.6 -9.6 L6.6 -3.2 L14 -4.4 L8.8 2 L11 5.6 L3.2 4.2 L1.2 9.6 L1.2 15 L-1.2 15 L-1.2 9.6 L-3.2 4.2 L-11 5.6 L-8.8 2 L-14 -4.4 L-6.6 -3.2 L-8.6 -9.6 L-3.4 -7.5 Z" fill={i % 2 ? C.ochre : C.red} />
        ))}
      </Layer>
    </Scene>
  );
}

function Willows() {
  return (
    <Scene sky={C.cream}>
      <Layer>
        <path d={hill([[0, 300], [260, 280], [520, 300]])} fill={C.sage1} />
        {[90, 420].map((x) => (
          <path key={x} d={`M${x} 400 V200`} stroke={C.wood} strokeWidth="18" />
        ))}
      </Layer>
      <Layer>
        <path d="M-10 380 C160 360 360 390 530 370 V740 H-10 Z" fill={C.water} />
        <Ripples y={420} count={6} seed={5} />
        <Ripples y={560} count={6} seed={8} color={C.foam} />
      </Layer>
      <Layer>
        {[90, 420].map((x, k) => (
          <g key={x}>
            {Array.from({ length: 9 }, (_, i) => {
              const sx = x - 110 + i * 27;
              return <path key={i} d={`M${x} ${190} Q${sx} ${200 + (i % 3) * 8} ${sx + (k ? -10 : 10)} ${420 + (i % 4) * 22}`} stroke={i % 2 ? C.sage3 : C.sage2} strokeWidth="12" fill="none" strokeLinecap="round" />;
            })}
          </g>
        ))}
      </Layer>
      <Layer soft>
        <Walker x={270} y={560} s={1.3} pack={C.red} />
        <ellipse cx="270" cy="560" rx="40" ry="8" fill="none" stroke={C.foam} strokeWidth="5" />
      </Layer>
    </Scene>
  );
}

function Fair() {
  return (
    <Scene sky={C.cream}>
      <Layer>
        <circle cx="330" cy="290" r="150" fill="none" stroke={C.ink2} strokeWidth="8" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const x = r2(330 + Math.cos(a) * 150);
          const y = r2(290 + Math.sin(a) * 150);
          return (
            <g key={i}>
              <path d={`M330 290 L${x} ${y}`} stroke={C.ink2} strokeWidth="3" />
              <rect x={x - 14} y={y} width="28" height="22" rx="5" fill={i % 3 === 0 ? C.red : i % 3 === 1 ? C.gold : C.water} />
            </g>
          );
        })}
        <path d="M330 290 L250 520 M330 290 L410 520" stroke={C.ink2} strokeWidth="10" />
      </Layer>
      <Layer>
        {[
          [0, 130, C.red],
          [150, 110, C.paper],
          [380, 140, C.red],
        ].map(([x, w, fill]) => (
          <g key={x as number}>
            <rect x={x as number} y="470" width={w as number} height="142" fill={fill === C.paper ? C.red : C.paper} />
            <path d={`M${(x as number) - 8} 474 L${(x as number) + (w as number) / 2} 410 L${(x as number) + (w as number) + 8} 474 Z`} fill={fill as string} />
          </g>
        ))}
      </Layer>
      <Layer soft>
        {/* bunting, tied to the roof of the middle stall: y = (1 - t)² 292 + 2t(1 - t) 388 + t² 411 */}
        <path d="M-10 292 Q80 388 205 411" stroke={C.ink2} strokeWidth="2" fill="none" />
        {[0.12, 0.26, 0.4, 0.54, 0.68, 0.82].map((t, i) => {
          const x = r2((1 - t) ** 2 * -10 + 2 * t * (1 - t) * 80 + t * t * 205);
          const y = r2((1 - t) ** 2 * 292 + 2 * t * (1 - t) * 388 + t * t * 411);
          return <path key={t} d={`M${r2(x - 6)} ${r2(y - 1)} l12 1 l-6 18 z`} fill={i % 2 ? C.red : C.gold} />;
        })}
      </Layer>
      <Layer>
        <path d={hill([[0, 600], [260, 584], [520, 600]])} fill={C.sage2} />
      </Layer>
    </Scene>
  );
}

export const SCENES = {
  'bridge-school': BridgeSchool,
  pinwheels: Pinwheels,
  herons: Herons,
  lanterns: Lanterns,
  'station-bakery': StationBakery,
  ayu: Ayu,
  'snow-mountain': SnowMountain,
  paddies: Paddies,
  'temple-well': TempleWell,
  'dawn-street': DawnStreet,
  'bell-hall': BellHall,
  'covered-bridge': CoveredBridge,
  'maple-market': MapleMarket,
  willows: Willows,
  fair: Fair,
} satisfies Record<string, () => ReactElement>;

export type SceneId = keyof typeof SCENES;

export function Art({ id }: { id: SceneId }) {
  const S = SCENES[id];
  return <S />;
}

export const SCENE_SIZE = { width: W, height: H };

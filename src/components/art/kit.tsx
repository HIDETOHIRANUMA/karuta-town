// A small kit for paper-cut pictures (kirie): flat shapes cut from coloured washi,
// stacked in layers with a soft shadow under each. Every picture is 520 × 730,
// the shape of a karuta card, and keeps its top-left corner calm for the letter.

import type { ReactNode } from 'react';

export const W = 520;
export const H = 730;

export const C = {
  cream: '#f3ebdd',
  creamWarm: '#f1dfc8',
  dusk: '#ecd2b6',
  snowSky: '#eceeea',
  paper: '#fffefa',
  sage1: '#c3ccaa',
  sage2: '#a7b78f',
  sage3: '#86996f',
  sage4: '#647a59',
  leaf: '#b9c98f',
  water: '#7ea2b3',
  water2: '#a7c3cf',
  foam: '#e3ecec',
  red: '#c63f2a',
  redDeep: '#a8321f',
  ink: '#2b2620',
  ink2: '#4a433a',
  slate: '#55606e',
  stone: '#a59d90',
  stone2: '#c9c1b3',
  wood: '#8c6a4c',
  brick: '#b5654a',
  gold: '#e9b44c',
  ochre: '#d39a3c',
  glow: '#f7d892',
} as const;

export function Layer({ children, soft }: { children: ReactNode; soft?: boolean }) {
  return <g filter={soft ? 'url(#kt-cut-soft)' : 'url(#kt-cut)'}>{children}</g>;
}

export function Scene({ sky, children, label }: { sky: string; children: ReactNode; label?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <rect width={W} height={H} fill={sky} />
      {children}
      <rect width={W} height={H} fill="#fff" filter="url(#kt-grain)" />
    </svg>
  );
}

/** A hill: a band whose top edge rises and falls through the given points. It runs on below the card, so its cut edge never shows. */
export function hill(points: [number, number][], bottom = H + 20): string {
  const [first, ...rest] = points;
  let d = `M-10 ${bottom} L-10 ${first[1]} L${first[0]} ${first[1]}`;
  for (let i = 0; i < rest.length; i++) {
    const [x0, y0] = i === 0 ? first : rest[i - 1];
    const [x1, y1] = rest[i];
    const mx = (x0 + x1) / 2;
    d += ` C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
  }
  const last = rest[rest.length - 1] ?? first;
  d += ` L${W + 10} ${last[1]} L${W + 10} ${bottom} Z`;
  return d;
}

export function Pine({ x, y, h, fill, snow }: { x: number; y: number; h: number; fill: string; snow?: boolean }) {
  const w = h * 0.52;
  const tiers = [0, 0.3, 0.58];
  return (
    <g>
      <rect x={x - h * 0.035} y={y - h * 0.12} width={h * 0.07} height={h * 0.14} fill={C.wood} />
      {tiers.map((t, i) => {
        const top = y - h + t * h * 0.9;
        const half = (w / 2) * (0.62 + t * 0.6);
        const base = top + h * 0.42;
        return (
          <g key={i}>
            <path d={`M${x} ${top} L${x + half} ${base} L${x - half} ${base} Z`} fill={fill} />
            {snow ? <path d={`M${x} ${top} L${x + half * 0.42} ${top + h * 0.17} Q${x} ${top + h * 0.22} ${x - half * 0.42} ${top + h * 0.17} Z`} fill={C.paper} /> : null}
          </g>
        );
      })}
    </g>
  );
}

export function RoundTree({ x, y, r, fill, trunk = C.wood }: { x: number; y: number; r: number; fill: string; trunk?: string }) {
  return (
    <g>
      <rect x={x - r * 0.1} y={y - r * 0.2} width={r * 0.2} height={r * 0.9} fill={trunk} />
      <circle cx={x} cy={y - r * 0.75} r={r} fill={fill} />
      <circle cx={x - r * 0.55} cy={y - r * 0.45} r={r * 0.62} fill={fill} />
      <circle cx={x + r * 0.6} cy={y - r * 0.5} r={r * 0.58} fill={fill} />
    </g>
  );
}

/** A person seen from the side, walking. `pack` adds a school backpack. */
export function Walker({ x, y, s, fill = C.ink, pack, step = 1 }: { x: number; y: number; s: number; fill?: string; pack?: string; step?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="-46" r="8" fill={fill} />
      <path d="M-7 -36 Q0 -39 7 -36 L8 -12 L-8 -12 Z" fill={fill} />
      <path d={`M-4 -13 L${-9 * step} 0 L${-5 * step} 0 L0 -12 Z`} fill={fill} />
      <path d={`M3 -13 L${8 * step} 0 L${4 * step} 0 L-1 -12 Z`} fill={fill} />
      {pack ? <rect x="-15" y="-36" width="9" height="15" rx="2.5" fill={pack} /> : null}
    </g>
  );
}

export function Bird({ x, y, s, fill = C.ink2 }: { x: number; y: number; s: number; fill?: string }) {
  return <path d={`M${x - 12 * s} ${y} Q${x - 6 * s} ${y - 7 * s} ${x} ${y} Q${x + 6 * s} ${y - 7 * s} ${x + 12 * s} ${y} Q${x + 6 * s} ${y - 4 * s} ${x} ${y + 2 * s} Q${x - 6 * s} ${y - 4 * s} ${x - 12 * s} ${y} Z`} fill={fill} />;
}

export function Lantern({ x, y, s, fill = C.red }: { x: number; y: number; s: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="18" r="34" fill={C.glow} opacity="0.55" />
      <rect x="-9" y="-6" width="18" height="6" fill={C.ink} />
      <path d="M-16 0 Q-24 18 -16 36 L16 36 Q24 18 16 0 Z" fill={fill} />
      <path d="M-20 12 H20 M-21 24 H21" stroke={C.redDeep} strokeWidth="2" opacity="0.6" />
      <rect x="-9" y="36" width="18" height="6" fill={C.ink} />
    </g>
  );
}

export function Pinwheel({ cx, cy, r, colors, angle = 0 }: { cx: number; cy: number; r: number; colors: string[]; angle?: number }) {
  return (
    <g>
      <rect x={cx - 3} y={cy} width="6" height={r * 3.1} fill={C.wood} />
      <g transform={`rotate(${angle} ${cx} ${cy})`}>
        {[0, 90, 180, 270].map((a, i) => (
          <path key={a} transform={`rotate(${a} ${cx} ${cy})`} d={`M${cx} ${cy} L${cx} ${cy - r} Q${cx + r * 0.55} ${cy - r * 0.62} ${cx + r * 0.72} ${cy - r * 0.02} Z`} fill={colors[i % colors.length]} />
        ))}
        <circle cx={cx} cy={cy} r={r * 0.1} fill={C.ink} />
      </g>
    </g>
  );
}

export function Heron({ x, y, s, flip, fill = C.paper }: { x: number; y: number; s: number; flip?: boolean; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M-4 0 L-8 46 M4 0 L6 46" stroke={C.ink2} strokeWidth="2.4" />
      <path d="M-30 -10 Q-10 -36 22 -22 Q30 -14 24 -4 Q4 6 -30 -10 Z" fill={fill} />
      <path d="M14 -24 Q8 -52 20 -64 Q30 -72 34 -66" stroke={fill} strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="34" cy="-67" r="6" fill={fill} />
      <path d="M38 -69 L60 -64 L38 -63 Z" fill={C.ochre} />
      <path d="M-30 -10 L-44 -4 L-28 -4 Z" fill={fill} />
    </g>
  );
}

export function FlyingHeron({ x, y, s, fill = C.paper }: { x: number; y: number; s: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-40 0 Q-8 -40 4 -2 Q20 -46 56 -10 Q24 -12 10 8 Q-2 4 -40 0 Z" fill={fill} />
      <path d="M8 6 Q24 8 34 4" stroke={fill} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M36 3 L52 6 L36 8 Z" fill={C.ochre} />
      <path d="M-2 6 L-30 14" stroke={C.ink2} strokeWidth="2" />
    </g>
  );
}

export function Ripples({ y, color = C.water2, count = 4, seed = 0 }: { y: number; color?: string; count?: number; seed?: number }) {
  const lines: ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const x = ((i * 137 + seed * 53) % 420) + 30;
    const yy = y + ((i * 29 + seed * 17) % 60);
    const w = 40 + ((i * 31 + seed) % 50);
    lines.push(<path key={i} d={`M${x} ${yy} q${w / 4} -6 ${w / 2} 0 t${w / 2} 0`} stroke={color} strokeWidth="4" fill="none" strokeLinecap="round" />);
  }
  return <g>{lines}</g>;
}

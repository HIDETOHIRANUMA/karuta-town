// Where each kana sits on the あいうえお chart that Japanese children learn from:
// g = consonant column (あ か さ た な は ま や ら わ), v = vowel row (a i u e o).

const COLUMNS = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や ゆ よ', 'らりるれろ', 'わ    '];

const POS = new Map<string, { g: number; v: number }>();
COLUMNS.forEach((col, g) => [...col].forEach((ch, v) => ch !== ' ' && POS.set(ch, { g, v })));

export function chartPosition(kana: string): { g: number; v: number } | null {
  return POS.get(kana) ?? null;
}

export const CHART_COLUMNS = COLUMNS.length;

export interface DieResult { sides: number; value: number; kept: boolean }
export interface RollResult {
  expr: string;
  total: number;
  dice: DieResult[];
  modifier: number;
  natural: number | null;
  crit: boolean;
  fumble: boolean;
}
export type Adv = 'normal' | 'vantagem' | 'desvantagem';
export type Rng = (max: number) => number;

const defaultRng: Rng = (max) => 1 + Math.floor(Math.random() * max);

interface ParsedTerm { sign: 1 | -1; count: number; sides: number; keep?: { mode: 'kh' | 'kl'; n: number }; flat?: number }

const TERM = /([+-])?(?:(\d*)d(\d+|%)(?:(kh|kl|k)(\d+))?|(\d+))/y;

export function parseDice(exprRaw: string): ParsedTerm[] | null {
  const expr = exprRaw.toLowerCase().replace(/\s+/g, '');
  if (!expr || expr.length > 80) return null;
  const terms: ParsedTerm[] = [];
  let pos = 0;
  let totalDice = 0;
  while (pos < expr.length) {
    TERM.lastIndex = pos;
    const m = TERM.exec(expr);
    if (!m || m[0].length === 0) return null;
    if (terms.length > 0 && !m[1]) return null;
    const sign: 1 | -1 = m[1] === '-' ? -1 : 1;
    if (m[6] !== undefined) {
      const flat = Number(m[6]);
      if (flat > 1000) return null;
      terms.push({ sign, count: 0, sides: 0, flat });
    } else {
      const count = m[2] === '' || m[2] === undefined ? 1 : Number(m[2]);
      const sides = m[3] === '%' ? 100 : Number(m[3]);
      if (count < 1 || count > 50 || sides < 2 || sides > 1000) return null;
      totalDice += count;
      const t: ParsedTerm = { sign, count, sides };
      if (m[4]) {
        const n = Number(m[5]);
        if (!(n >= 1 && n <= count)) return null;
        t.keep = { mode: m[4] === 'kl' ? 'kl' : 'kh', n };
      }
      terms.push(t);
    }
    pos = TERM.lastIndex;
  }
  if (totalDice > 60) return null;
  return terms.length ? terms : null;
}

export const isValidDice = (expr: string): boolean => parseDice(expr) !== null;

export function applyAdvantage(expr: string, adv: Adv): string {
  if (adv === 'normal') return expr;
  const k = adv === 'vantagem' ? 'kh1' : 'kl1';
  return expr.replace(/(^|[+-])1?d20(?![0-9k])/i, `$12d20${k}`);
}

export function rollDice(expr: string, rng: Rng = defaultRng, lucky = false): RollResult | null {
  const terms = parseDice(expr);
  if (!terms) return null;
  const dice: DieResult[] = [];
  let total = 0;
  let modifier = 0;
  let natural: number | null = null;
  for (const t of terms) {
    if (t.flat !== undefined) {
      modifier += t.sign * t.flat;
      continue;
    }
    const values = Array.from({ length: t.count }, () => {
      let v = rng(t.sides);
      if (lucky && t.sides === 20 && v === 1) v = rng(t.sides);
      return v;
    });
    let keptIdx = new Set(values.map((_, i) => i));
    if (t.keep) {
      const keep = t.keep;
      const order = values.map((v, i) => ({ v, i })).sort((a, b) => (keep.mode === 'kh' ? b.v - a.v : a.v - b.v));
      keptIdx = new Set(order.slice(0, keep.n).map((o) => o.i));
    }
    const singleD20 = t.sides === 20 && (t.keep ? t.keep.n === 1 : t.count === 1);
    values.forEach((v, i) => {
      const kept = keptIdx.has(i);
      dice.push({ sides: t.sides, value: v, kept });
      if (!kept) return;
      total += t.sign * v;
      if (singleD20 && natural === null) natural = v;
    });
  }
  total += modifier;
  return {
    expr: expr.replace(/\s+/g, ''),
    total,
    dice,
    modifier,
    natural,
    crit: natural === 20,
    fumble: natural === 1,
  };
}

export function critDamage(expr: string): string {
  return expr.replace(/(\d*)d(\d+)/gi, (_m, c: string, s: string) => `${(c === '' ? 1 : Number(c)) * 2}d${s}`);
}

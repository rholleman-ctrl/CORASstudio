/**
 * @fileoverview Pure parser en interval-rekenkunde voor CORAS-kansen en frequenties.
 * Geen DOM-afhankelijkheden; direct unit-testbaar in Node.js.
 */

const UNIT_TO_YEARS = {
  y: 1,
  yr: 1,
  year: 1,
  j: 1,
  m: 1 / 12,
  mo: 1 / 12,
  w: 1 / 52,
  d: 1 / 365,
};

const EPS = 1e-9;

export function parseLikelihood(rawInput, scale = []) {
  if (rawInput === null || rawInput === undefined) return null;
  const cleaned = String(rawInput).trim();
  if (!cleaned) return null;

  const inner = cleaned.startsWith('[') && cleaned.endsWith(']') && !cleaned.includes(',')
    ? cleaned.slice(1, -1).trim()
    : cleaned;

  // 1. Frequentie-notatie: bijv. "5:10y", "20:1y", "2:1m"
  const freqMatch = inner.match(/^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]+)$/);
  if (freqMatch) {
    const count = Number(freqMatch[1]);
    const period = Number(freqMatch[2]);
    const unit = freqMatch[3].toLowerCase();
    const yearsPerUnit = UNIT_TO_YEARS[unit];
    if (yearsPerUnit && period > 0) {
      const perYear = count / (period * yearsPerUnit);
      return { kind: 'frequency', min: perYear, max: perYear, maxOpen: false, raw: cleaned };
    }
  }

  // 2. Expliciet interval: bijv. "[2, 5)" of "[0.2, 0.4]"
  const intervalMatch = cleaned.match(/^(\[|\()\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?|∞|inf|infinity)\s*(\]|\))$/i);
  if (intervalMatch) {
    const min = Number(intervalMatch[2]);
    const maxRaw = intervalMatch[3].toLowerCase();
    const max = (maxRaw === '∞' || maxRaw === 'inf' || maxRaw === 'infinity') ? Infinity : Number(maxRaw);
    const maxOpen = intervalMatch[4] === ')';
    return { kind: 'interval', min, max, maxOpen, raw: cleaned };
  }

  // 3. Percentage: bijv. "20%"
  const pctMatch = inner.match(/^(\d+(?:\.\d+)?)\s*%$/);
  if (pctMatch) {
    const p = Number(pctMatch[1]) / 100;
    return { kind: 'probability', min: p, max: p, maxOpen: false, raw: cleaned };
  }

  // 4. Numerieke kans of frequentie: bijv. "0.2" of "0.5"
  if (/^\d+(?:\.\d+)?$/.test(inner)) {
    const val = Number(inner);
    const kind = val <= 1 ? 'probability' : 'frequency';
    return { kind, min: val, max: val, maxOpen: false, raw: cleaned };
  }

  // 5. Kwalitatieve schaalwaarde: bijv. "rare", "unlikely"
  const lower = inner.toLowerCase();
  const entry = scale.find((s) => s.label.toLowerCase() === lower);
  if (entry) {
    const max = entry.max === 'Infinity' || entry.max === null ? Infinity : Number(entry.max);
    return {
      kind: 'interval',
      min: Number(entry.min),
      max,
      maxOpen: max !== Infinity,
      raw: cleaned,
    };
  }

  return null;
}

export function multiplyIntervals(freq, prob) {
  const min = freq.min * prob.min;
  const max = (freq.max === Infinity || prob.max === Infinity)
    ? Infinity
    : freq.max * prob.max;
  return {
    kind: 'interval',
    min,
    max,
    maxOpen: Boolean(freq.maxOpen || prob.maxOpen),
    raw: '',
  };
}

export function combineIncomingIntervals(intervals) {
  if (intervals.length === 0) return null;
  if (intervals.length === 1) return { ...intervals[0] };

  let min = 0;
  let max = 0;
  let maxOpen = false;
  for (const iv of intervals) {
    if (iv.min > min) min = iv.min;
    max = (max === Infinity || iv.max === Infinity) ? Infinity : max + iv.max;
    if (iv.maxOpen) maxOpen = true;
  }
  return { kind: 'interval', min, max, maxOpen, raw: '' };
}

export function intervalsOverlap(a, b) {
  if (a.max < b.min - EPS) return false;
  if (b.max < a.min - EPS) return false;
  if (Math.abs(a.max - b.min) <= EPS && a.maxOpen) return false;
  if (Math.abs(b.max - a.min) <= EPS && b.maxOpen) return false;
  return true;
}

export function formatPerYear(val) {
  if (val === Infinity) return '∞';
  if (Math.abs(val) < EPS) return '0';
  if (val >= 1) {
    const rounded = Math.round(val * 100) / 100;
    return `${rounded}:1y`;
  }
  const per10 = Math.round(val * 10 * 100) / 100;
  if (Math.abs(per10 - Math.round(per10)) < 1e-6 && per10 >= 1) {
    return `${Math.round(per10)}:10y`;
  }
  return `${Math.round(val * 1000) / 1000}:1y`;
}

export function formatInterval(iv) {
  if (!iv) return '—';
  if (Math.abs(iv.min - iv.max) <= EPS) {
    return formatPerYear(iv.min);
  }
  const hi = iv.max === Infinity ? '∞' : formatPerYear(iv.max);
  const close = iv.maxOpen || iv.max === Infinity ? ')' : ']';
  return `[${formatPerYear(iv.min)}, ${hi}${close}`;
}

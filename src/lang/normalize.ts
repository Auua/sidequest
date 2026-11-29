import { toHiragana } from 'wanakana'

export type AcceptedAnswer = { raw: string; norm: string; readingNorm: string }

export function normalizeAnswer(s: string): string {
  return toHiragana(s.normalize('NFKC').toLowerCase(), { convertLongVowelMark: false }).replace(/[\s。、，,．.！!？?「」『』…~〜・]/g, '')
}

export function matchAnswer(input: string, accepted: AcceptedAnswer[]): boolean {
  const n = normalizeAnswer(input)
  if (!n) return false
  return accepted.some((a) => a.norm === n || a.readingNorm === n)
}

// Node-only: loads the kuromoji dictionary from disk.
import kuromoji from 'kuromoji'
import type { Tokenizer, IpadicFeatures } from 'kuromoji'
import type { Token } from '../content/compiled'
import { hira } from './dict'
import { splitRuby } from './ruby'

const NON_CONTENT = new Set(['助詞', '助動詞', '記号'])

let cached: Promise<Tokenizer<IpadicFeatures>> | undefined

export function getTokenizer(): Promise<Tokenizer<IpadicFeatures>> {
  cached ??= new Promise((resolve, reject) => {
    kuromoji.builder({ dicPath: 'node_modules/kuromoji/dict' }).build((err, tk) => {
      if (err) reject(err)
      else resolve(tk)
    })
  })
  return cached
}

function makeToken(surface: string, reading: string, base: string, pos: string, posDetail: string): Token {
  return {
    surface, reading, base, pos, posDetail,
    content: !NON_CONTENT.has(pos),
    ruby: splitRuby(surface, reading),
  }
}

export function tokenize(t: Tokenizer<IpadicFeatures>, text: string, overrides: Record<string, string | { reading: string; pos?: string }> = {}): Token[] {
  const toks = t.tokenize(text).map((k) => {
    const r = hira(k.reading && k.reading !== '*' ? k.reading : k.surface_form)
    const base = k.basic_form && k.basic_form !== '*' ? k.basic_form : k.surface_form
    return makeToken(k.surface_form, r, base, k.pos, k.pos_detail_1)
  })
  const keys = Object.keys(overrides)
  if (keys.length === 0) return toks
  const maxLen = Math.max(...keys.map((k) => k.length))
  const out: Token[] = []
  for (let i = 0; i < toks.length; ) {
    // greedy: prefer the longest run of tokens matching an override key (runs longer than every key cannot match)
    const first = toks[i]!
    let best: { j: number; surface: string; reading: string } | undefined
    let surface = ''
    for (let j = i + 1; j <= toks.length; j++) {
      surface += toks[j - 1]!.surface
      if (surface.length > maxLen) break
      const o = overrides[surface]
      if (o !== undefined && (typeof o === 'string' || o.pos === undefined || o.pos === first.pos)) {
        best = { j, surface, reading: typeof o === 'string' ? o : o.reading }
      }
    }
    if (!best) {
      out.push(toks[i++]!)
      continue
    }
    out.push(best.j - i === 1
      ? makeToken(best.surface, best.reading, first.base, first.pos, first.posDetail)
      : makeToken(best.surface, best.reading, best.surface, first.pos, first.posDetail))
    i = best.j
  }
  return out
}

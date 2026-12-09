// Node-only: loads the kuromoji dictionary from disk.
import kuromoji from 'kuromoji'
import type { Tokenizer, IpadicFeatures } from 'kuromoji'
import { toHiragana } from 'wanakana'
import type { Token } from '../content/compiled'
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
    const r = k.reading && k.reading !== '*' ? toHiragana(k.reading, { convertLongVowelMark: false }) : toHiragana(k.surface_form, { convertLongVowelMark: false })
    const base = k.basic_form && k.basic_form !== '*' ? k.basic_form : k.surface_form
    return makeToken(k.surface_form, r, base, k.pos, k.pos_detail_1)
  })
  const keys = Object.keys(overrides)
  if (keys.length === 0) return toks
  const out: Token[] = []
  for (let i = 0; i < toks.length; ) {
    let merged = false
    // greedy: prefer the longest run of tokens matching an override key
    for (let j = toks.length; j > i; j--) {
      const surface = toks.slice(i, j).map((x) => x.surface).join('')
      const o = overrides[surface]
      const first = toks[i]!
      if (o !== undefined && (typeof o === 'string' || o.pos === undefined || o.pos === first.pos)) {
        const reading = typeof o === 'string' ? o : o.reading
        out.push(j - i === 1
          ? makeToken(surface, reading, first.base, first.pos, first.posDetail)
          : makeToken(surface, reading, surface, first.pos, first.posDetail))
        i = j
        merged = true
        break
      }
    }
    if (!merged) out.push(toks[i++]!)
  }
  return out
}

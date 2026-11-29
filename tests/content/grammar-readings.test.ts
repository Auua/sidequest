// Grammar notes are tokenized without quest readings, so their Japanese must avoid words kuromoji misreads.
import { readdirSync, readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Tokenizer, IpadicFeatures } from 'kuromoji'
import { getTokenizer, tokenize } from '../../src/lang/tokenizer'
import { parseGrammarYaml } from '../../src/content/schema'

let tk: Tokenizer<IpadicFeatures>
beforeAll(async () => {
  tk = await getTokenizer()
}, 60000)

const notes = readdirSync('content/grammar').filter((f) => f.endsWith('.yaml')).map((f) => parseGrammarYaml(readFileSync(`content/grammar/${f}`, 'utf8')))

describe('grammar note readings', () => {
  it.each(notes.map((g) => [g.id, g] as const))('%s: no て形 read as てかたち', (_id, g) => {
    for (const text of [g.title, g.pattern, g.ja, ...g.examples.map((e) => e.ja)]) {
      const reading = tokenize(tk, text).map((t) => t.reading).join('')
      expect(reading, text).not.toContain('てかたち')
    }
  })
})

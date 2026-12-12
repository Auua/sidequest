// C1: the review card and the word popup show the sense the scene means (lookup on the dictionary form, `senses:` pins).
import { beforeAll, describe, expect, it } from 'vitest'
import type { CompileResult } from '../../src/content/compiler'
import { srsItemFor } from '../../src/srs/items'
import { compileFixtureResult, fixtureCtx } from '../helpers/compile'

const quest = (header: string, nodes: string) => `
id: fixture-senses
title: テスト
review: unreviewed
${header}
start: a
nodes:
${nodes}
  z:
    type: end
`
const line = (id: string, text: string, words: string[], next: string) => `
  ${id}:
    type: line
    text: ${text}
    source: authored
    hints: { ja: はい。, note: はい。, en: Yes. }
    teach: { words: [${words.join(', ')}] }
    next: ${next}
`

/** The SRS card a teach word of node `nodeId` gets. */
function card(r: CompileResult, nodeId: string, word: string) {
  const n = r.quest.nodes[nodeId]
  if (!n || !('text' in n) || !n.text) throw new Error(`no text on ${nodeId}`)
  return srsItemFor(`word:${word}`, { sentence: n.text, en: '', questId: r.quest.id, dict: r.dict, grammar: {} })
}
const errors = (r: CompileResult) => r.issues.filter((i) => i.level === 'error').map((i) => i.message)

beforeAll(async () => {
  await fixtureCtx()
}, 60000)

describe('lookup through the compiler (C1a)', () => {
  it('a conjugated verb is linked through its dictionary-form reading (空いてる → あく)', async () => {
    const r = await compileFixtureResult(quest('', line('a', '今日は空いてる？', ['空く'], 'z')))
    expect(card(r, 'a', '空く')).toMatchObject({ reading: 'あく', meaning: 'to open (e.g. doors)' })
  })
  it('a kana-only word gets the usually-kana entry (かご → basket)', async () => {
    const r = await compileFixtureResult(quest('', line('a', 'かごを持つ。', ['かご'], 'z')))
    expect(card(r, 'a', 'かご')?.meaning).toBe('basket (shopping, etc.), cage')
  })
})

describe('senses: pins (C1b, C1d)', () => {
  it('a pinned id and sense number set the card and the popup sense', async () => {
    const r = await compileFixtureResult(quest('readings: { 空い: すい }\nsenses: { 空く: { id: 1586265, sense: 2 } }', line('a', 'お腹が空いた。', ['空く'], 'z')))
    expect(card(r, 'a', '空く')).toMatchObject({ reading: 'すく', meaning: 'to be hungry' })
    const n = r.quest.nodes.a
    const t = n && 'text' in n ? n.text?.tokens.find((x) => x.base === '空く') : undefined
    expect(t).toMatchObject({ dictId: '1586265', sense: 1 })
  })
  it('a pin also links a particle-like teach word (ずつ)', async () => {
    const r = await compileFixtureResult(quest('senses: { ずつ: "2006560" }', line('a', '一つずつ。', ['ずつ'], 'z')))
    expect(card(r, 'a', 'ずつ')).toMatchObject({ reading: 'ずつ', meaning: 'apiece, each' })
    expect(errors(r)).toEqual([])
  })
  it('an authored gloss stands in for a missing dictionary entry', async () => {
    const r = await compileFixtureResult(quest('senses: { ほくほく: { gloss: "soft and flaky (potatoes)" } }', line('a', 'ほくほくだ。', ['ほくほく'], 'z')))
    expect(card(r, 'a', 'ほくほく')?.meaning).toBe('soft and flaky (potatoes)')
    expect(errors(r)).toEqual([])
  })
  it('a teach word without entry or gloss is an error', async () => {
    const r = await compileFixtureResult(quest('', line('a', 'ほくほくだ。', ['ほくほく'], 'z')))
    expect(errors(r)).toContainEqual(expect.stringContaining('teach word "ほくほく" has no dictionary entry'))
  })
  it('unknown ids and out-of-range senses are errors; unused pins are warnings', async () => {
    const r = await compileFixtureResult(
      quest('senses: { 空く: { id: 1586265, sense: 9 }, かご: 424242, 未使用: { gloss: x } }', line('a', 'お腹が空いた。かごだ。', ['空く'], 'z')),
    )
    expect(errors(r)).toContainEqual(expect.stringContaining('senses.空く: JMdict 1586265 has 2 senses, not 9'))
    expect(errors(r)).toContainEqual(expect.stringContaining('senses.かご: unknown JMdict id 424242'))
    expect(r.issues.filter((i) => i.level === 'warning').map((i) => i.message)).toContainEqual(expect.stringContaining('senses.未使用: matches no word'))
  })
})

describe('card reading honours readings: (C1e)', () => {
  it('an override picks that reading over the entry’s first kana', async () => {
    const r = await compileFixtureResult(quest('readings: { 今日: こんにち }', line('a', '今日は寒い。', ['今日'], 'z')))
    expect(card(r, 'a', '今日')?.reading).toBe('こんにち')
  })
  it('without an override the first kana stays', async () => {
    const r = await compileFixtureResult(quest('', line('a', '今日は寒い。', ['今日'], 'z')))
    expect(card(r, 'a', '今日')?.reading).toBe('きょう')
  })
})

describe('readings: overrides on inflected tokens', () => {
  const warnings = (r: CompileResult) => r.issues.filter((i) => i.level === 'warning').map((i) => i.message)
  it('warns when the key matches an inflected token', async () => {
    const r = await compileFixtureResult(quest('readings: { 空い: すい }', line('a', 'お腹が空いた。', ['空く'], 'z')))
    expect(warnings(r)).toContainEqual(expect.stringContaining('readings "空い" overrides an inflected token (base "空く"); its card will show the base word'))
  })
  it('does not warn when the surface is the dictionary form', async () => {
    const r = await compileFixtureResult(quest('readings: { 空く: すく }', line('a', '空く。', ['空く'], 'z')))
    expect(warnings(r).filter((m) => m.includes('readings'))).toEqual([])
  })
  it('a base in the override silences the warning and sets the base word', async () => {
    const r = await compileFixtureResult(quest('readings: { 空い: { reading: すい, base: 空く, baseReading: すく } }', line('a', 'お腹が空いた。', ['空く'], 'z')))
    expect(warnings(r).filter((m) => m.includes('readings'))).toEqual([])
  })
})

describe('readings: { reading, base } sets the base word', () => {
  const tok = (r: CompileResult, base: string) => {
    const n = r.quest.nodes.a
    return n && 'text' in n ? n.text?.tokens.find((x) => x.base === base) : undefined
  }
  it('通っ with base 通る gives the card 通る / とおる', async () => {
    const r = await compileFixtureResult(quest('readings: { 通っ: { reading: とおっ, base: 通る } }', line('a', '道を通った。', ['通る'], 'z')))
    expect(tok(r, '通る')).toMatchObject({ surface: '通っ', reading: 'とおっ', base: '通る' })
    expect(card(r, 'a', '通る')).toMatchObject({ reading: 'とおる', label: '通る' })
  })
  it('a baseReading picks the entry reading (空い → 空く あく)', async () => {
    const r = await compileFixtureResult(quest('readings: { 空い: { reading: あい, base: 空く, baseReading: あく } }', line('a', '店が空いた。', ['空く'], 'z')))
    expect(card(r, 'a', '空く')).toMatchObject({ reading: 'あく', meaning: 'to open (e.g. doors)' })
  })
  it('a plain string override is unchanged', async () => {
    const r = await compileFixtureResult(quest('readings: { 通っ: とおっ }', line('a', '道を通った。', ['通る'], 'z')))
    const n = r.quest.nodes.a
    const t = n && 'text' in n ? n.text?.tokens.find((x) => x.surface === '通っ') : undefined
    expect(t).toMatchObject({ reading: 'とおっ', base: '通る' })
    expect(r.issues.filter((i) => i.message.includes('overrides an inflected token'))).toHaveLength(1)
  })
})

describe('pos guard on readings: and senses:', () => {
  const text = '連れが来た。友達を連れていく。'
  const toks = (r: CompileResult) => {
    const n = r.quest.nodes.a
    return n && 'text' in n ? (n.text?.tokens.filter((x) => x.surface === '連れ') ?? []) : []
  }
  it('pos: noun applies the override and the pin to the noun only', async () => {
    const r = await compileFixtureResult(quest('readings: { 連れ: { reading: づれ, pos: noun, base: 連れ } }\nsenses: { 連れ: { gloss: companion, pos: noun } }', line('a', text, ['連れ'], 'z')))
    const [noun, verb] = toks(r)
    expect(noun).toMatchObject({ reading: 'づれ', base: '連れ', gloss: 'companion' })
    expect(verb).toMatchObject({ reading: 'つれ', base: '連れる' })
    expect(verb).not.toHaveProperty('gloss')
  })
  it('without pos both tokens get it (per surface)', async () => {
    const r = await compileFixtureResult(quest('readings: { 連れ: { reading: づれ, base: 連れ } }', line('a', text, ['連れ'], 'z')))
    expect(toks(r).map((t) => t.reading)).toEqual(['づれ', 'づれ'])
  })
})

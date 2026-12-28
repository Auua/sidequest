// The review card of a kanji word reads in hiragana, and a `readings:` pin wins over JMdict's first kana form (眼鏡 lists メガネ first).
import { describe, expect, it } from 'vitest'
import { buildDictIndex, type JmdictWord } from '../../src/lang/dict'
import { srsItemFor } from '../../src/srs/items'
import { compileFixtureResult } from '../helpers/compile'

const word = (id: string, kanji: string[], kana: string[]): JmdictWord => ({
  id,
  kanji: kanji.map((text) => ({ text, common: true })),
  kana: kana.map((text) => ({ text, common: true })),
  sense: [{ partOfSpeech: ['n'], gloss: [{ text: 'x' }] }],
})
// the kana order of the real JMdict entries
const dict = buildDictIndex(
  { words: [word('1', ['眼鏡'], ['メガネ', 'めがね']), word('2', ['珈琲'], ['コーヒー']), word('3', ['段ボール'], ['ダンボール', 'だんボール'])] },
  { characters: [] },
)

/** The card and the tapped token (popup) of the teach word `teach` in a one-line quest. */
async function compiled(text: string, teach: string, header = '') {
  const r = await compileFixtureResult(
    `
id: fixture-card-reading
title: テスト
review: unreviewed
${header}
start: a
nodes:
  a:
    type: line
    text: ${text}
    source: authored
    hints: { ja: はい。, note: はい。, en: Yes. }
    teach: { words: [${teach}] }
    next: z
  z:
    type: end
`,
    'f-m',
    { dict },
  )
  const n = r.quest.nodes.a
  if (n?.type !== 'line') throw new Error('no line')
  const card = srsItemFor(`word:${teach}`, { sentence: n.text, en: '', questId: r.quest.id, dict: r.dict, grammar: {} })
  return { card: card?.reading, popup: n.text.tokens.find((t) => t.base === teach)?.reading }
}

describe('card reading of a kanji word', () => {
  it('a readings: pin wins on the card and in the popup', async () => {
    expect(await compiled('眼鏡をかける。', '眼鏡', 'readings: { 眼鏡: めがね }')).toEqual({ card: 'めがね', popup: 'めがね' })
  })
  it('without a pin it is hiragana', async () => {
    expect(await compiled('眼鏡をかける。', '眼鏡')).toEqual({ card: 'めがね', popup: 'めがね' })
  })
  it('a word written in katakana keeps its katakana reading', async () => {
    expect((await compiled('メガネをかける。', 'メガネ')).card).toBe('メガネ')
  })
  it('the katakana part of a word stays katakana under a (hiragana) pin and without one', async () => {
    expect((await compiled('段ボールを開ける。', '段ボール', 'readings: { 段ボール: だんぼーる }')).card).toBe('だんボール')
    expect((await compiled('段ボールを開ける。', '段ボール')).card).toBe('だんボール')
  })
  it('a kanji word that JMdict reads only in katakana keeps it', async () => {
    expect((await compiled('珈琲を飲む。', '珈琲')).card).toBe('コーヒー')
  })
})

// Scripted playthrough of the real day36-omiyage quest (content/quests/day36/omiyage.yaml) with QuestRunner.
// Day 36, お土産: handing out the お土産 from home; Vために／Nのために, 何（なん／なに）.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day36/omiyage.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 36,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day36-omiyage playthrough', () => {
  it('good path: the box, handing out, 田中先輩, 鈴木さん, 部長, 中村さん, the note, the close', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'box'])
    expect(nodeOf(r)).toBe('how_give')
    r.choose(0)
    walk(r, ['tanaka_diet'])
    r.choose(1)
    walk(r, ['tanaka_take'])
    expect(nodeOf(r)).toBe('flavour')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('チョコです')).toEqual({ correct: false })
    expect(r.submit('ゆずです')).toEqual({ correct: true })
    walk(r, ['tanaka_yum', 'suzuki_ask'])
    expect(nodeOf(r)).toBe('suzuki_answer')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('雪の形のクッキーです')).toEqual({ correct: true })
    walk(r, ['suzuki_cheer', 'buchou'])
    r.choose(0)
    walk(r, ['nakamura'])
    expect(nodeOf(r)).toBe('nakamura_ask')
    expect(r.submit('ありがとうございます')).toEqual({ correct: false })
    expect(r.submit('これは何ですか')).toEqual({ correct: true })
    walk(r, ['nakamura_answer', 'leftovers', 'memo', 'close'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(16)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:お土産', 'word:名物', 'word:賞味期限', 'word:ダイエット', 'word:せっかく', 'word:干し柿', 'word:休憩室', 'grammar:g-tame-ni', 'grammar:g-nan-nani']),
    )
    expect(r.state.flags).toEqual({})
  })

  it('the grammar lines show ために and both readings of 何', () => {
    expect(lineText('open')).toContain('買うために')
    expect(lineText('tanaka_diet')).toContain('ダイエットのために')
    expect(lineText('suzuki_cheer')).toContain('仕事のために')
    expect(lineText('buchou')).toContain('みんなのために')
    expect(lineText('tanaka_take')).toContain('何の味')
    expect(lineText('suzuki_ask')).toContain('何ですか')
    expect(lineText('nakamura_answer')).toContain('何も')
    const reading = (id: string) => {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      return n.text.tokens.map((t) => t.reading).join('')
    }
    expect(reading('tanaka_take')).toContain('なんのあじ')
    expect(reading('suzuki_ask')).toContain('なんですか')
    expect(reading('nakamura_answer')).toContain('なにも')
  })

  it('the box label and the note are documents', () => {
    for (const id of ['box', 'memo']) {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      expect(n.style).toBe('document')
    }
    for (const s of ['雪', 'ゆず', '十二個入り', '賞味期限']) expect(lineText('box')).toContain(s)
    expect(lineText('memo')).toContain('ご自由にどうぞ')
  })

  it('slip: only the price boast gets a note, then only the two light offers', () => {
    const r = start('how_give')
    const give = choiceOf('how_give')
    const slip = give.options.findIndex((o) => o.etiquette)
    expect(give.options[slip]?.text.raw).toContain('一番高い')
    expect(give.options.filter((o) => o.etiquette).length).toBe(1)
    for (const o of give.options) if (!o.etiquette) expect(o.next).toBe('tanaka_diet')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('give_again')
    const again = choiceOf('give_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('tanaka_diet')
      expect(o.text.raw).not.toContain('高い')
    }
  })

  it('both replies to 田中先輩 and to 部長 are fine', () => {
    for (const o of choiceOf('tanaka_choice').options) expect([o.etiquette, o.next]).toEqual([undefined, 'tanaka_take'])
    for (const o of choiceOf('buchou_reply').options) expect([o.etiquette, o.next]).toEqual([undefined, 'nakamura'])
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['flavour', 'tanaka_yum'],
      ['suzuki_answer', 'suzuki_cheer'],
      ['nakamura_ask', 'nakamura_answer'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['flavour', 'ゆずのクリームが入っています'],
    ['flavour', 'ゆず味です'],
    ['suzuki_answer', '地元のお菓子です'],
    ['suzuki_answer', '実家のお土産です'],
    ['nakamura_ask', '何のお菓子ですか'],
    ['nakamura_ask', '何が入っているんですか'],
    ['nakamura_ask', 'これはなんですか'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['flavour', 'クッキーです'],
    ['flavour', 'いちごです'],
    ['suzuki_answer', 'はい'],
    ['suzuki_answer', 'ケーキです'],
    ['nakamura_ask', 'はい'],
    ['nakamura_ask', 'いただきます'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot after shigoto-hajime on day 36, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day36-omiyage')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day36.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day36-omiyage')).toBe(ids.indexOf('day36-shigoto-hajime') + 1)
    expect(ids.indexOf('day36-omiyage')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day36-omiyage')).toMatchObject({ location: 'office', time: '昼' })
  })
})

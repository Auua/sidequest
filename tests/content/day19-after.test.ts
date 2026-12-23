// Scripted playthrough of the real day19-after quest (content/quests/day19/after.yaml) with QuestRunner.
// Day 19 at night, after the 忘年会: LINE with ハルト (f-m only). The late reply (etiquette), the toast, すごいでしょ？
// (普通形でしょう？), drinks (あまり review), the second party per nijikai (day19-bonenkai), a secret for Saturday, a call on Sunday.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day19/after.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 19,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day19-after playthrough', () => {
  it('after the karaoke: late home, a good reply, すごいでしょ？, あまり, the second party, Sunday call, おやすみ', () => {
    const r = new QuestRunner(quest, fresh({ nijikai: true }))
    walk(r, ['home_late'])
    expect(nodeOf(r)).toBe('reply_choice')
    r.choose(0)
    expect(r.state.relationships.partner).toBe(1)
    walk(r, ['haruto_bonenkai'])
    expect(nodeOf(r)).toBe('toast_tell')
    r.choose(0)
    walk(r, ['haruto_toast'])
    expect(nodeOf(r)).toBe('stumble')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('一回も噛まなかったよ。すごいでしょ？')).toEqual({ correct: true })
    walk(r, ['haruto_proud'])
    expect(nodeOf(r)).toBe('drinks')
    expect(r.submit('あまり飲んでないよ。ウーロン茶にした')).toEqual({ correct: true })
    walk(r, ['nijikai_ask'])
    expect(nodeOf(r)).toBe('go_choice')
    r.choose(1)
    walk(r, ['go_reply'])
    expect(nodeOf(r)).toBe('tomorrow')
    r.choose(1)
    walk(r, ['tomorrow_reply'])
    expect(nodeOf(r)).toBe('call_offer')
    r.choose(0)
    walk(r, ['call_reply'])
    expect(nodeOf(r)).toBe('goodnight')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('ありがとう、おやすみ')).toEqual({ correct: true })
    walk(r, ['stamp_out'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['暖房', '返事', '緊張', '噛む', '絶対', '二日酔い', '二次会', '無事', '秘密', '楽しみ', '相談', 'スタンプ']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    expect(taught.some((t) => t.includes('g-deshou-q'))).toBe(true)
  })

  it('went home (or nijikai unset): early home, home_choice and home_reply', () => {
    for (const flags of [{ nijikai: false }, {}] as StoryState['flags'][]) {
      const r = new QuestRunner(quest, fresh(flags))
      walk(r, ['home_early'])
      expect(nodeOf(r)).toBe('reply_choice')
      const n = start('nijikai_ask', flags)
      walk(n, ['nijikai_ask'])
      expect(nodeOf(n)).toBe('home_choice')
      n.choose(0)
      walk(n, ['home_reply'])
      expect(nodeOf(n)).toBe('tomorrow')
    }
  })

  it('slip: replying hours late with no word gets a note, then only the two good replies, no partner point', () => {
    const r = start('reply_choice')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    const again = quest.nodes.reply_again
    if (again?.type !== 'choice') throw new Error('reply_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette)).toBe(true)
    r.choose(1)
    expect(nodeOf(r)).toBe('haruto_bonenkai')
    expect(r.state.relationships.partner).toBeUndefined()
  })

  it.each([
    '一回も噛まなかったよ',
    'うん、ちゃんと言えた',
    '緊張したけど、ちゃんと言えたよ',
    '噛まずに言えた',
    '一回も噛んでないよ',
    '一回も噛まなかったよ。すごいよね？',
  ])('plain good news (%s) branches to haruto_plain, which models すごいでしょ？, then rejoins', (answer) => {
    const r = start('stumble')
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, ['haruto_plain'])
    expect(nodeOf(r)).toBe('drinks')
  })

  it('でしょう？ is modelled by ハルト (だろ？) and in her option, and the target is in the hints', () => {
    expect(textOf('haruto_toast')).toContain('緊張するだろ？')
    expect(textOf('haruto_plain')).toContain('すごいでしょ？')
    expect(textOf('haruto_plain')).not.toContain('一回も？') // fits every plain answer, not only 一回も噛まなかった
    expect(textOf('reply_again')).not.toContain('二時間') // the early path is home before 10時, under two hours after 8時
    expect(textOf('go_reply')).toContain('混んでただろ？')
    expect(textOf('tomorrow_reply')).toContain('プレゼントだろ？')
    const tomorrow = quest.nodes.tomorrow
    if (tomorrow?.type !== 'choice') throw new Error('tomorrow')
    expect(tomorrow.options.some((o) => o.text.raw.includes('クリスマスでしょ？'))).toBe(true)
    expect(inputOf('stumble').hints.ja.raw).toContain('すごいでしょ？')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['stumble', 'drinks', 'goodnight']) {
      const n = inputOf(id)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next)
        }
      }
    }
  })

  it.each([
    ['stumble', 'うん'],
    ['stumble', '噛んだ'],
    ['stumble', 'すごい'],
    ['stumble', '上手でしょ'],
    ['drinks', 'うん'],
    ['drinks', '飲みすぎた'],
    ['goodnight', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, meets the authoring minimums and has its home slot before the review on day 19', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day19-after')
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const day = parseDayYaml(readFileSync('content/days/day19.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day19-after')).toBeGreaterThan(ids.indexOf('day19-bonenkai'))
    expect(ids.indexOf('day19-after')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day19-after')).toMatchObject({ location: 'home', time: '夜' })
  }, 120000)
})

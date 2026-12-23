// Scripted playthrough of the real day22-mama-call quest (content/quests/day22/mama-call.yaml) with QuestRunner.
// Day 22, 夜 at home: 母 phones about おせち. Typed 夜になると、すごく寒い and 冷蔵庫に入れると、何日ぐらい持つ？ (the ～と
// target) with their plain branches, the おせち slip, the osechi_dish flag, and return_day (31 → help_late).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day22/mama-call.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 22,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day22-mama-call playthrough', () => {
  it('main path: 夜になると寒い, 伊達巻, 冷蔵庫に入れると何日ぐらい持つ？, return_day unset → cooking together', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['ring'])
    r.choose(0)
    walk(r, ['mama_hi', 'dad_cards'])
    expect(r.submit('夜になると、すごく寒い')).toEqual({ correct: true })
    walk(r, ['cold_main'])
    expect(nodeOf(r)).toBe('osechi_what')
    r.choose(0)
    walk(r, ['wish_datemaki', 'juubako', 'leftover'])
    expect(r.submit('冷蔵庫に入れると、何日ぐらい持つ？')).toEqual({ correct: true })
    walk(r, ['keep_answer', 'help_together', 'bye'])
    r.choose(0)
    walk(r, ['after'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.osechi_dish).toBe('datemaki')

    const taught = r.state.taughtToday
    for (const w of ['鳴る', 'おせち料理', '準備', 'やっと', '冷える', '凍る', '伊達巻', '焼く', '大晦日', '重箱', '詰める', '三が日', '持つ', '分ける', '冷蔵庫', '早め', '一緒', '切る', '静か', '思い出す']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-to-shizen', 'g-futsuu-gimon', 'g-te-oku']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: plain 寒い, the slip, 煮しめ, the plain question, return_day 31 → help_late', () => {
    const r = new QuestRunner(other, fresh({ return_day: 31 }))
    walk(r, ['ring'])
    r.choose(1)
    walk(r, ['mama_hi', 'dad_cards'])
    expect(r.submit('うん、寒い')).toEqual({ correct: true })
    walk(r, ['cold_plain'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('osechi_again')
    r.choose(1)
    walk(r, ['wish_nishime', 'juubako', 'leftover'])
    expect(r.submit('何日ぐらい持つ？')).toEqual({ correct: true })
    walk(r, ['keep_plain', 'help_late', 'bye'])
    r.choose(1)
    walk(r, ['after'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.osechi_dish).toBe('nishime')
    const taught = r.state.taughtToday
    for (const w of ['急に', '黙る', '煮しめ', '代わり']) expect(taught.some((t) => t.includes(w)), w).toBe(true)
  })

  it.each([28, 29, 30])('return_day %i → help_together', (d) => {
    const r = new QuestRunner({ ...quest, start: 'when' }, fresh({ return_day: d }))
    expect(nodeOf(r)).toBe('help_together')
  })

  it('the slip: one etiquette option, then only the two dishes', () => {
    const what = quest.nodes.osechi_what
    if (what?.type !== 'choice') throw new Error('osechi_what')
    expect(what.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(what.options[2]?.etiquette).toBeTruthy()
    const again = quest.nodes.osechi_again
    if (again?.type !== 'choice') throw new Error('osechi_again')
    expect(again.options.map((o) => o.next)).toEqual(['wish_datemaki', 'wish_nishime'])
    expect(again.options.every((o) => !o.etiquette)).toBe(true)
  })

  it('keeps 母, 父 and the おせち consistent with canon', () => {
    expect(textOf(quest, 'ring')).toContain('土曜日にも電話があった')
    expect(textOf(quest, 'dad_cards')).toContain('昨日やっと全部書いた')
    expect(textOf(quest, 'juubako')).toContain('重箱に詰めて、寒い部屋に置いておくと、三が日はちゃんと持つ')
    for (const [id, n] of Object.entries(quest.nodes)) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(textOf(quest, id)).not.toMatch(/ハルト|ユイ/)
  })

  it.each([
    ['ask_cold', '昼は大丈夫だけど、夜になると寒い', 'cold_main'],
    ['ask_cold', '夜になると冷えるよ', 'cold_main'],
    ['ask_cold', '暗くなると、すごく冷える', 'cold_main'],
    ['ask_cold', '夜はすごく冷える', 'cold_plain'],
    ['ask_keep', '冷蔵庫だと、いつまで持つ？', 'keep_answer'],
    ['ask_keep', '冷蔵庫に入れたら、何日ぐらい持つ？', 'keep_plain'],
    ['ask_keep', 'いつまで大丈夫？', 'keep_plain'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['ask_cold', 'ask_keep']) {
        const n = inputOf(q, id)
        const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
        for (const [answers, next] of groups) {
          for (const a of answers) {
            for (const typed of [a.raw, a.readingNorm]) {
              const r = start(id, q)
              expect(r.submit(typed), typed).toEqual({ correct: true })
              expect(nodeOf(r), typed).toBe(next)
            }
          }
        }
      }
    }
  })

  it.each([
    ['ask_cold', 'うん'],
    ['ask_cold', '寒くない'],
    ['ask_cold', '夜になると'],
    ['ask_keep', 'うん'],
    ['ask_keep', '冷蔵庫に入れると'],
    ['ask_keep', 'ありがとう'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its home 夜 slot after the handover, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day22-mama-call')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day22.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day22-mama-call')).toBeGreaterThan(ids.indexOf('day22-handover'))
    expect(ids.indexOf('day22-mama-call')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day22-mama-call')).toMatchObject({ location: 'home', time: '夜' })
  }, 120000)
})

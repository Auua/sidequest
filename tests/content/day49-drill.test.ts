// Scripted playthrough of the real day49-drill quest (content/quests/day49/drill.yaml) with QuestRunner.
// Day 49, 朝 at 中央公園 (Sun 17 Jan): the town's disaster drill with 山口さん. The extinguisher (届くまでに／来るまで),
// the 119／110 quiz (110 is the slip → quiz_wrong), a typed practice 119 call (火事です), a typed 110 question (警察です
// branches to police_named), the 非常持ち出し袋 from day 8, a typed shelter answer (中央小学校です: N1はN2です).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day49/drill.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 49,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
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
const OPENING = ['arrive', 'program', 'yamaguchi_hi', 'reception', 'ext1', 'ext2', 'try']

describe('day49-drill playthrough', () => {
  it('main path: 119 right, 火事です, 110番です, 中央小学校です; no flags', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, OPENING)
    r.choose(0)
    walk(r, ['quiz_right'])
    expect(r.submit('火事です。台所から火が出ました')).toEqual({ correct: true })
    walk(r, ['call_ok'])
    expect(r.submit('110番です')).toEqual({ correct: true })
    walk(r, ['police_ok', 'bag_check', 'bag_mine'])
    expect(r.submit('避難所は中央小学校です')).toEqual({ correct: true })
    walk(r, ['shelter_ok', 'walk', 'home'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    for (const w of ['防災', '訓練', '非常持ち出し袋', '受付', '避難所', '体験', '消火器', '抜く', '握る', '天井', '届く', '逃げる', '消防車', '安全', '的', '火事', '警察', '救急車', '間違える', '住所', '盗む', '泥棒', '助け', '体育館', '非常食']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-basho-desu', 'g-made-madeni', 'g-te-oku', 'g-te-yokatta', 'g-naide-kudasai']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: the 110 slip, then 警察です → police_named (other profile)', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, OPENING)
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['quiz_wrong'])
    expect(r.submit('火事です')).toEqual({ correct: true })
    walk(r, ['call_ok'])
    expect(r.submit('警察に電話します')).toEqual({ correct: true })
    walk(r, ['police_named', 'police_ok', 'bag_check', 'bag_mine'])
    expect(r.submit('中央小学校って書いてありました')).toEqual({ correct: true })
    walk(r, ['shelter_ok', 'walk', 'home'])
    expect(r.view().kind).toBe('end')
  })

  it('the quiz: one etiquette option (110), and both lines say 119 is fire and ambulance (ruling 7)', () => {
    const c = quest.nodes.quiz
    if (c?.type !== 'choice') throw new Error('quiz')
    expect(c.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(c.options[1]?.text.raw).toContain('110')
    for (const id of ['quiz_wrong', 'quiz_right']) {
      expect(textOf(id)).toContain('火事も救急車も、119番です')
      expect(textOf(id)).toContain('110番')
    }
    expect(textOf('police_ok')).toContain('警察の110番')
  })

  it('teaches N1はN2です and まで／までに in its own text, and keeps canon (day-8 bag, 中央公園, 九時)', () => {
    expect(textOf('reception')).toContain('テントの前です')
    expect(textOf('walk')).toContain('避難所は、中央小学校の体育館だ')
    expect(textOf('ext2')).toContain('届くまでに')
    expect(textOf('ext2')).toContain('来るまで、')
    expect(textOf('bag_check')).toContain('来るまで')
    expect(textOf('home')).toContain('なるまでに')
    expect(textOf('arrive')).toContain('非常持ち出し袋')
    expect(textOf('arrive')).toContain('中央公園')
    expect(textOf('program')).toContain('九時')
  })

  it.each([
    ['call_fire', '火事です', 'call_ok'],
    ['call_fire', 'かじです', 'call_ok'],
    ['call_fire', '台所が燃えてます', 'call_ok'],
    ['police_q', '１１０番です', 'police_ok'],
    ['police_q', 'ひゃくとおばんです', 'police_ok'],
    ['police_q', '警察です', 'police_named'],
    ['shelter_ask', 'ちゅうおうしょうがっこうです', 'shelter_ok'],
    ['shelter_ask', '公園の北です', 'shelter_ok'],
  ])('%s: %s goes to %s', (node, answer, next) => {
    const r = start(node)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['call_fire', '救急です'],
    ['call_fire', 'はい'],
    ['police_q', '119番です'],
    ['police_q', 'はい'],
    ['shelter_ask', '中央公園です'],
    ['shelter_ask', '中学校です'],
  ])('%s rejects %s', (node, answer) => {
    expect(start(node).submit(answer)).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['call_fire', 'police_q', 'shelter_ask']) {
        const n = q.nodes[id]
        if (n?.type !== 'input') throw new Error(id)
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

  it('is for every profile, meets the minimums, and its station→park 朝 slot is first on day 49', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day49-drill')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day49.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids[0]).toBe('day49-drill')
    expect(day.slots[0]).toMatchObject({ location: 'station', away: 'park', time: '朝' })
  }, 120000)
})

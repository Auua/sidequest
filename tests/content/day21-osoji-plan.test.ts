// Scripted playthrough of the real day21-osoji-plan quest (content/quests/day21/osoji-plan.yaml) with QuestRunner.
// Day 21, 昼 at home: planning the 大掃除 for Sat 26 Dec. The tips article (重曹 for grease, ゴム手袋が必要です), the typed
// 重曹が要る (ゴム手袋／洗剤 branch and rejoin), the typed 新しいのが要る for the holed gloves (not needed → gloves_skip),
// the balcony choice (hosing it down is the slip), the typed number of bin bags, and the shopping list for day21-supermarket.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day21/osoji-plan.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 21,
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
const OPENING = ['arrive', 'room', 'decide', 'article', 'plan', 'kitchen', 'sink']

describe('day21-osoji-plan playthrough', () => {
  it('main path: 重曹が要る, new gloves, the broom, twenty bags, the list on the fridge', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, OPENING)
    expect(nodeOf(r)).toBe('kitchen_q')
    expect(r.submit('重曹が要る')).toEqual({ correct: true })
    walk(r, ['kitchen_ok', 'gloves'])
    expect(r.submit('新しいのが要る')).toEqual({ correct: true })
    walk(r, ['bath', 'rags', 'balcony'])
    expect(nodeOf(r)).toBe('wash')
    r.choose(0)
    walk(r, ['balcony_ok', 'bags'])
    expect(r.submit('二十枚ぐらい要る')).toEqual({ correct: true })
    walk(r, ['bags_ok', 'list', 'finish'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['ボランティア', 'ほこり', '大掃除', '迎える', '油汚れ', '重曹', 'ゴム手袋', '必要', '荒れる', '換気扇', 'コンロ', 'べたべた', '流し', '要る', '穴', '拭く', '雑巾', '押し入れ', '落ち葉', 'ほうき', 'ゴミ袋', '貼る']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-hitsuyou-iru', 'g-te-aru', 'g-nakute-mo-ii', 'g-te-oku']) {
      expect(taught.some((t) => t.includes(g)), g).toBe(true)
    }
  })

  it('side paths: ゴム手袋 answer, gloves not needed, the slip, digits for the bags', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, OPENING)
    expect(r.submit('ゴム手袋が必要')).toEqual({ correct: true })
    walk(r, ['kitchen_gloves', 'kitchen_ok', 'gloves'])
    expect(r.submit('まだ使える')).toEqual({ correct: true })
    walk(r, ['gloves_skip', 'bath', 'rags', 'balcony'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('wash_again')
    r.choose(1)
    walk(r, ['balcony_ok', 'bags'])
    expect(r.submit('10枚')).toEqual({ correct: true })
    walk(r, ['bags_ok', 'list', 'finish'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('迷惑'))).toBe(true)
  })

  it('the slip: hosing the balcony gets a note, then only the two remaining ways', () => {
    const wash = quest.nodes.wash
    if (wash?.type !== 'choice') throw new Error('wash')
    expect(wash.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(wash.options[2]?.text.raw).toContain('ホース')
    const again = quest.nodes.wash_again
    if (again?.type !== 'choice') throw new Error('wash_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(wash.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'balcony_ok')).toBe(true)
  })

  it('shows the tips and the list the next quests use', () => {
    expect(textOf(quest, 'article')).toContain('キッチンの油汚れには、重曹が便利です')
    expect(textOf(quest, 'article')).toContain('ゴム手袋が必要です')
    expect(textOf(quest, 'sink')).toContain('置いてある')
    expect(textOf(quest, 'kitchen_ok')).toContain('スーパーのどこに')
    for (const item of ['重曹', 'ゴム手袋', 'お風呂用の洗剤', 'ゴミ袋']) expect(textOf(quest, 'list')).toContain(item)
    expect(textOf(quest, 'decide')).toContain('今度の土曜日、二十六日')
  })

  it.each([
    ['kitchen_q', '重曹', 'kitchen_ok'],
    ['kitchen_q', '重曹が必要です', 'kitchen_ok'],
    ['kitchen_q', 'じゅうそうがいる', 'kitchen_ok'],
    ['kitchen_q', '重曹を買わなきゃ', 'kitchen_ok'],
    ['kitchen_q', '重曹だっけ', 'kitchen_ok'],
    ['gloves_q', '買い替えよう', 'bath'],
    ['bags_q', '十枚ぐらい要るかな', 'bags_ok'],
    ['bags_q', '9枚', 'bags_ok'],
    ['kitchen_q', '洗剤', 'kitchen_soap'],
    ['kitchen_q', 'ゴム手袋', 'kitchen_gloves'],
    ['gloves_q', '新しいのを買わなきゃ', 'bath'],
    ['gloves_q', '捨てて新しいのを買おう', 'bath'],
    ['gloves_q', 'もう使えない', 'bath'],
    ['gloves_q', '要らない', 'gloves_skip'],
    ['gloves_q', '買わなくていい', 'gloves_skip'],
    ['bags_q', '三十枚', 'bags_ok'],
    ['bags_q', '２０枚くらいいる', 'bags_ok'],
    ['bags_q', '五十枚入り', 'bags_ok'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['kitchen_q', 'gloves_q', 'bags_q']) {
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
    ['kitchen_q', 'はい'],
    ['kitchen_q', '要る'],
    ['gloves_q', 'はい'],
    ['bags_q', 'はい'],
    ['bags_q', '十'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its home 昼 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day21-osoji-plan')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day21.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day21-osoji-plan')).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf('day21-osoji-plan')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day21-osoji-plan')).toMatchObject({ location: 'home', time: '昼' })
  }, 120000)
})

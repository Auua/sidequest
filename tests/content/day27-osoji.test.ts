// Scripted playthrough of the real day27-osoji quest (content/quests/day27/osoji.yaml) with QuestRunner.
// Day 27, 昼 at home (Sat 26 Dec): the 大掃除 in the day-21 order. The typed な-adj＋にする (部屋をきれいにする) and
// い-adj＋くする (音を小さくする) answers, the typed Nがあった (合鍵があった) answer with their branches, and story ruling 2
// (燃えないゴミ kept on the balcony until 13 Jan; putting it out today is the slip).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day27/osoji.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 27,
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
const ROOMS = ['found_ok', 'kitchen', 'kitchen_done', 'bath', 'window', 'balcony', 'floor', 'gomi', 'calendar', 'gomi_think']

describe('day27-osoji playthrough', () => {
  it('main path: きれいにする, 小さくする, 合鍵があった, bags on the balcony', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['morning'])
    expect(r.submit('部屋をきれいにする')).toEqual({ correct: true })
    walk(r, ['plan'])
    expect(r.submit('音を小さくする')).toEqual({ correct: true })
    walk(r, ['music_ok', 'shelf', 'behind'])
    expect(r.submit('合鍵があった')).toEqual({ correct: true })
    walk(r, ROOMS)
    r.choose(0)
    walk(r, ['gomi_ok', 'finish'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    for (const w of ['大掃除', 'ほこり', '順番', '音', '拭く', '動かす', '合鍵', '探す', '溶かす', '油汚れ', 'ピカピカ', 'カビ', '明るい', '雑巾', '燃える', '割れる', '収集', '回収', '隅', 'まとめる', 'すっかり']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-ku-suru', 'g-arimashita-hakken', 'g-naru']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side paths: 掃除する, earphones, a bare noun, the slip (other profile)', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['morning'])
    expect(r.submit('掃除する')).toEqual({ correct: true })
    walk(r, ['goal_plain', 'plan'])
    expect(r.submit('イヤホンにする')).toEqual({ correct: true })
    walk(r, ['music_ear', 'music_ok', 'shelf', 'behind'])
    expect(r.submit('合鍵')).toEqual({ correct: true })
    walk(r, ['found_plain', ...ROOMS])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('gomi_again')
    r.choose(1)
    walk(r, ['gomi_ok', 'finish'])
    expect(r.view().kind).toBe('end')
  })

  it('music: 大きくする thinks again (迷惑), 音を下げる is modelled', () => {
    const loud = start('music_q')
    expect(loud.submit('音を大きくする')).toEqual({ correct: true })
    walk(loud, ['music_loud', 'music_ok'])
    expect(loud.state.taughtToday.some((t) => t.includes('迷惑'))).toBe(true)
    const down = start('music_q')
    expect(down.submit('ボリュームを下げる')).toEqual({ correct: true })
    walk(down, ['music_plain', 'music_ok'])
  })

  it('the slip: one etiquette option, then only the two good ones', () => {
    const c = quest.nodes.gomi_choice
    if (c?.type !== 'choice') throw new Error('gomi_choice')
    expect(c.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(c.options[2]?.text.raw).toContain('収集日じゃない')
    const again = quest.nodes.gomi_again
    if (again?.type !== 'choice') throw new Error('gomi_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'gomi_ok')).toBe(true)
  })

  it('keeps canon: the day-21 order, the day-1 calendar, ruling 2, the f-m lunch line only on f-m', () => {
    const plan = textOf(quest, 'plan')
    const order = ['棚の上', 'キッチン', 'お風呂', '窓', 'ベランダ', '床'].map((w) => plan.indexOf(w))
    expect(order.every((i, k) => i >= 0 && (k === 0 || i > order[k - 1]!))).toBe(true)
    expect(textOf(quest, 'calendar')).toContain('燃えないゴミ：第２・第４水曜日')
    expect(textOf(quest, 'gomi_think')).toContain('二十三日')
    expect(textOf(quest, 'gomi_think')).toContain('一月十三日')
    expect(textOf(quest, 'gomi_ok')).toContain('回収ボックス')
    expect(textOf(quest, 'balcony')).toContain('水は使わない')
    expect(textOf(quest, 'finish')).toContain('十二時に、ハルトとファミレス')
    expect(textOf(other, 'finish')).not.toContain('ハルト')
  })

  it.each([
    ['goal_q', 'ピカピカにしたい', 'plan'],
    ['goal_q', 'へやをきれいにする', 'plan'],
    ['goal_q', '片付ける', 'goal_plain'],
    ['music_q', '音を小さくしとく', 'music_ok'],
    ['music_q', '静かにする', 'music_ok'],
    ['music_q', 'ヘッドホンで聞こう', 'music_ear'],
    ['music_q', '小さい音でかける', 'music_plain'],
    ['found_q', '百円玉とボールペンと合鍵があった', 'found_ok'],
    ['found_q', 'あいかぎがありました', 'found_ok'],
    ['found_q', '合鍵が落ちていた', 'found_ok'],
    ['found_q', '合鍵がある', 'found_plain'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['goal_q', 'music_q', 'found_q']) {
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
    ['goal_q', 'きれいになる'],
    ['goal_q', 'はい'],
    ['music_q', '小さい'],
    ['music_q', 'はい'],
    ['found_q', '何もなかった'],
    ['found_q', '財布があった'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its home 昼 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day27-osoji')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day27.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day27-osoji')).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf('day27-osoji')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day27-osoji')).toMatchObject({ location: 'home', time: '昼' })
  }, 120000)
})

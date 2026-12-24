// Scripted playthrough of the real day68-hay-fever quest (content/quests/day68/hay-fever.yaml) with QuestRunner.
// Day 68, 昼 at the 薬局 (story ruling 7): hay fever, a non-drowsy medicine and anti-itch drops; おきに; はずです.
// Reads no flags; sets none.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day68/hay-fever.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 68,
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

describe('day68-hay-fever playthrough', () => {
  it('good path: covers the sneeze, says the symptoms, picks the non-drowsy medicine, asks how often', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'enter'])
    r.choose(0)
    expect(nodeOf(r)).toBe('pharm_hi')
    expect(r.submit('こんにちは')).toEqual({ correct: false })
    expect(r.submit('くしゃみと鼻水が止まらないんです')).toEqual({ correct: true })
    walk(r, ['pharm_pollen', 'pharm_techou', 'pharm_two'])
    expect(nodeOf(r)).toBe('drowsy_q')
    expect(r.submit('両方ください')).toEqual({ correct: false })
    expect(r.submit('眠くなりにくいほうをお願いします')).toEqual({ correct: true })
    walk(r, ['pharm_hazu'])
    expect(nodeOf(r)).toBe('often_q')
    expect(r.submit('大丈夫です')).toEqual({ correct: false })
    expect(r.submit('目薬は、一日に何回させばいいですか')).toEqual({ correct: true })
    walk(r, ['pharm_oki', 'sheet', 'pharm_tips', 'pay', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(expect.arrayContaining(['word:花粉症', 'word:目薬', 'word:飲み薬', 'grammar:g-oki-ni', 'grammar:g-hazu-desu']))
  })

  it('slip: only sneezing openly gets a note, then only the two covered ways', () => {
    const sneeze = choiceOf('sneeze')
    expect(sneeze.options.filter((o) => o.etiquette).length).toBe(1)
    const slip = sneeze.options.findIndex((o) => o.etiquette)
    expect(sneeze.options[slip]?.text.raw).toContain('そのまま')
    const r = start('sneeze')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('sneeze_again')
    expect(choiceOf('sneeze_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['pharm_hi', undefined],
      ['pharm_hi', undefined],
    ])
  })

  it('pharm_hi: "a cold, I think" branches to pharm_cold, then pharm_pollen', () => {
    const r = start('pharm_hi')
    expect(r.submit('風邪をひいたみたいです')).toEqual({ correct: true })
    walk(r, ['pharm_cold'])
    expect(nodeOf(r)).toBe('pharm_pollen')
  })

  it('drowsy_q: the strong one branches to pharm_warn, and she switches to the non-drowsy one', () => {
    const r = start('drowsy_q')
    expect(r.submit('よく効くほうをください')).toEqual({ correct: true })
    walk(r, ['pharm_warn', 'think_again'])
    expect(nodeOf(r)).toBe('pharm_hazu')
    expect(lineText('think_again')).toContain('眠くなりにくいほう')
  })

  it('the lines show おきに, はずです, the news facts and the お薬手帳', () => {
    expect(lineText('pharm_oki')).toContain('四時間おきに')
    expect(lineText('pharm_tips')).toContain('一日おきに')
    expect(lineText('sheet')).toContain('四時間おき')
    expect(lineText('pharm_hazu')).toContain('眠くなりにくいはずです')
    expect(lineText('close')).toContain('効いてくるはず')
    expect(lineText('open')).toContain('去年の二倍')
    expect(lineText('pharm_pollen')).toContain('先週の日曜日から')
    expect(lineText('pharm_tips')).toContain('部屋の中に干して')
    expect(lineText('pharm_techou')).toContain('ドライアイの目薬')
    expect(lineText('pay')).toContain('お薬手帳に書いておきます')
  })

  it.each([
    ['pharm_hi', 'pharm_pollen'],
    ['drowsy_q', 'pharm_hazu'],
    ['often_q', 'pharm_oki'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => {
    const n = inputOf(id)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
    for (const b of n.branches ?? []) for (const a of b.accept) {
      const r = start(id)
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe(b.next)
    }
  })

  it.each([
    ['pharm_hi', 'はい'],
    ['pharm_hi', 'こんにちは'],
    ['drowsy_q', 'はい'],
    ['drowsy_q', '両方ください'],
    ['often_q', 'はい'],
    ['often_q', '大丈夫です'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile; day 68 slots: hay-fever 昼 (pharmacy), tanaka-tips 夜, review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day68-hay-fever')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day68.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day68-hay-fever', 'day68-tanaka-tips', 'review'])
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day68-hay-fever')).toMatchObject({ location: 'station', away: 'pharmacy', time: '昼' })
  })
})

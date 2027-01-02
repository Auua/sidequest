// Scripted playthrough of the real day273-diary quest (content/quests/day273/diary.yaml). Day 273, 夜 at home (Sun 29
// August; all profiles): a line in a library book (a pen line is the slip; she copies it out), then the August page in
// plain written style: 聞こえ、; 実家に帰り、迎え火をたき、…見送り、; the plants and 蓮くん's tomato; かもめ浜 (f-m: ハルト);
// 電車が止まり、…風の音が大きく、 (台風十一号); 陽太くん's 自由研究 (yota_research); 七十一点を取り、; the answer (公開
// 一月中旬, costs unchanged, 九月二日); まるや (残さず食べ、); 山口さんに「かもめ浜に行ったんだって？」と聞かれた; the 十五夜.
// Targets g-renyou-chuushi, g-n-datte. Reads yota_research; sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day273/diary.yaml', 'utf8')
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 273,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})
const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, yota: string | undefined, a: 0 | 1, line: 0 | 1 | 'slip') => {
  const flags: StoryState['flags'] = yota === undefined ? {} : { yota_research: yota }
  const r = new QuestRunner(q, fresh({ ...flags }))
  walk(r, ['open'])
  expect(nodeOf(r)).toBe('c_line')
  if (line === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('line_again')
    r.choose(a)
  } else r.choose(line)
  walk(r, ['copied', 'page_head', 'page_obon', 'page_back', 'page_sea', 'page_typhoon'])
  const n = { tanbo: 'n_tanbo', kawa: 'n_kawa' }[yota ?? ''] ?? 'n_yota'
  walk(r, [n, 'page_fujii', 'page_answer', 'page_maruya', 'page_today', 'page_aki'])
  expect(nodeOf(r)).toBe('c_goal')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return { r, flags }
}

describe('day273-diary playthrough', () => {
  it.each([
    ['tanbo', 0, 0],
    ['kawa', 1, 1],
    [undefined, 0, 'slip'],
    ['tanbo', 1, 'slip'],
  ] as const)('yota_research %s, choices %s, line %s: both targets, flags unchanged', (yota, a, line) => {
    for (const q of quests) {
      const { r, flags } = play(q, yota, a, line)
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-renyou-chuushi', 'g-n-datte']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets on all-profile nodes with the same text in every profile', () => {
    const where: Record<string, string[]> = {
      'g-renyou-chuushi': ['page_head', 'page_obon', 'page_typhoon', 'page_fujii', 'page_maruya'],
      'g-n-datte': ['page_today'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'page_head')).toContain('虫の声が聞こえ、')
    expect(textOf(fm, 'page_obon')).toContain('実家に帰り、家族で迎え火をたき、')
    expect(textOf(fm, 'page_typhoon')).toContain('電車が止まり、')
    expect(textOf(fm, 'page_typhoon')).toContain('風の音が大きく、')
    expect(textOf(fm, 'page_fujii')).toContain('七十一点を取り、')
    expect(textOf(fm, 'page_maruya')).toContain('残さず食べ、')
    expect(textOf(fm, 'page_today')).toContain('「かもめ浜に行ったんだって？」と聞かれた')
  })

  it('the facts: nobody hurt, the answer (一月中旬, costs unchanged, 九月二日), 七十一点, the 十五夜', () => {
    const [fm, ff] = quests as [CompiledQuest, CompiledQuest]
    expect(textOf(fm, 'page_typhoon')).toContain('けがをした人はいなかった')
    expect(textOf(fm, 'page_typhoon')).toContain('家で仕事をした')
    expect(textOf(fm, 'page_answer')).toContain('十二月から一月中旬')
    expect(textOf(fm, 'page_answer')).toContain('費用は、そのまま')
    expect(textOf(fm, 'page_answer')).toContain('九月二日（木）')
    expect(textOf(fm, 'page_fujii')).toContain('初めて七十点を超えた')
    expect(textOf(fm, 'page_sea')).toContain('ハルト')
    expect(textOf(fm, 'page_aki')).toContain('ハルト')
    expect(textOf(fm, 'page_aki')).toContain('場所は、まだ決まっていない')
    for (const q of quests.slice(1)) {
      expect(textOf(q, 'page_sea')).toBe(textOf(ff, 'page_sea'))
      expect(textOf(q, 'page_sea')).toContain('藤井さんと美和さん')
      expect(textOf(q, 'page_aki')).toContain('藤井さん')
      for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toContain('ハルト')
    }
    expect(textOf(fm, 'n_tanbo')).toContain('メダカとカエル')
    expect(textOf(fm, 'n_kawa')).toContain('三か所で水の温度を測り')
  })

  it('slip: a pen line in a library book gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_line').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('線を引いて')
    const again = choiceOf(q, 'line_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day273.yaml slot second', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? PROFILES).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day273.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day273-diary', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})

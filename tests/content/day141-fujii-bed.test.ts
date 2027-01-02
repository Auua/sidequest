// Scripted playthrough of the real day141-fujii-bed quest (content/quests/day141/fujii-bed.yaml).
// Day 141, 夜 at home and in 206 (Mon 19 Apr; all profiles): 藤井さん's bed and desk arrive late (the 新生活 rush); she had
// slept on 佐藤さん's 布団. The desk is put together; the "missing" leg is taped inside the lid. Carrying the cardboard down
// tonight is the slip (資源ゴミ is Wednesday morning). Bring-back: g-jidoushi-te-iru. No flags; fujii +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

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
const fresh = (): StoryState => ({
  day: 141,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
const lineText = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const SRC = readFileSync('content/quests/day141/fujii-bed.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

describe('day141-fujii-bed playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 2],
    [1, 3],
  ] as const)('pick %i, boxes %i → the end; 自動詞＋ている taught, fujii +1, no flags', (pick, boxes) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'fujii_door', 'fujii_late', 'fujii_ask'])
    r.choose(pick)
    walk(r, ['down', 'delivery_sign', 'delivery_go', 'room', 'manual', 'count', 'fujii_missing'])
    r.choose(pick)
    walk(r, ['lid', 'build', 'screw', 'leg', 'leg_design', 'desk_done', 'boxes'])
    expect(nodeOf(r)).toBe('boxes_pick')
    if (boxes < 2) r.choose(boxes)
    else {
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['boxes_slip'])
      expect(nodeOf(r)).toBe('boxes_again')
      r.choose(boxes - 2)
    }
    walk(r, ['fujii_fold', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ fujii: 1 })
    for (const g of ['g-jidoushi-te-iru', 'g-nakute-wa-naranai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: one etiquette option; the retry offers only Wednesday morning', () => {
    const pick = quest.nodes.boxes_pick
    const again = quest.nodes.boxes_again
    if (pick?.type !== 'choice' || again?.type !== 'choice') throw new Error('not choices')
    expect(pick.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(pick.options[2]?.text.raw).toContain('夜のうちに')
    expect(again.options).toHaveLength(2)
    for (const o of again.options) expect(o.text.raw).toContain('水曜日の朝')
  })

  it('every profile: 自動詞＋ている on shared nodes; the delay and the borrowed futon are explained', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const id of ['down', 'lid', 'screw', 'leg', 'close']) expect(teachIds(q, id), `${p} ${id}`).toContain('grammar:g-jidoushi-te-iru')
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    expect(lineText(quest, 'down')).toContain('ドアが開いていて')
    expect(lineText(quest, 'lid')).toContain('くっついている')
    expect(lineText(quest, 'screw')).toContain('落ちている')
    expect(lineText(quest, 'leg')).toContain('曲がっていませんか')
    expect(lineText(quest, 'close')).toContain('電気がもうついていた')
    expect(lineText(quest, 'fujii_late')).toMatch(/新生活.*配達.*遅れて.*佐藤さん.*布団/)
  }, 60000)

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day141.yaml: home 夜 after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day141.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day141-fujii-bed', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})

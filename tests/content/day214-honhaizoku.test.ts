// Scripted playthrough of the real day214-honhaizoku quest (content/quests/day214/honhaizoku.yaml) with QuestRunner.
// Day 214, 朝 at the office (Thu 1 July; all profiles): at the 十時 朝会 部長 announces 藤井さん's 本配属 (officially one of
// the 開発チーム; her 指導係 stay the player and 鈴木さん); 鈴木さん claps first; taking credit is the slip. Targets g-naru,
// g-kureru, g-jidoushi-te-iru on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day214/honhaizoku.yaml', 'utf8')
const TARGETS = ['g-naru', 'g-kureru', 'g-jidoushi-te-iru']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 214,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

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

const play = (q: CompiledQuest, morning: 0 | 1, congrats: 0 | 1 | 'slip', again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_morning', 'suzuki_msg'])
  expect(nodeOf(r)).toBe('c_morning')
  r.choose(morning)
  walk(r, ['fujii_ok', 'n_ten', 'buchou_start', 'buchou_announce', 'buchou_mentor', 'n_clap', 'fujii_eyes', 'fujii_speech', 'takahashi_glad', 'nakamura_news', 'n_nod'])
  expect(nodeOf(r)).toBe('c_congrats')
  if (congrats === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_credit'])
    expect(nodeOf(r)).toBe('c_congrats_again')
    r.choose(again)
  } else r.choose(congrats)
  walk(r, ['fujii_reply', 'fujii_mama', 'n_roster', 'suzuki_roster', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day214-honhaizoku playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 0],
    [0, 'slip', 0],
    [1, 'slip', 1],
  ] as const)('morning %s, congrats %s, again %s: all targets taught, no flags', (morning, congrats, again) => {
    for (const q of quests) {
      const r = play(q, morning, congrats, again)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-naru': ['buchou_announce', 'n_clap', 'fujii_eyes', 'takahashi_glad'],
      'g-kureru': ['suzuki_msg', 'n_nod', 'fujii_mama'],
      'g-jidoushi-te-iru': ['open', 'fujii_eyes', 'n_roster', 'suzuki_roster'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('the 本配属 is announced by 部長 at the 十時 朝会; the 指導係 stay the player and 鈴木さん', () => {
    expect(SRC).toContain('text: 十時。朝会の時間だ。')
    expect(SRC).toContain('今日、七月一日から、藤井さんは正式に、開発チームの一員になった。本配属だ。')
    expect(SRC).toContain('指導係は、これまでどおり、{player}さんと鈴木さんにお願いする。')
    expect(SRC).toContain('最初に手をたたいたのは、鈴木さんだった。')
  })

  it('slip: taking credit gets a note, then only the two congratulations', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_congrats').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_congrats_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const o of choiceOf(q, 'c_morning').options) expect(o.etiquette).toBeUndefined()
  })

  it('is reviewed or awaiting review', () => {
    expect(['unreviewed', 'ai-checked']).toContain(parseQuestYaml(SRC).review)
  })

  it('day214.yaml: honhaizoku is the office 朝 slot, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day214.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day214-honhaizoku', location: 'office', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})

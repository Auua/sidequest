// Scripted playthrough of the real day198-suzuki-early quest (content/quests/day198/suzuki-early.yaml) with QuestRunner.
// Day 198, 昼 at the office (Tue 15 June; all profiles): 部長 sends the worn-out 鈴木さん home at 四時 until Friday;
// he asks to finish his work (やらせてください); the player takes over one of his two jobs (taking both is the slip);
// typed: until when (金曜日まで and the like). Targets g-jidoushi-shieki, g-sasete-kudasai, g-baai-ja-nai on
// all-profile nodes with no variants. No flags, no relationships.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day198/suzuki-early.yaml', 'utf8')
const TARGETS = ['g-jidoushi-shieki', 'g-sasete-kudasai', 'g-baai-ja-nai']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 198,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, task: 0 | 1 | 'slip', again: 0 | 1, until: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'nakamura_futon', 'n_suzuki', 'takahashi_ask', 'suzuki_late', 'n_buchou', 'buchou_player'])
  walk(r, ['buchou_suzuki', 'suzuki_protest', 'takahashi_kansai', 'suzuki_sorry', 'buchou_kind', 'buchou_split'])
  expect(nodeOf(r)).toBe('c_task')
  let pick: 0 | 1
  if (task === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_task_again')
    r.choose(again)
    pick = again
  } else {
    r.choose(task)
    pick = task
  }
  walk(r, [pick === 0 ? 'suzuki_table' : 'suzuki_photo'])
  expect(nodeOf(r)).toBe('until_q')
  expect(r.submit('今日だけです')).toEqual({ correct: false })
  expect(r.submit('来週までです')).toEqual({ correct: false })
  expect(r.submit(until)).toEqual({ correct: true })
  walk(r, ['suzuki_thanks', 'takahashi_plan', 'n_four', 'nakamura_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day198-suzuki-early playthrough', () => {
  it.each([
    [0, 0, '金曜日までです'],
    [1, 0, '今週いっぱい大丈夫です'],
    ['slip', 0, '試験が終わるまでです'],
    ['slip', 1, '十八日まで'],
  ] as const)('task %s / %s, typed %s: targets taught, no flags', (task, again, until) => {
    for (const q of all) {
      const r = play(q, task, again, until)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, none of them with a variant', () => {
    const where: Record<string, string[]> = {
      'g-jidoushi-shieki': ['buchou_player', 'suzuki_sorry', 'buchou_kind'],
      'g-sasete-kudasai': ['suzuki_protest', 'suzuki_thanks'],
      'g-baai-ja-nai': ['buchou_suzuki', 'takahashi_kansai', 'suzuki_sorry'],
    }
    const [fm, , , mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of all) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(textOf(fm, id)).not.toBe('')
        expect(textOf(fm, id)).toBe(textOf(mm, id))
      }
    expect(textOf(fm, 'buchou_player')).toContain('鈴木さんを早く帰らせて')
    expect(textOf(fm, 'suzuki_protest')).toContain('やらせてください')
    expect(textOf(fm, 'buchou_suzuki')).toContain('場合じゃない')
  })

  it('no one says 落ちる or すべる before the exam', () => {
    const fm = all[0] as CompiledQuest
    for (const id of Object.keys(fm.nodes)) {
      expect(textOf(fm, id)).not.toMatch(/落ち|すべ|滑/)
    }
  })

  it('slip: taking both jobs gets a note, then only the two real answers', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_task').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_task_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})

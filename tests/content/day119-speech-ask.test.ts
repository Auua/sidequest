// Scripted playthrough of the real day119-speech-ask quest (content/quests/day119/speech-ask.yaml) with QuestRunner.
// Day 119, 夜 at home (Sun 28 Mar, all profiles, phone): 美咲ちゃん asks on LINE for a short message (一言) at the reception;
// さえ／でさえ, the embarrassing-stories slip, 引き受けることにした (ことにする), the f-m line about her boyfriend.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day119/speech-ask.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 119,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineIn = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (hello: number, worry: number, answer: number, bye: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['home', 'm_hello'])
  r.choose(hello)
  walk(r, ['m_ask', 'nervous'])
  r.choose(worry)
  walk(r, ['m_short', 'think'])
  r.choose(answer)
  walk(r, ['decided', 'm_thanks', 'm_more', 'words'])
  r.choose(bye)
  walk(r, ['m_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day119-speech-ask playthrough', () => {
  it('every combination of the fine options reaches the end; the targets taught; no flags', () => {
    for (const [h, w, a, b] of [[0, 0, 0, 0], [1, 1, 1, 1], [0, 1, 1, 0], [1, 0, 0, 1]] as const) {
      const r = play(h, w, a, b)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-sae-de-sae', 'g-koto-ni-suru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: embarrassing stories get a note and 美咲ちゃん objects, then only the two good answers', () => {
    expect(choiceOf('answer').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('answer')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['m_no'])
    const again = choiceOf('answer_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('恥ずかしい'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('answer_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('decided')
    }
  })

  it('target lines and canon facts', () => {
    expect(lineIn(quest, 'nervous').text.raw).toContain('送別会のスピーチでさえ')
    expect(lineIn(quest, 'm_short').text.raw).toContain('名前さえ間違えなければ')
    expect(lineIn(quest, 'm_short').text.raw).toContain('三十秒でいいから')
    expect(lineIn(quest, 'think').text.raw).toContain('一言でさえ')
    expect(lineIn(quest, 'decided').text.raw).toContain('引き受けることにした')
    expect(lineIn(quest, 'm_ask').text.raw).toContain('いとこを代表して')
    expect(lineIn(quest, 'm_thanks').text.raw).toContain('司会')
  })

  it('profiles: くん for male players; only f-m hears about the boyfriend', async () => {
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      const male = p.startsWith('m')
      for (const id of ['m_hello', 'm_ask', 'm_bye']) expect(lineIn(q, id).text.raw.includes('{player}くん'), `${p} ${id}`).toBe(male)
      expect(lineIn(q, 'm_more').text.raw.includes('彼の話'), p).toBe(p === 'f-m')
    }
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    expect(parseQuestYaml(SRC).presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})

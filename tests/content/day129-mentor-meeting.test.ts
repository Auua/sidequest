// Scripted playthrough of the real day129-mentor-meeting quest (content/quests/day129/mentor-meeting.yaml) with QuestRunner.
// Day 129, 昼 at the office (Wed 7 Apr, all profiles): 鈴木さん mentors 藤井さん; she doesn't ask (Vようとしない); typed: how
// long she has been stuck (一時間); のではないか; 使役 review; telling her off in front of everyone is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day129/mentor-meeting.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 129,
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (answer: string, reassure: number, advice: number, say: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'bucho_task', 'bucho_explain', 'explain', 'fujii_ok', 'later', 'not_ask', 'suzuki_comes'])
  expect(nodeOf(r)).toBe('how_long')
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['suzuki_hour'])
  r.choose(reassure)
  walk(r, ['suzuki_guess', 'think'])
  r.choose(advice)
  let story = advice === 0
  if (advice === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['advice_slip'])
    expect(nodeOf(r)).toBe('advice_again')
    r.choose(0)
    story = true
  }
  walk(r, [story ? 'n_story' : 'n_check', 'go', 'fujii_confess', 'suzuki_story'])
  r.choose(say)
  walk(r, ['fix', 'fujii_thanks', 'break', 'suzuki_end', 'bucho_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day129-mentor-meeting playthrough', () => {
  it('the story path teaches both targets and the 使役 review; no flags', () => {
    const r = play('一時間ぐらいです', 0, 0, 0)
    expect(r.state.flags).toEqual({})
    for (const g of ['g-you-to-shinai', 'g-no-dewa-nai-ka', 'g-shieki-ni-wo']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('the check-in path and the slip path reach the end', () => {
    play('一時間以上', 1, 1, 1)
    play('もう一時間です', 0, 2, 1)
  })

  it('slip: telling her off in front of everyone gets a note, then only the two good ideas', () => {
    expect(choiceOf(quest, 'advice').options.filter((o) => o.etiquette).length).toBe(1)
    const again = choiceOf(quest, 'advice_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('みんなの前'))).toBe(false)
    expect(again.map((o) => o.next)).toEqual(['n_story', 'n_check'])
  })

  it('every accepted answer goes to suzuki_hour', () => {
    const n = inputOf('how_long')
    expect(n.branches ?? []).toHaveLength(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('how_long')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('suzuki_hour')
      }
    }
  })

  it.each(['三十分', '二時間', '二時半', '一時半', 'はい', 'わかりません', '五分'])('how_long rejects %s', (a) => {
    expect(start('how_long').submit(a)).toEqual({ correct: false })
  })

  it('target lines and canon facts', () => {
    expect(lineOf('bucho_task').text.raw).toContain('藤井さんに書かせてみよう')
    expect(lineOf('bucho_explain').text.raw).toContain('鈴木さんにさせよう')
    expect(lineOf('not_ask').text.raw).toContain('わからないのに、聞こうとしない')
    expect(lineOf('suzuki_comes').text.raw).toContain('飲もうとしない')
    expect(lineOf('break').text.raw).toContain('休もうとしなかった')
    expect(lineOf('suzuki_guess').text.raw).toContain('一人でやったほうが早いと思っているんじゃないでしょうか')
    expect(lineOf('think').text.raw).toContain('迷惑をかけるのが怖いのではないか')
    expect(lineOf('later').text.raw).toContain('一時半')
    expect(lineOf('later').text.raw).toContain('二時半')
    expect(lineOf('suzuki_story').text.raw).toContain('手順書のページを消してしまって')
  })

  it('male players say 僕たち to 藤井さん; female players 私たち', async () => {
    const m = await compileFixture(SRC, 'm-f')
    expect(choiceOf(m, 'player_say').options[0]!.text.raw).toContain('僕たち')
    expect(choiceOf(quest, 'player_say').options[0]!.text.raw).toContain('私たち')
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day129-mentor-meeting')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})

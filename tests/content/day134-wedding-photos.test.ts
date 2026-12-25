// Scripted playthrough of the real day134-wedding-photos quest (content/quests/day134/wedding-photos.yaml) with QuestRunner.
// Day 134, 夜 at home (Mon 12 Apr, all profiles, LINE): 恵子おばさん's wedding-photo group, 美咲ちゃん's thanks, the typed
// favourite photo (one of the four → m_ok; 全部 → m_all), the SNS OK for one photo (also posting the family photo is the
// slip), the f-m variant of 美咲ちゃん's goodbye. No target, no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day134/wedding-photos.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 134,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

const play = (q: CompiledQuest, photo: string, after: string, slip: boolean, keep: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'k_hello', 'm_thanks'])
  r.choose(keep ? 1 : 0)
  walk(r, ['m_glad', 'mama_photos', 'shota', 'chichi'])
  expect(nodeOf(r)).toBe('m_which')
  expect(r.submit('写真')).toEqual({ correct: false })
  expect(r.submit(photo)).toEqual({ correct: true })
  walk(r, [after, 'm_sns'])
  expect(nodeOf(r)).toBe('post')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['post_slip'])
    expect(nodeOf(r)).toBe('post_again')
  }
  r.choose(keep ? 1 : 0)
  walk(r, [keep ? 'p_keep' : 'p_post', 'm_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day134-wedding-photos playthrough', () => {
  it.each([
    ['二人の写真がいちばん好き', 'm_ok', false, false],
    ['ケーキの写真かな', 'm_ok', true, false],
    ['全部好き', 'm_all', false, true],
    ['指輪の交換の写真', 'm_ok', true, true],
  ])('photo %s → %s, slip %s, keep %s; no flags', (photo, after, slip, keep) => {
    for (const q of [fm, mm]) {
      const r = play(q, photo, after, slip, keep)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
    }
  })

  it('slip: posting the family photo gets a note, then only the two safe options', () => {
    const opts = choiceOf(fm, 'post').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('実家')
    const again = choiceOf(fm, 'post_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('実家')
  })

  it('profiles: ハルト hint only in f-m; male variants', () => {
    expect(lineOf(fm, 'm_bye').text.raw).toContain('彼氏さん')
    expect(lineOf(mm, 'm_bye').text.raw).not.toContain('彼氏')
    expect(lineOf(fm, 'm_thanks').text.raw).toContain('{player}ちゃん')
    expect(lineOf(mm, 'm_thanks').text.raw).toContain('{player}くん')
    expect(choiceOf(mm, 'reply').options[1]?.text.raw).toContain('僕')
  })
})

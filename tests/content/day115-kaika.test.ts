// Scripted playthrough of the real day115-kaika quest (content/quests/day115/kaika.yaml) with QuestRunner.
// Day 115, 朝 at the town station and the river path (Wed 24 Mar, all profiles): the first blossoms, 鈴木さん's photos,
// the slip (pulling a branch), 中村さん's typed "what happened?" (the detour branches); たり～たり（変化）.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day115/kaika.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 115,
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

const TAIL = ['nakamura_sakura', 'nakamura_mankai', 'close']
const play = (photo: number, answer: string, mid: string[]) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'suzuki_cold', 'suzuki_news', 'river', 'first', 'suzuki_wow', 'suzuki_dawdle'])
  r.choose(photo)
  walk(r, ['photo_ok', 'suzuki_tanaka', 'sky', 'watch', 'arrive'])
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [...mid, ...TAIL])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day115-kaika playthrough', () => {
  it('a photo from the edge of the path; the blossoms as the reason; たり～たり taught; no flags', () => {
    const r = play(0, '鈴木さんが桜を見たり写真を撮ったりしていたんです', [])
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-tari-tari-henka')
  })

  it('a photo from below; a short answer', () => {
    play(1, '桜が咲いていたんです', [])
  })

  it('the detour as the reason branches: 中村さん sees through it and 鈴木さん owns up', () => {
    play(0, '工事で遠回りなんです', ['nakamura_detour', 'suzuki_confess'])
  })

  it('slip: pulling the branch gets a note and 鈴木さん, then only the two hands-off photos', () => {
    expect(choiceOf('photo').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('photo')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['photo_slip'])
    const again = choiceOf('photo_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('引き寄せ'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('photo_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('photo_ok')
    }
  })

  it('every accepted answer goes on to nakamura_sakura, every branch answer to nakamura_detour', () => {
    const n = inputOf('late_q')
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('late_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('nakamura_sakura')
      }
    }
    expect(n.branches).toHaveLength(1)
    for (const a of n.branches?.[0]?.accept ?? []) {
      const r = start('late_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('nakamura_detour')
    }
  })

  it.each(['桜を見たり写真を撮ったりしてました', '実は、鈴木さんが写真を撮ってたんです', '桜が咲いてて、写真を撮ってました'])('late_q takes %s', (a) => {
    expect(start('late_q').submit(a)).toEqual({ correct: true })
  })

  it.each(['すみません', '寝坊しました', 'はい', '電車が遅れました', '桜'])('late_q rejects %s', (a) => {
    expect(start('late_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('open').text.raw).toContain('八時五分発')
    expect(lineOf('suzuki_cold').text.raw).toContain('暑かったり寒かったり')
    expect(lineOf('suzuki_news').text.raw).toContain('標本木')
    expect(lineOf('suzuki_news').text.raw).toContain('平年より二日早い')
    expect(lineOf('first').text.raw).toContain('五、六輪')
    expect(lineOf('suzuki_dawdle').text.raw).toContain('桜を見たり写真を撮ったりして')
    expect(lineOf('arrive').text.raw).toContain('八時五十五分')
    expect(lineOf('nakamura_mankai').text.raw).toContain('四月二日')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day115-kaika')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})

// Scripted playthrough of the real day94-hinamatsuri quest (content/quests/day94/hinamatsuri.yaml) with QuestRunner.
// Day 94, 夜 at 佐藤さん's (ruling 3): というのは〜のことだ／ということだ; Nらしい review. Reads hina_doll; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day94/hinamatsuri.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 94,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  male = await compileFixture(SRC, 'm-f')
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
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, q: CompiledQuest = quest, flags: StoryState['flags'] = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day94-hinamatsuri playthrough', () => {
  it('good path (hina_doll unset): the dolls, the words, asking 佐藤さん, the meal, thanks', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'sato_door', 'room', 'miwa_dolls', 'sato_years', 'ren_momo', 'miwa_momo', 'ren_dairi', 'sato_dairi', 'ren_kanjo', 'mine_shelf', 'ren_proud'])
    r.choose(0)
    walk(r, ['sato_touch', 'dinner', 'sato_clam', 'miwa_chirashi'])
    r.choose(1)
    walk(r, ['ren_green', 'sato_put_away', 'miwa_laugh'])
    r.choose(0)
    walk(r, ['home'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ sato: 1 })
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(expect.arrayContaining(['word:お内裏様', 'word:桃の節句', 'grammar:g-to-iu-no-wa', 'grammar:g-rashii-tenkei', 'grammar:g-buri-ni']))
  })

  it('hina_doll bought: her ceramic pair with 蓮くん\'s origami beside it; looked: the shelf by the TV', () => {
    const r = start('ren_kanjo', quest, { hina_doll: 'bought' })
    walk(r, ['ren_kanjo', 'mine_doll'])
    expect(nodeOf(r)).toBe('ren_proud')
    const l = start('ren_kanjo', quest, { hina_doll: 'looked' })
    walk(l, ['ren_kanjo', 'mine_shelf'])
    expect(lineText('mine_doll')).toContain('小さいお内裏様とおひな様')
    expect(lineText('mine_shelf')).toContain('テレビの横の棚')
  })

  it('slip: telling 蓮くん he may touch, 中島さん stops him, then only the two good options', () => {
    const c = choiceOf('ren_touch')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('ren_touch')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    walk(r, ['touch_slip'])
    expect(nodeOf(r)).toBe('touch_again')
    expect(choiceOf('touch_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['sato_touch', undefined],
      ['sato_touch', undefined],
    ])
  })

  it('both thanks options give sato +1', () => {
    for (const i of [0, 1]) {
      const r = start('thanks')
      r.choose(i)
      expect(r.state.relationships).toEqual({ sato: 1 })
    }
  })

  it('the grammar lines', () => {
    expect(lineText('miwa_momo')).toContain('「桃の節句」というのは、ひな祭りのことなの')
    expect(lineText('sato_dairi')).toContain('というのは、いちばん上に座っている、男の人のお人形のことよ')
    expect(lineText('sato_clam')).toContain('ということなのよ')
    expect(lineText('sato_put_away')).toContain('ということなのよ')
    expect(lineText('sato_door')).toContain('春らしい')
    expect(lineText('miwa_laugh')).toContain('母らしい')
  })

  it('male players: 僕, no ハルト anywhere', () => {
    expect(lineText('mine_doll', male)).toContain('僕の部屋')
    for (const q of [quest, male]) for (const n of Object.values(q.nodes)) if (n?.type === 'line') expect(n.text.raw).not.toContain('ハルト')
  })

  it('is compiled for every profile; day 94 slot: home 夜', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day94-hinamatsuri')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day94.yaml', 'utf8'))
    expect(day.slots[1]).toMatchObject({ quest: 'day94-hinamatsuri', location: 'home', time: '夜' })
  })
})

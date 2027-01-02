// Scripted playthrough of the real day46-make-up quest (content/quests/day46/make-up.yaml) with QuestRunner.
// Day 46, 夜 at home (Thu 14 Jan), ハルト's phone call (f-m only): the truth (a senior quit after New Year, he took over his
// work; he didn't want to worry her). Both say ばよかった; she says 言ってくれればよかったのに (ば〜のに). famires_outcome picks
// her regret (pressed → 聞かなければよかった; let_go or unset → 聞けばよかった). Asking why the senior quit is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day46/make-up.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 46,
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
const textOf = (id: string): string => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day46-make-up playthrough', () => {
  it('pressed route: the truth, 言ってくれればよかったのに, 聞かなければよかった; partner +1', () => {
    const r = new QuestRunner(quest, fresh({ famires_outcome: 'pressed' }))
    walk(r, ['home'])
    r.choose(0)
    walk(r, ['h_open'])
    r.choose(0)
    walk(r, ['h_explain', 'h_why'])
    r.choose(0)
    walk(r, ['h_react', 'h_sorry'])
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('言ってくれればよかったのに')).toEqual({ correct: true })
    walk(r, ['h_noni'])
    expect(nodeOf(r)).toBe('pressed_q')
    expect(r.submit('ごめん')).toEqual({ correct: false })
    expect(r.submit('私も、あんなに聞かなければよかった')).toEqual({ correct: true })
    walk(r, ['h_pressed', 'calm', 'h_meet'])
    r.choose(0)
    walk(r, ['h_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships).toEqual({ partner: 1 })
    const taught = r.state.taughtToday
    for (const w of ['鳴る', 'ちゃんと', '辞める', '引き継ぐ', '連絡', '心配', '黙る', '余計', '正直', 'きつい', '慣れる', '最初', '悩む', 'しつこい', '謝る', '声', '戻る', '予報', 'スタンプ', '久しぶり']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-ba-yokatta', 'g-ba-noni']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it.each([[{ famires_outcome: 'let_go' }], [{}]])('let_go route (and unset %o): 聞けばよかった, the slip first', (flags) => {
    const r = start('react', flags)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('react_again')
    r.choose(1)
    walk(r, ['h_react', 'h_sorry'])
    expect(r.submit('相談してくれればよかったのに')).toEqual({ correct: true })
    walk(r, ['h_noni'])
    expect(nodeOf(r)).toBe('letgo_q')
    expect(r.submit('私も、ちゃんと聞けばよかった')).toEqual({ correct: true })
    walk(r, ['h_letgo', 'calm', 'h_meet'])
    r.choose(1)
    walk(r, ['h_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('助かる'))).toBe(true)
  })

  it('the slip: one etiquette option, then only the two good ones', () => {
    const c = quest.nodes.react
    if (c?.type !== 'choice') throw new Error('react')
    expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    const again = quest.nodes.react_again
    if (again?.type !== 'choice') throw new Error('react_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
  })

  it('ruling 1: the truth is told, both say ばよかった, he is tired not cold; the café on Saturday at 七時', () => {
    expect(textOf('h_explain')).toMatch(/先輩.*辞めた/)
    expect(textOf('h_explain')).toContain('引き継ぐ')
    expect(textOf('h_why')).toContain('心配かけたくなかった')
    expect(textOf('h_sorry')).toContain('言えばよかった')
    expect(textOf('h_pressed')).toContain('答えればよかった')
    expect(textOf('h_letgo')).toContain('言えばよかった')
    expect(textOf('noni_q')).toContain('言ってくれれば、あんなに悩まなかったのに')
    expect(textOf('h_meet')).toMatch(/土曜日の夜.*駅前のカフェ.*七時/)
    const his = Object.entries(quest.nodes).filter(([, n]) => (n.type === 'line' || n.type === 'choice' || n.type === 'input') && n.speaker === 'partner')
    for (const [id] of his) expect(textOf(id), id).not.toMatch(/うるさい|知らないよ|ムカ|怒ってる/)
  })

  it.each([
    ['noni_q', 'もっと早く言ってくれればよかったのに', 'h_noni'],
    ['noni_q', '話してほしかった', 'h_noni'],
    ['pressed_q', 'しつこく聞いてごめんね', 'h_pressed'],
    ['letgo_q', '何も聞かなくてごめんね', 'h_letgo'],
  ])('%s: %s goes to %s', (node, answer, next) => {
    const r = start(node)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([['noni_q', 'いいよ'], ['noni_q', '言えばよかったのに'], ['pressed_q', 'ごめんね'], ['letgo_q', '聞かなければよかった']])('%s rejects %s', (node, answer) => {
    expect(start(node).submit(answer)).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['noni_q', 'pressed_q', 'letgo_q']) {
      const n = quest.nodes[id]
      if (n?.type !== 'input') throw new Error(id)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next)
        }
      }
    }
  })

  it('is f-m only, a voice call, meets the minimums and has its home 夜 slot after the appraisal sheet, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day46-make-up')
    expect(quest.profiles).toEqual(['f-m'])
    expect(quest.presentation).toBe('dialogue')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day46.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day46-make-up')).toBeGreaterThan(ids.indexOf('day46-appraisal-sheet'))
    expect(ids.indexOf('day46-make-up')).toBe(ids.indexOf('review') - 1)
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day46-make-up')).toMatchObject({ location: 'home', time: '夜' })
  }, 120000)
})

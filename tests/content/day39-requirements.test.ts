// Scripted playthrough of the real day39-requirements quest (content/quests/day39/requirements.yaml) with QuestRunner.
// Day 39, 小林さん's 要望 mail: 場合は, について, 伝聞そうです (ruling 5: all profiles).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day39/requirements.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 39,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
describe('day39-requirements playthrough', () => {
  it('good path: the mail, 満席, the reply, the answer, the news to 部長, the plan', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'mail', 'tanaka_read'])
    expect(nodeOf(r)).toBe('q_baai')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('ほかの空いている時間を表示するそうです')).toEqual({ correct: true })
    walk(r, ['tanaka_ok', 'tanaka_question'])
    expect(nodeOf(r)).toBe('reply_open')
    r.choose(0)
    expect(nodeOf(r)).toBe('ask_mail')
    expect(r.submit('どうしますか')).toEqual({ correct: false })
    expect(r.submit('メールアドレスがない場合は、どうすればよろしいでしょうか')).toEqual({ correct: true })
    walk(r, ['sent', 'kobayashi_reply'])
    expect(nodeOf(r)).toBe('relay')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('森課長によると、春から来店のお客様が増えるそうです')).toEqual({ correct: true })
    walk(r, ['buchou_reply', 'tanaka_plan', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    expect(taught).toEqual(expect.arrayContaining(['word:件名', 'word:満席', 'word:表示', 'word:定休日', 'word:入力', 'word:案',
      'grammar:g-baai-wa', 'grammar:g-ni-tsuite', 'grammar:g-sou-desu-denbun']))
    expect(r.state.flags).toEqual({})
  })

  it('the mail and the reply are documents with 場合は, について and 伝聞そうです', () => {
    for (const id of ['mail', 'kobayashi_reply']) {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(id)
      expect(n.style).toBe('document')
    }
    const mail = lineText('mail')
    for (const s of ['についてのご要望', '満席の場合は', '完了した場合は', '森によると', '増えるそうです', '定休日', '午前十時から午後六時']) expect(mail).toContain(s)
    expect(lineText('kobayashi_reply')).toContain('お客様の場合は')
    expect(lineText('open')).toContain('について')
    expect(lineText('tanaka_plan')).toContain('要望について')
    expect(lineText('relay_plain')).toContain('増えるそうだ')
    expect(lineText('buchou_reply')).toContain('増えるそうだから')
  })

  it('slip: only メール見ました！ gets a note, then only the two business openings', () => {
    const c = choiceOf('reply_open')
    const slip = c.options.findIndex((o) => o.etiquette)
    expect(c.options[slip]?.text.raw).toContain('メール見ました')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('reply_open')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    const a = choiceOf('reply_again')
    expect(a.options.length).toBe(2)
    for (const o of a.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('ask_mail')
      expect(o.text.raw).toContain('様')
    }
  })

  it.each([
    ['ask_mail', 'メールアドレスがなかったら、どうすればいいですか', 'ask_plain', 'sent', 'grammar:g-baai-wa'],
    ['ask_mail', 'メールアドレスがないお客様は、どうしますか', 'ask_plain', 'sent', 'grammar:g-baai-wa'],
    ['relay', '春からお客様が増えると書いてありました', 'relay_plain', 'buchou_reply', 'grammar:g-sou-desu-denbun'],
    ['relay', '春からお客様が増えるらしいです', 'relay_plain', 'buchou_reply', 'grammar:g-sou-desu-denbun'],
    ['relay', '森課長が、春からお客様が増えるとおっしゃっていました', 'relay_plain', 'buchou_reply', 'grammar:g-sou-desu-denbun'],
  ])('%s: %s branches to %s, then rejoins at %s', (id, answer, branch, rejoin, teach) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(branch)
    r.advance()
    expect(nodeOf(r)).toBe(rejoin)
    expect(r.state.taughtToday).toContain(teach)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['q_baai', 'tanaka_ok'],
      ['ask_mail', 'sent'],
      ['relay', 'buchou_reply'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  }, 60000)

  it.each([
    ['q_baai', 'はい'],
    ['q_baai', '表示します'],
    ['q_baai', '満席です'],
    ['ask_mail', 'はい'],
    ['ask_mail', 'どうしますか'],
    ['relay', 'はい'],
    ['relay', '要望が来ました'],
    ['relay', '春からお客様が増えそうです'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot before the review on day 39', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day39-requirements')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day39.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day39-requirements')).toBe(0)
    expect(ids.indexOf('day39-requirements')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day39-requirements')).toMatchObject({ location: 'office', time: '昼' })
  })
})

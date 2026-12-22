// Scripted playthrough of the real day18-toast-practice quest (content/quests/day18/toast-practice.yaml) with QuestRunner.
// Day 18 at night: practising tomorrow's 乾杯の挨拶 from 田中先輩's memo; part 3 follows toast_topic (day16-speech-ask)
// (S1が、S2; 普通形と思います as review).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day18/toast-practice.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 18,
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const OPENING = ['night_cold', 'arrive', 'draft', 'stuck', 'examples', 'ga_explain']

describe('day18-toast-practice playthrough', () => {
  it('good path (release): the draft, part 3 with が, と思います, one more line, about a minute', () => {
    const r = new QuestRunner(quest, fresh({ toast_topic: 'release' }))
    walk(r, OPENING)
    expect(nodeOf(r)).toBe('part3_release')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('リリースは大変でしたが、皆さんのおかげで乗り越えられました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('next_year')
    expect(r.submit('来年はもっといい一年になる')).toEqual({ correct: false })
    expect(r.submit('来年は、もっといい一年になると思います')).toEqual({ correct: true })
    walk(r, ['draft_release', 'read_aloud'])
    expect(nodeOf(r)).toBe('add')
    r.choose(0)
    walk(r, ['added', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.toast_extra).toBe('thanks')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(20)
    expect(taught).toEqual(
      expect.arrayContaining(['word:僭越ながら', 'word:音頭', 'word:原稿', 'word:乗り越える', 'grammar:g-ga-s2', 'grammar:g-to-omou']),
    )
    expect(taught).not.toContain('word:仲間')
    expect(taught).not.toContain('word:障害')
  })

  it.each([
    ['suzuki', 'part3_suzuki', '鈴木さんはまだ一年目ですが、もうチームの大事な仲間です', 'draft_suzuki', 'word:仲間'],
    ['incident', 'part3_incident', '月曜日の障害は大変でしたが、皆さんのおかげで、その日のうちに戻せました', 'draft_incident', 'word:障害'],
    ['release', 'part3_release', '先週のリリースは大変でしたが、みんなのおかげで乗り越えることができました', 'draft_release', 'word:乗り越える'],
    [undefined, 'part3_release', 'リリースは大変でしたが、皆さんのおかげで乗り越えられました', 'draft_release', 'word:乗り越える'],
  ] as const)('toast_topic %s: part 3 at %s, then its own draft', (topic, part3, answer, draft, word) => {
    const r = new QuestRunner(quest, fresh(topic === undefined ? {} : { toast_topic: topic }))
    walk(r, OPENING)
    expect(nodeOf(r)).toBe(part3)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(r.submit('来年はもっといい一年になると思います')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(draft)
    expect(r.state.taughtToday).toContain(word)
  })

  it('the grammar lines show S1が、S2 and と思います', () => {
    expect(lineText('examples')).toContain('忙しい一年でしたが、皆さんのおかげで')
    expect(lineText('ga_explain')).toContain('〜でしたが、〜')
    expect(lineText('draft_release')).toContain('先週のリリースは大変でしたが、皆さんのおかげで乗り越えられました。')
    expect(lineText('draft_suzuki')).toContain('鈴木さんはまだ一年目ですが、もうチームの大事な仲間です。')
    expect(lineText('draft_incident')).toContain('月曜日の障害は大変でしたが、皆さんのおかげで、その日のうちに戻せました。')
    for (const id of ['draft_release', 'draft_suzuki', 'draft_incident']) {
      expect(lineText(id)).toContain('来年は、もっといい一年になると思います。')
      expect(lineText(id)).toContain('僭越ながら、乾杯の音頭を取らせていただきます。')
    }
  })

  it('slip: only the apology for the outage gets a note, then only the two good lines', () => {
    const r = start('add')
    const add = choiceOf('add')
    expect(add.text?.raw).toContain('来年の話の前に')
    const slip = add.options.findIndex((o) => o.etiquette)
    expect(add.options[slip]?.text.raw).toContain('私のリリースが原因でした')
    for (const o of add.options) expect(o.text.raw).not.toContain('鈴木')
    expect(add.options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('add_again')
    const again = choiceOf('add_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('added')
      expect(o.text.raw).not.toContain('申し訳')
    }
    r.choose(1)
    expect(r.state.flags.toast_extra).toBe('team')
  })

  it.each([
    ['part3_release', 'リリースは大変でしたけど、皆さんのおかげで乗り越えられました', { toast_topic: 'release' }],
    ['part3_release', 'リリースは大変でした。でも、皆さんのおかげで乗り越えられました', { toast_topic: 'release' }],
    ['part3_release', 'リリースは大変だったけど、みんなのおかげで乗り越えられました', { toast_topic: 'release' }],
    ['part3_release', 'リリースは大変だったが、皆さんのおかげで乗り越えられました', { toast_topic: 'release' }],
    ['part3_release', 'リリースは大変でしたが、皆さんのおかげで乗り越えられた', { toast_topic: 'release' }],
    ['part3_release', '先週のリリースは大変でしたけども、皆様のおかげで乗り越えられました', { toast_topic: 'release' }],
    ['part3_suzuki', '鈴木さんはまだ一年目ですけど、もうチームの大事な仲間です', { toast_topic: 'suzuki' }],
    ['part3_suzuki', '鈴木さんはまだ一年目です。でも、もうチームの大事な仲間です', { toast_topic: 'suzuki' }],
    ['part3_incident', '月曜日の障害は大変でした。しかし、皆さんのおかげでその日のうちに戻せました', { toast_topic: 'incident' }],
  ] as const)('%s: %s (correct, without が) goes to ga_note, then next_year', (id, answer, flags) => {
    const r = start(id, { ...flags })
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, ['ga_note'])
    expect(nodeOf(r)).toBe('next_year')
  })

  it.each([
    ['来年はもっといい一年になります'],
    ['来年はもっといい一年になるでしょう'],
    ['来年もいい一年にしましょう'],
    ['来年はもっといい一年になりますように'],
    ['来年はもっといい一年になるといいですね'],
  ])(
    'next_year: %s (no と思います) goes to omou_note, then the draft',
    (answer) => {
      const r = start('next_year', { toast_topic: 'incident' })
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['omou_note'])
      expect(nodeOf(r)).toBe('draft_incident')
    },
  )

  it.each([
    ['part3_release', 'リリースは大変でした。ですが、皆さんのおかげで乗り越えることができました'],
    ['part3_suzuki', '鈴木さんはまだ一年目です。ですが、もうすっかりチームの大事な仲間です'],
    ['part3_incident', '月曜の障害は大変でしたが、皆様のおかげでその日のうちに戻すことができました'],
    ['next_year', '来年はもっといい一年になると思っております'],
    ['next_year', '皆さんと一緒なら、来年は今年よりもっといい一年になると思います'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it('accepted answers (every 25th of each grid list), in kanji and in kana, go on', () => {
    for (const id of ['part3_release', 'part3_suzuki', 'part3_incident', 'next_year']) {
      const n = inputOf(id)
      for (const a of n.accept.filter((_, i) => i % 25 === 0)) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next === 'draft_check' ? 'draft_release' : n.next)
        }
      }
    }
  })

  it.each([
    ['part3_release', 'はい'],
    ['part3_release', 'リリースは大変でした'],
    ['part3_release', '皆さんのおかげで乗り越えられました'],
    ['part3_suzuki', '鈴木さんはもうチームの大事な仲間です'],
    ['part3_incident', '月曜日の障害は大変でした'],
    ['next_year', '来年はもっといい一年だと思います'],
    ['next_year', '来年はもっといい一年になると思う'],
    ['part3_release', 'リリースは大変でしたが、皆さんのおかげで乗り越えれました'],
    ['next_year', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot after the birthday and before the review on day 18', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day18-toast-practice')
    const day = parseDayYaml(readFileSync('content/days/day18.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day18-toast-practice')).toBeGreaterThan(ids.indexOf('day18-birthday'))
    expect(ids.indexOf('day18-toast-practice')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day18-toast-practice')).toMatchObject({ location: 'home', time: '夜' })
  })
})

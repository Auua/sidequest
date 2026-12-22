// Scripted playthrough of the real day19-bonenkai quest (content/quests/day19/bonenkai.yaml) with QuestRunner.
// Day 19 at night: the 忘年会 at まるや; the toast follows toast_topic (day16) and toast_extra (day18); pouring, declining a
// drink (とても／あまり), the 無礼講 trap, guessing about the 二次会 (普通形でしょう↘).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day19/bonenkai.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 19,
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
const OPENER = '僭越ながら、乾杯の音頭を取らせていただきます'

describe('day19-bonenkai playthrough', () => {
  it('good path: the toast, pouring, declining with あまり, the 無礼講 answer, でしょう, home', () => {
    const r = new QuestRunner(quest, fresh({ toast_topic: 'incident', toast_extra: 'team' }))
    walk(r, ['arrive', 'tanaka_fee', 'buchou_open'])
    expect(nodeOf(r)).toBe('toast_open')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit(OPENER)).toEqual({ correct: true })
    walk(r, ['toast_incident', 'toast_team', 'cheers'])
    expect(r.submit('部長、お注ぎします')).toEqual({ correct: true })
    walk(r, ['buchou_pours'])
    expect(r.submit('お酒はあまり強くないので、ウーロン茶にします')).toEqual({ correct: true })
    walk(r, ['buchou_ok', 'mureiko'])
    expect(nodeOf(r)).toBe('mureiko_choice')
    r.choose(0)
    expect(r.state.relationships.buchou).toBe(1)
    walk(r, ['buchou_reply'])
    expect(nodeOf(r)).toBe('suzuki_ask')
    expect(r.submit('たぶん、二次会もあるでしょう')).toEqual({ correct: true })
    walk(r, ['tanaka_nijikai'])
    r.choose(1)
    expect(r.state.flags.nijikai).toBe(false)
    walk(r, ['close_home'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(20)
    expect(taught).toEqual(
      expect.arrayContaining(['word:無礼講', 'word:熱燗', 'word:二次会', 'word:断る', 'grammar:g-deshou', 'grammar:g-totemo-amari', 'grammar:g-ga-s2']),
    )
  })

  it.each([
    [{ toast_topic: 'release', toast_extra: 'thanks' }, 'toast_release', 'toast_thanks'],
    [{ toast_topic: 'suzuki', toast_extra: 'team' }, 'toast_suzuki', 'toast_team'],
    [{ toast_topic: 'incident', toast_extra: 'thanks' }, 'toast_incident', 'toast_thanks'],
    [{ toast_topic: 'release', toast_extra: 'team' }, 'toast_release', 'toast_team'],
    [{ toast_topic: 'suzuki', toast_extra: 'thanks' }, 'toast_suzuki', 'toast_thanks'],
    [{ toast_topic: 'incident', toast_extra: 'team' }, 'toast_incident', 'toast_team'],
    [{ toast_topic: 'suzuki' }, 'toast_suzuki', 'toast_thanks'],
    [{ toast_extra: 'team' }, 'toast_release', 'toast_team'],
    [{}, 'toast_release', 'toast_thanks'],
  ] as const)('flags %o: the toast goes %s then %s', (flags, body, extra) => {
    const r = start('toast_open', { ...flags })
    expect(r.submit(OPENER)).toEqual({ correct: true })
    walk(r, [body, extra])
    expect(nodeOf(r)).toBe('cheers')
  })

  it('the toast lines are the day-18 draft, and the でしょう／とても／あまり lines are there', () => {
    expect(lineText('toast_release')).toContain('先週のリリースは大変でしたが、皆さんのおかげで乗り越えられました。')
    expect(lineText('toast_suzuki')).toContain('鈴木さんはまだ一年目ですが、もうチームの大事な仲間です。')
    expect(lineText('toast_incident')).toContain('月曜日の障害は大変でしたが、皆さんのおかげで、その日のうちに戻せました。')
    expect(lineText('toast_thanks')).toContain('いつも支えていただいて、本当にありがとうございます。')
    expect(lineText('toast_team')).toContain('毎日楽しく仕事ができたのは、このチームのおかげです。')
    // day-18 order: the extra line, then 来年は…と思います, then part 4 and part 5
    for (const id of ['toast_thanks', 'toast_team'])
      expect(lineText(id).endsWith('。来年は、もっといい一年になると思います。来年もよろしくお願いいたします。それでは、グラスをお持ちください。……乾杯！」')).toBe(true)
    expect(lineText('tanaka_fee')).toContain('混むでしょう')
    expect(lineText('buchou_open')).toContain('忙しくなるでしょう')
    expect(lineText('buchou_pours')).toContain('とてもおいしい')
    expect(lineText('cheers')).toContain('すごく良かった')
    expect(lineText('buchou_ok')).toContain('あまり飲めない')
  })

  it('slip: complaining at the 無礼講 gets a note, then only the two good answers', () => {
    const r = start('mureiko_choice')
    const c = choiceOf('mureiko_choice')
    const slip = c.options.findIndex((o) => o.etiquette)
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    expect(c.options[slip]?.text.raw).toContain('長すぎます')
    r.choose(slip)
    expect(r.state.relationships.buchou ?? 0).toBe(0)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('mureiko_again')
    const again = choiceOf('mureiko_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('buchou_reply')
    }
    r.choose(1)
    expect(nodeOf(r)).toBe('buchou_reply')
  })

  it('accepting a drink branches to drink_little, then rejoins at the 無礼講', () => {
    for (const a of ['いただきます', '少しだけいただきます', 'あまり強くないので、少しだけいただきます']) {
      const r = start('decline')
      expect(r.submit(a), a).toEqual({ correct: true })
      walk(r, ['drink_little'])
      expect(nodeOf(r)).toBe('mureiko')
    }
  })

  it.each([['あると思います'], ['たぶんあります'], ['あるかもしれません'], ['分かりません'], ['田中先輩に聞いてみましょう']])(
    'suzuki_ask: %s (no でしょう) goes to deshou_note, then 田中先輩',
    (answer) => {
      const r = start('suzuki_ask')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['deshou_note'])
      expect(nodeOf(r)).toBe('tanaka_nijikai')
    },
  )

  it('going to the 二次会 sets nijikai and ends at the karaoke', () => {
    const r = start('nijikai_choice')
    r.choose(0)
    expect(r.state.flags.nijikai).toBe(true)
    walk(r, ['close_go'])
    expect(r.view().kind).toBe('end')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['toast_open', 'pour_input', 'decline', 'suzuki_ask']) {
      const n = inputOf(id)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(id === 'toast_open' ? 'toast_release' : n.next)
        }
      }
    }
  })

  it.each([
    ['toast_open', 'はい'],
    ['toast_open', '乾杯'],
    ['toast_open', '皆さん、今年一年、お疲れ様でした'],
    ['pour_input', 'はい'],
    ['decline', '大丈夫です'],
    ['decline', 'いいです'],
    ['decline', 'はい'],
    ['suzuki_ask', 'はい'],
    ['suzuki_ask', 'ないでしょう'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its away slot before the review on day 19', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day19-bonenkai')
    const day = parseDayYaml(readFileSync('content/days/day19.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day19-bonenkai')).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf('day19-bonenkai')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day19-bonenkai')).toMatchObject({ location: 'station', time: '夜', away: 'izakaya' })
  })
})

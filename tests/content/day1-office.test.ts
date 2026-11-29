// Scripted playthrough of the real day1-office quest (content/quests/day1/office.yaml) with QuestRunner.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

let quest: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({ day: 1, completedToday: [], taughtToday: [], flags, relationships: {}, dayLog: [], dayStart: { flags: {}, relationships: {} } })

beforeAll(async () => {
  quest = await compileFixture(readFileSync('content/quests/day1/office.yaml', 'utf8'), 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}

describe('day1-office playthrough', () => {
  it('polite path with the pudding: every right choice, 承知しました, lunch together', () => {
    const r = new QuestRunner(quest, fresh({ bought_pudding: true, bought_bento: true }))
    const seen: string[] = []
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      seen.push(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('greet', () => {
      expect(r.view()).toMatchObject({ kind: 'choice', speaker: 'tanaka' })
      r.choose(0)
    })
    step('mail', () => r.advance())
    step('report', () => {
      expect(r.view()).toMatchObject({ kind: 'line', style: 'document' })
      r.advance()
    })
    step('where_env', () => {
      expect(r.submit('本番です')).toEqual({ correct: false })
      expect(r.submit('ステージングです')).toEqual({ correct: true })
    })
    step('cause', () => r.choose(0))
    step('found', () => r.advance())
    step('admit', () => r.choose(0))
    step('tanaka_ok', () => r.advance())
    step('pr_sent', () => r.advance())
    step('ask_review', () => r.choose(0))
    step('review_ok', () => r.advance())
    step('deployed', () => r.advance())
    step('report_buchou', () => {
      expect(r.view()).toMatchObject({ kind: 'choice', speaker: 'yamamoto' })
      r.choose(0)
    })
    step('buchou_ack', () => expect(r.submit('承知いたしました')).toEqual({ correct: true }))
    step('work_after', () => r.advance())
    step('lunch', () => expect(r.submit('はい、ぜひ')).toEqual({ correct: true }))
    step('lunch_yes', () => r.advance())
    step('pudding', () => r.advance())
    step('lunch_end', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ fixed_staging_bug: true, ate_lunch_with_tanaka: true })
    expect(r.state.relationships).toEqual({ tanaka: 3, buchou: 1 })
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(expect.arrayContaining(['word:障害', 'word:本番', 'word:発生', 'word:復旧', 'word:現在', 'word:デプロイ', 'word:確認']))
    expect(seen.length).toBe(20)
  })

  it('mistake path: ご苦労様, wrong fix, staying quiet, interrupting, every bad 朝会 report, 了解しました, declining lunch', () => {
    const r = new QuestRunner(quest, fresh())
    const back = (node: string) => {
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
      expect(nodeOf(r)).toBe(node)
    }
    r.advance() // arrive
    r.choose(2) // ご苦労様です → etiquette
    back('greet')
    r.choose(1) // お疲れ様です
    r.advance() // mail
    r.advance() // report
    expect(r.submit('すてーじんぐ')).toEqual({ correct: true }) // kana works
    expect(nodeOf(r)).toBe('cause')
    r.choose(1) // restart the database
    expect(nodeOf(r)).toBe('cause_wrong')
    r.advance()
    r.choose(2) // production logs
    expect(nodeOf(r)).toBe('cause_wrong')
    r.advance()
    r.choose(0)
    r.advance() // found
    r.choose(1) // say nothing → etiquette
    back('admit')
    r.choose(0)
    r.advance() // tanaka_ok
    r.advance() // pr_sent
    r.choose(2) // tap the shoulder → etiquette
    back('ask_review')
    r.choose(1) // 今ちょっといいですか
    r.advance() // review_ok
    r.advance() // deployed
    for (const i of [1, 2, 3]) {
      r.choose(i)
      back('report_buchou')
    }
    r.choose(0)
    expect(nodeOf(r)).toBe('buchou_ack')
    expect(r.submit('了解しました')).toEqual({ correct: true }) // correct Japanese, softer register → its own branch
    expect(nodeOf(r)).toBe('ryoukai')
    r.advance()
    expect(nodeOf(r)).toBe('work_after')
    r.advance()
    expect(r.submit('すみません、今日はちょっと')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('lunch_no')
    r.advance()
    expect(nodeOf(r)).toBe('lunch_end')
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.fixed_staging_bug).toBe(true)
    expect(r.state.flags.ate_lunch_with_tanaka).toBeUndefined()
    expect(r.state.taughtToday).toContain('word:承知') // taught on ryoukai, whose text has it (R22)
    // tanaka: −1 (ご苦労様) +1 −1 (quiet) +1 −1 (shoulder) +1; buchou: −1 −1 (casual, hiding) 0 (させていただく) +1
    expect(r.state.relationships).toEqual({ tanaka: 0, buchou: -1 })
  })

  it('lunch together without the pudding skips the pudding line', () => {
    const r = start('lunch')
    expect(r.submit('いいですね')).toEqual({ correct: true })
    r.advance()
    expect(nodeOf(r)).toBe('lunch_end')
  })

  const inputOf = (id: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'input') throw new Error(`${id} is not an input`)
    return n
  }
  const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
  const inputs = ['where_env', 'buchou_ack', 'lunch']

  for (const id of inputs) {
    it(`${id}: every base and branch answer, in kanji and in kana, goes to its own next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      const lists = [{ accept: n.accept, next: n.next }, ...(n.branches ?? [])]
      for (const { accept, next } of lists) {
        for (const a of accept) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
            expect(nodeOf(r), `${id}: ${typed}`).toBe(next)
          }
        }
      }
    })

    it(`${id}: no answer is listed in both directions`, () => {
      const n = inputOf(id)
      const base = new Set(n.accept.flatMap((a) => [a.norm, a.readingNorm]))
      for (const b of n.branches ?? []) for (const a of b.accept) expect(base.has(a.readingNorm), `${id}: ${a.raw}`).toBe(false)
    })
  }

  it('the two questions with two natural answers branch; the comprehension question does not', () => {
    expect(inputOf('where_env').branches).toBeUndefined()
    expect(inputOf('buchou_ack').branches?.length).toBe(1)
    expect(inputOf('lunch').branches?.length).toBe(1)
  })

  it.each([
    ['where_env', '本番環境です'],
    ['where_env', '本番'],
    ['buchou_ack', 'ご苦労様です'],
    ['lunch', '大丈夫です'], // ambiguous to an invitation: in neither list
    ['lunch', '承知しました'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('every speaking node has the full hint ladder and the quest meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    expect(nodes.filter((n) => n.type === 'input').length).toBeGreaterThanOrEqual(2)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
    expect(nodes.some((n) => n.type === 'line' && n.style === 'document')).toBe(true)
  })

  it('readings: 朝会, ２時, 目下, 今お時間, 一人, 唐揚げ, 正しく', () => {
    const tokensOf = (id: string, part: 'text' | 'note' = 'text') => {
      const n = quest.nodes[id]
      if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
      return part === 'text' ? (n.text?.tokens ?? []) : n.hints.note.tokens
    }
    const reading = (id: string, surface: string, part: 'text' | 'note' = 'text') => tokensOf(id, part).find((k) => k.surface === surface)?.reading
    expect(reading('review_ok', '朝会')).toBe('ちょうかい')
    expect(reading('report', '２時')).toBe('にじ')
    expect(reading('lunch_end', '唐揚げ')).toBe('からあげ')
    expect(reading('mail', '正しく', 'note')).toBe('ただしく')
    const ask = quest.nodes.ask_review
    if (ask?.type !== 'choice') throw new Error('ask_review is not a choice')
    expect(ask.options[0]?.text.tokens.find((k) => k.surface === '今')?.reading).toBe('いま')
    const greet = quest.nodes.greet
    if (greet?.type !== 'choice') throw new Error('greet is not a choice')
    expect(greet.options[2]?.etiquette?.ja.tokens.find((k) => k.surface === '目下')?.reading).toBe('めした')
    const lunch = inputOf('lunch')
    expect(lunch.branches?.[0]?.accept.find((a) => a.raw.includes('一人'))?.readingNorm).toContain('ひとり')
  })

  it('報連相 reads ほうれんそう (admit note and etiquette, 朝会 etiquette) and 一文字 reads いちもじ', () => {
    const r = (tokens: { surface: string; reading: string }[], surface: string) => tokens.find((k) => k.surface === surface)?.reading
    const admit = quest.nodes.admit
    const rep = quest.nodes.report_buchou
    const found = quest.nodes.found
    if (admit?.type !== 'choice' || rep?.type !== 'choice' || found?.type !== 'line') throw new Error('unexpected node types')
    expect(r(admit.hints.note.tokens, '報連相')).toBe('ほうれんそう')
    expect(r(admit.options[1]!.etiquette!.ja.tokens, '報連相')).toBe('ほうれんそう')
    expect(r(rep.options[2]!.etiquette!.ja.tokens, '報連相')).toBe('ほうれんそう')
    expect(r(found.text.tokens, '一文字')).toBe('いちもじ')
  })

  it('the 朝会 report uses 〜により and いたします; the review request says what is needed; the pudding is seen in the bag', () => {
    const rep = quest.nodes.report_buchou
    const ask = quest.nodes.ask_review
    const pudding = quest.nodes.pudding
    if (rep?.type !== 'choice' || ask?.type !== 'choice' || pudding?.type !== 'line') throw new Error('unexpected node types')
    expect(rep.options[0]?.text.raw).toBe('昨日の私の設定ミスにより、ステージング環境で障害が発生しておりました。先ほど修正をデプロイし、現在は復旧しております。本番環境への影響はございません。今後は確認を徹底いたします。申し訳ありませんでした。')
    for (const i of [0, 1]) expect(ask.options[i]?.text.raw).toContain('プルリクのレビューをお願いしたいんですが。')
    expect(ask.options[2]?.etiquette?.ja.raw).toContain('見ていただけますか')
    expect(pudding.text.raw).toContain('袋に入ってるの')
  })

  // Fix round 1: answers the review found missing. Each must be accepted and lead to its own next.
  it.each([
    ['where_env', 'ステージング環境で起きてます', 'cause'],
    ['where_env', 'ステージングだけ', 'cause'],
    ['where_env', 'ステージング環境みたいです', 'cause'],
    ['where_env', 'ステージングみたいです', 'cause'],
    ['buchou_ack', 'はい、承知しました、見直しておきます', 'work_after'],
    ['buchou_ack', '承知いたしました、田中さんと見直します', 'work_after'],
    ['buchou_ack', '承知しました、田中さんと見直しておきます', 'work_after'],
    ['buchou_ack', 'はい、田中さんと見直しておきます', 'work_after'],
    ['buchou_ack', '見直します', 'work_after'],
    ['buchou_ack', 'はい、見直します', 'work_after'],
    ['buchou_ack', 'わかりました、ありがとうございます', 'work_after'],
    ['buchou_ack', '了解いたしました', 'ryoukai'],
    ['buchou_ack', 'はい、了解いたしました', 'ryoukai'],
    ['lunch', 'いいですよ', 'lunch_yes'],
    ['lunch', 'はい、いいですよ', 'lunch_yes'],
    ['lunch', '行きましょう', 'lunch_yes'],
    ['lunch', 'はい、行きましょう', 'lunch_yes'],
    ['lunch', 'ご一緒します', 'lunch_yes'],
    ['lunch', 'ぜひご一緒させてください', 'lunch_yes'],
    ['lunch', 'ご一緒させてください', 'lunch_yes'],
    ['lunch', '食べたいです', 'lunch_yes'],
    ['lunch', 'ごめんなさい、今日はちょっと', 'lunch_no'],
    ['lunch', 'すみません、今日は遠慮しておきます', 'lunch_no'],
    ['lunch', '今日は遠慮しておきます', 'lunch_no'],
    ['lunch', 'すみません、また今度で', 'lunch_no'],
  ])('%s accepts %s → %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('day1.yaml plays the office after the konbini, and the review stays last', () => {
    const day = parseDayYaml(readFileSync('content/days/day1.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day1-office', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})

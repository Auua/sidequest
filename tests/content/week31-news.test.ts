// The week 31 news items (content/news/day211.yaml … day217.yaml) and day files, compiled with the real dictionary.
// プール開き at the 市 eighteen primary schools this week (プールカード, 準備運動, no running), a 梅雨の晴れ間 with a
// 真夏日 of 三十一度 (rain again from tomorrow), the last day of 駅の近くの神社's 茅の輪 (Wed 30 June; the 人形 rite
// at 六時, the ring until 八時), the fictional かもめ浜海水浴場 opening about ten days early on 1 July (lifeguards
// 九時–五時), a survey of the summer bonus (about 四十二万円; most save it), the 市立図書館 children courses
// starting today (読み聞かせの会 for ages four to seven in the 子ども室 at 十時; the 読書感想文 course), and the
// 梅雨前線 moving north again (cloudy today, rain from tonight; 梅雨明け about mid-July).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [211, 212, 213, 214, 215, 216, 217]
const DATES: Record<number, [string, string, string]> = {
  211: ['2027-06-28', '月曜日', '二百十一日目'],
  212: ['2027-06-29', '火曜日', '二百十二日目'],
  213: ['2027-06-30', '水曜日', '二百十三日目'],
  214: ['2027-07-01', '木曜日', '二百十四日目'],
  215: ['2027-07-02', '金曜日', '二百十五日目'],
  216: ['2027-07-03', '土曜日', '二百十六日目'],
  217: ['2027-07-04', '日曜日', '二百十七日目'],
}
let build: ContentBuild

beforeAll(async () => {
  if (hasData) build = await fullBuild()
}, 120000)

const item = (day: number) => {
  const n = build.news.find((x) => x.src.day === day)
  if (!n) throw new Error(`no news for day ${day}`)
  return n
}

const words = (day: number) => {
  const { news } = item(day).result
  return [news.headline, ...news.sentences].flatMap((rt) => rt.tokens)
}
const word = (day: number, surface: string) => words(day).find((t) => t.surface === surface)
const all = (day: number, surface: string) => words(day).filter((t) => t.surface === surface)

describe.skipIf(!hasData)('week 31 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 6 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
  })
  it.each(DAYS)('day %i has no {player}, is authored, has a review state and names no real city', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋/u)
    expect(src.source).toBe('authored')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('names no shop, no person, no client and no quest detail (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toMatch(/山口|藤井|佐藤|陽太|井上|高橋|鈴木|部長|森|松田|蓮|ハルト|中村|まるや|さくら台|大川|商事|ショールーム|ねこのポストやさん|本配属|梅酒|かき氷/u)
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toContain('降り')
  })
  it('day 211: プール開き at the 市 eighteen primary schools this week; プールカード, 準備運動, no running', () => {
    const { headline, text } = item(211).src
    expect(headline).toBe('市内の小学校、プール開き')
    expect(text).toContain('市内の小学校では、今週から、夏のプールの授業が始まります')
    expect(text).toContain('十八の小学校すべてで、今週中にプール開きが行われる予定です')
    expect(text).toContain('保護者がサインした「プールカード」')
    expect(text).toContain('入る前に必ず準備運動をすることや、プールサイドを走らないこと')
    expect(all(211, 'プール開き').length + all(211, '開き').length).toBeGreaterThan(0)
    expect(words(211).map((t) => t.reading).join('')).toContain('ぷーるびらき')
  })
  it('day 212: a 梅雨の晴れ間 on Tue 29 June, 三十一度 forecast, a 真夏日; rain again from tomorrow', () => {
    const { headline, text } = item(212).src
    expect(headline).toBe('梅雨の晴れ間、真夏日に')
    expect(text).toContain('市内の最高気温は三十一度の予想で、三十度を超える「真夏日」になる見込みです')
    expect(text).toContain('のどがかわく前に、こまめに水分をとってください')
    expect(text).toContain('あすからはまた雨の日が続く見込みです')
    expect(words(212).map((t) => t.reading).join('')).toContain('まなつび')
    expect(word(212, '後')).toMatchObject({ reading: 'あと' })
  })
  it('day 213: the last day of the 茅の輪 at 駅の近くの神社, Wed 30 June; the 人形 rite at 六時; the ring until 八時', () => {
    const { headline, text } = item(213).src
    expect(headline).toBe('夏越の祓、茅の輪は今日まで')
    expect(text).toContain('駅の近くの神社の茅の輪は、きょう六月三十日が最後の日です')
    expect(text).toContain('夕方六時から、納められた人形をはらう神事が行われ、茅の輪は夜八時までくぐることができます')
    expect(word(213, '夏越の祓')).toMatchObject({ reading: 'なごしのはらえ', dictId: '2244600' })
    expect(all(213, '茅の輪').every((t) => t.reading === 'ちのわ' && t.dictId === '2244590')).toBe(true)
    expect(word(213, '人形')).toMatchObject({ reading: 'ひとがた', gloss: 'paper figure (for purification)' })
    expect(word(213, '間')).toMatchObject({ reading: 'あいだ' })
  })
  it('day 214: the fictional かもめ浜海水浴場 opens on Thu 1 July, about ten days early; lifeguards 九時–五時; good news', () => {
    const { headline, text } = item(214).src
    expect(headline).toBe('海開き、今年は少し早く')
    expect(text).toContain('「かもめ浜海水浴場」で、きょう七月一日、海開きが行われました')
    expect(text).toContain('十日ほど早くなりました')
    expect(text).toContain('毎日午前九時から午後五時まで、ライフセーバーがいます')
    expect(all(214, '海開き').every((t) => t.reading === 'うみびらき')).toBe(true)
    expect(all(214, '海開き')).toHaveLength(3)
    expect(word(214, '一日')).toMatchObject({ reading: 'ついたち' })
    expect(word(214, '後')).toMatchObject({ reading: 'あと' })
    expect(words(214).map((t) => t.reading).join('')).toContain('かもめはま')
  })
  it('day 215: a survey of 千人: the average summer bonus about 四十二万円; 貯金 first; about 二割 get none', () => {
    const { headline, text } = item(215).src
    expect(headline).toBe('夏のボーナス、平均は')
    expect(text).toContain('今年の夏のボーナスの平均は約四十二万円で、去年より一万円ほど多くなりました')
    expect(text).toContain('「貯金」と答えた人がいちばん多く、半分以上でした')
    expect(text).toContain('「ボーナスは出ない」と答えた人も、二割ほどいた')
    expect(word(215, '聞い')).toMatchObject({ dictId: '1591110', sense: 2 })
  })
  it('day 216: the 市立図書館 children courses start today, Sat 3 July; 読み聞かせの会 in the 子ども室 at 十時 (ages 4–7)', () => {
    const { headline, text } = item(216).src
    expect(headline).toBe('図書館の夏休み講座、始まる')
    expect(text).toContain('市立図書館では、きょうから')
    expect(text).toContain('子ども室では、午前十時から、四歳から七歳ぐらいの子どもたちに絵本を読む「読み聞かせの会」が開かれます')
    expect(text).toContain('小学三年生から六年生を対象にした「読書感想文の書き方講座」')
    expect(all(216, '読み聞かせ').every((t) => t.reading === 'よみきかせ')).toBe(true)
    expect(all(216, '読み聞かせ')).toHaveLength(2)
    expect(word(216, '間')).toMatchObject({ reading: 'あいだ' })
  })
  it('day 217: the 梅雨前線 moves north again; cloudy today, rain from tonight; 梅雨明け about mid-July', () => {
    const { headline, text } = item(217).src
    expect(headline).toBe('梅雨前線、ふたたび北へ')
    expect(text).toContain('梅雨前線が、ふたたび北へ上がってきています')
    expect(text).toContain('きょうは一日くもりで、雨は夜になってからの見込みです')
    expect(text).toContain('梅雨明けは、例年どおり七月の半ばごろになりそうだ')
    expect(word(217, '洗濯物')).toMatchObject({ reading: 'せんたくもの' })
  })
})

// The week 33 news items (content/news/day225.yaml … day231.yaml) and day files, compiled with the real dictionary.
// お盆 reserved seats on sale tomorrow at 十時, one month ahead (the seats for Fri 13 Aug; apps, windows, machines),
// the first day of sales (apps hard to reach; most window seats on 13 Aug's 下り trains gone in minutes), more foreign
// tourists this summer (the station's new English and Chinese boards), second-year junior-high pupils' 職場体験 for
// three days (shops, 保育園, 消防署), 梅雨明け three days earlier than average (三十三度 from tomorrow), the 駅前の
// デパート's 浴衣フェア (men's 浴衣, 着方, rental and 着付け on the 花火 day), and the 海の日 三連休 (crowds, jams).
// 新幹線 and 浴衣 leave the banned list this week: ruling 1's news items are about them, in general terms only.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [225, 226, 227, 228, 229, 230, 231]
const DATES: Record<number, [string, string, string]> = {
  225: ['2027-07-12', '月曜日', '二百二十五日目'],
  226: ['2027-07-13', '火曜日', '二百二十六日目'],
  227: ['2027-07-14', '水曜日', '二百二十七日目'],
  228: ['2027-07-15', '木曜日', '二百二十八日目'],
  229: ['2027-07-16', '金曜日', '二百二十九日目'],
  230: ['2027-07-17', '土曜日', '二百三十日目'],
  231: ['2027-07-18', '日曜日', '二百三十一日目'],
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
const reading = (day: number) => words(day).map((t) => t.reading).join('')

describe.skipIf(!hasData)('week 33 news', () => {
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
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋|京都/u)
    expect(src.source).toBe('authored')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('names no shop, no person, no client, no railway company and no quest detail (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toMatch(
      /山口|藤井|葵|佐藤|中島|美和|陽太|井上|高橋|鈴木|部長|森|松田|蓮|ハルト|中村|まるや|さくら台|大川|商事|本配属|梅酒|かき氷|和菓子屋|名刺|古紙|提案|明細|ミニトマト|バジル|フィルター|本屋|ずんだ|かまぼこ|駅員|朝会|打ち合わせ|通路側|号車|基本情報|試験|仏壇|迎え火|冷やし|ラーメン|期末|休暇|あさがお|帯|東口|JR/u,
    )
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toContain('降り')
  })
  it('day 225: お盆 reserved seats on sale tomorrow (Tue 13 July) at 十時, one month ahead: the seats for Fri 13 Aug', () => {
    const { headline, text } = item(225).src
    expect(headline).toBe('お盆の指定席、あす発売')
    expect(text).toContain('指定席は、乗る日の一か月前の午前十時に発売される')
    expect(text).toContain('来月十三日の金曜日の席が売り出されます')
    expect(text).toContain('駅の窓口や券売機のほか、スマートフォンのアプリでもできます')
    expect(text).toContain('前の日までに登録をすませて、乗りたい列車を決めておく')
    expect(word(225, '一か月')).toMatchObject({ reading: 'いっかげつ' })
    expect(word(225, '券売機')).toMatchObject({ reading: 'けんばいき' })
  })
  it('day 226: the first day of sales (today at 十時): apps hard to reach; most window seats on 13 Aug went in minutes', () => {
    const { headline, text } = item(226).src
    expect(headline).toBe('指定席、発売初日に混雑')
    expect(text).toContain('きょう午前十時、お盆の時期の指定席の発売が始まりました')
    expect(text).toContain('しばらくの間、つながりにくくなりました')
    expect(text).toContain('来月十三日の金曜日の下りの列車では、窓側の席の多くが、数分で売り切れた')
    expect(text).toContain('まだ席が残っている列車もある')
    expect(reading(226)).toContain('まどがわ')
  })
  it('day 227: more foreign tourists this summer; the station has new boards in English and Chinese', () => {
    const { headline, text } = item(227).src
    expect(headline).toBe('外国人観光客、夏も増える')
    expect(text).toContain('市の観光協会によると')
    expect(text).toContain('今月二十四日の花火大会や、お盆の時期には')
    expect(text).toContain('英語と中国語でも書かれた新しい案内板')
    expect(text).toContain('やさしい日本語で声をかけてみてください')
    expect(word(227, '二十四日')).toMatchObject({ reading: 'にじゅうよっか' })
  })
  it('day 228: second-year junior-high pupils try jobs for three days (shops, 保育園, the 消防署)', () => {
    const { headline, text } = item(228).src
    expect(headline).toBe('中学生の職場体験')
    expect(text).toContain('市内の中学校の二年生が、きのうから三日間、町の店や会社で仕事を体験しています')
    expect(text).toContain('商店街の店や保育園、消防署など')
    expect(text).toContain('ホースで水をかける練習をしました')
    expect(word(228, '三日間')).toMatchObject({ reading: 'みっかかん' })
    expect(word(228, '一人')).toMatchObject({ reading: 'ひとり' })
  })
  it('day 229: 梅雨明け announced today (Fri 16 July), three days earlier than average; 三十三度 Sat and Sun', () => {
    const { headline, text } = item(229).src
    expect(headline).toBe('梅雨明け、平年より早く')
    expect(text).toContain('気象台は、きょう午前、この地方が梅雨明けしたとみられると発表しました')
    expect(text).toContain('平年より三日早い梅雨明けです')
    expect(text).toContain('あすもあさっても三十三度の予想です')
    expect(word(229, '三日')).toMatchObject({ reading: 'みっか' })
    expect(reading(229)).toContain('つゆあけ')
  })
  it('day 230: the 駅前のデパート 浴衣フェア before the 花火大会: men\'s 浴衣, 着方, rental and 着付け', () => {
    const { headline, text } = item(230).src
    expect(headline).toBe('デパートで浴衣フェア')
    expect(text).toContain('来週土曜日の花火大会を前に、駅前のデパートで「浴衣フェア」が開かれています')
    expect(text).toContain('男性用の浴衣も去年より多くそろえた')
    expect(text).toContain('店の人が着方を教えてくれます')
    expect(text).toContain('浴衣のレンタルも始まり、花火大会の日には、着付けもしてもらえます')
    expect(word(230, '柄')).toMatchObject({ reading: 'がら' })
  })
  it('day 231: the 海の日 三連休\'s second day: beaches and parks crowded, 三十三度, jams; busy roads tomorrow evening', () => {
    const { headline, text } = item(231).src
    expect(headline).toBe('海の日の三連休、行楽地にぎわう')
    expect(text).toContain('あすの海の日までの三連休の二日目のきょう')
    expect(text).toContain('市内の最高気温は三十三度で')
    expect(text).toContain('高速道路では、海へ向かう車で、朝から渋滞が続きました')
    expect(word(231, '二日目')).toMatchObject({ reading: 'ふつかめ' })
    expect(reading(231)).toContain('かぞくづれ')
  })
})

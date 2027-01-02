// The week 40 news items (content/news/day274.yaml … day280.yaml) and day files, compiled with the real dictionary.
// All seven are the town's news (the unnamed 市, the 気象台, the 警察). Mon 30 Aug: あさって (Wed 1 Sep) is 二百十日,
// the old storm day for rice farmers; after 台風十一号 no new typhoon, none expected this week. Tue 31: the last day of
// the summer holidays (the 市立図書館 to 夜八時 to the end of the month, news 271; families finishing homework). Wed 1
// Sep: 防災の日, 二学期 begins, drills at schools (after the 始業式), companies and offices; check the 非常持ち出し袋,
// three days' water (九リットル) per person. Thu 2: school back since yesterday; volunteers and parents at the
// crossings in the morning; the police ask drivers to slow down 七時〜八時半. Fri 3: 秋の味覚 (梨, ぶどう, さんま).
// Sat 4: 月見団子 orders open today at the 和菓子店 and the 駅前のデパート, for the 十五夜 on Wed 15 Sep. Sun 5: 秋の気配
// (22° this morning, とんぼ, すすき), still 32° in the day.
// Off the banned list, as the brief: 二学期 and 防災の日 (news 273), 非常持ち出し袋 (news 49), 梨, 予約, 十五夜, 月見,
// すすき and とんぼ, the デパート, 秋.
// On it: the quests' people and places (the office, the showroom, 保育園, 土手, the 仕切り), the meeting and its
// dates, the score, the drill's details (エレベーター, 階段, 駐車場), the bag's contents, 蓮くん's day (プール,
// 日焼け, ピーマン, トマト), the 団子's count and pickup, 母's call (稲刈り, 敬老の日), and the week's targets' phrasing.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [274, 275, 276, 277, 278, 279, 280]
const DATES: Record<number, [string, string, string]> = {
  274: ['2027-08-30', '月曜日', '二百七十四日目'],
  275: ['2027-08-31', '火曜日', '二百七十五日目'],
  276: ['2027-09-01', '水曜日', '二百七十六日目'],
  277: ['2027-09-02', '木曜日', '二百七十七日目'],
  278: ['2027-09-03', '金曜日', '二百七十八日目'],
  279: ['2027-09-04', '土曜日', '二百七十九日目'],
  280: ['2027-09-05', '日曜日', '二百八十日目'],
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
const allText = () => DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')

describe.skipIf(!hasData)('week 40 news', () => {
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
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋|京都|沖縄|九州|四国/u)
    expect(src.source).toBe('authored')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('the only typhoon named is last week\'s 台風十一号 (no new number, no name)', () => {
    const text = allText()
    expect(new Set(text.match(/台風[一二三四五六七八九十0-9０-９]+号/gu))).toEqual(new Set(['台風十一号']))
    expect(text).not.toMatch(/台風[ァ-ヶー]/u)
  })
  it('names no shop, no person, no client and no quest detail (quests own those)', () => {
    expect(allText()).not.toMatch(
      /山口|藤井|佐藤|中島|蓮|陽太|健太|井上|松田|森|高橋|鈴木|中村|部長|課長|ハルト|ユイ|大川|商事|青葉|ショールーム|グリーンハイツ|まるや|本社|会議|夕会|七十四点|試験|過去問|保育園|プール|日焼け|ピーマン|トマト|土手|橋|仕切り|エレベーター|階段|駐車場|懐中電灯|電池|単三|ラジオ|保険証|賞味期限|十五個|地下|受け取|稲刈り|敬老|おばあちゃん|定休日|電話|にかわ|ばいい|ことはない|こともない|がたい|てはいけない|といけない|くせに|のではない|ようとし|とみえる|と見える|とても|なんか|なんて|んだって/u,
    )
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    expect(allText()).not.toContain('降り')
  })
  it('day 274: あさって (Wed 1 Sep) is 二百十日, the farmers\' storm day; no new typhoon expected this week', () => {
    const { headline, text } = item(274).src
    expect(headline).toBe('あさって、二百十日')
    expect(text).toContain('あさっての九月一日は、「二百十日」です')
    expect(text).toContain('立春から数えて二百十日目')
    expect(text).toContain('農家の人たち')
    expect(text).toContain('台風十一号のあと、南の海上では新しい台風は発生しておらず')
    expect(text).toContain('今週は、この地方に台風が近づく心配はない見込みです')
    expect(word(274, '一日')).toMatchObject({ reading: 'ついたち' })
    expect(word(274, '二百十日')).toMatchObject({ reading: 'にひゃくとおか', dictId: '1463030' })
    expect(word(274, '二百十日目')).toMatchObject({ reading: 'にひゃくとおかめ' })
    expect(word(274, '米')).toMatchObject({ reading: 'こめ' })
  })
  it('day 275: the last day of the summer holidays; the library to 夜八時 to the end of the month; families', () => {
    const { headline, text } = item(275).src
    expect(headline).toBe('宿題、最後の日')
    expect(text).toContain('きょうで夏休みが終わります')
    expect(text).toContain('今月いっぱい夜八時まで開館していて')
    expect(text).toContain('子どもの残った宿題を家族で手伝ったり')
    expect(text).toContain('あすからは、ふだんの開館時間に戻ります')
    expect(word(275, 'いっぱい')).toMatchObject({ dictId: '1165670', sense: 5 })
    expect(word(275, 'ふだん')).toMatchObject({ dictId: '1497180' })
  })
  it('day 276: 防災の日; 二学期 begins; drills at schools and companies; the 非常持ち出し袋 and three days\' water', () => {
    const { headline, text } = item(276).src
    expect(headline).toBe('防災の日')
    expect(text).toContain('きょうは「防災の日」です')
    expect(text).toContain('きょうから二学期が始まり、始業式のあとに避難訓練をする学校')
    expect(text).toContain('会社や役所でも')
    expect(text).toContain('非常持ち出し袋の中身を確かめるよう')
    expect(text).toContain('一人あたり三日分、九リットルほどを目安に')
    expect(words(276).map((t) => t.reading).join('')).toContain('にがっき')
    expect(word(276, '始業式')).toMatchObject({ reading: 'しぎょうしき' })
    expect(word(276, '非常持ち出し袋')).toMatchObject({ reading: 'ひじょうもちだしぶくろ', dictId: '2139820' })
    expect(word(276, '三日分')).toMatchObject({ reading: 'みっかぶん' })
    expect(word(276, '一人')).toMatchObject({ reading: 'ひとり' })
  })
  it('day 277: school back since yesterday; the 見守り at crossings; drivers slow down 七時〜八時半', () => {
    const { headline, text } = item(277).src
    expect(headline).toBe('新学期、始まる')
    expect(text).toContain('きのうから二学期が始まり')
    expect(text).toContain('交差点に地域のボランティアや保護者が立って、学校へ向かう子どもたちを見守っています')
    expect(text).toContain('朝の七時から八時半ごろは、通学路では特にスピードを落として')
    expect(word(277, '通学路')).toMatchObject({ reading: 'つうがくろ', dictId: '2399690' })
    expect(word(277, '七時')).toMatchObject({ reading: 'しちじ' })
  })
  it('day 278: 秋の味覚 in the shops: 梨, ぶどう and さんま', () => {
    const { headline, text } = item(278).src
    expect(headline).toBe('秋の味覚、店頭に')
    expect(text).toContain('梨やぶどう')
    expect(text).toContain('ことしもさんまが入ってきました')
    expect(text).toContain('旬の物')
    expect(word(278, '味覚')).toMatchObject({ reading: 'みかく', dictId: '1527020' })
    expect(word(278, '梨')).toMatchObject({ reading: 'なし' })
  })
  it('day 279: 月見団子 orders from today at the 和菓子店 and the 駅前のデパート, for the 十五夜 on Wed 15 Sep', () => {
    const { headline, text } = item(279).src
    expect(headline).toBe('十五夜の団子、予約始まる')
    expect(text).toContain('ことしの十五夜は、九月十五日の水曜日です')
    expect(text).toContain('市内の和菓子店や駅前のデパートでは、きょうから、月見団子の予約の受け付けが始まりました')
    expect(text).toContain('早めに予約してほしい')
    expect(word(279, '月見団子')).toMatchObject({ reading: 'つきみだんご', dictId: '2775530' })
    expect(word(279, '和菓子店')).toMatchObject({ reading: 'わがしてん', dictId: '2654430' })
    expect(word(279, '十五夜')).toMatchObject({ reading: 'じゅうごや' })
  })
  it('day 280: 秋の気配: cooler mornings, とんぼ and すすき; still 三十二度 in the day', () => {
    const { headline, text } = item(280).src
    expect(headline).toBe('秋の気配')
    expect(text).toContain('朝晩は少しずつ涼しくなってきました')
    expect(text).toContain('とんぼの飛ぶ姿')
    expect(text).toContain('すすきの穂')
    expect(text).toContain('きょうも三十二度まで気温が上がる見込みです')
    expect(word(280, '朝晩')).toMatchObject({ reading: 'あさばん' })
    expect(word(280, '穂')).toMatchObject({ reading: 'ほ' })
  })
})

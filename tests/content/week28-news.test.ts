// The week 28 news items (content/news/day190.yaml … day196.yaml) and day files, compiled with the real dictionary.
// 熱中症 (蒸し暑い; up to 三十度 this afternoon; drink before you are thirsty; 経口補水液 when unwell), foreign tourists
// to hydrangea temples (月見寺 among them; weekend crowds; manners), a primary school's プール開き (二十七度; lessons to
// mid-July), 時の記念日 and the station's 大時計 (cleaned and checked every year on 10 June; over forty years old),
// 暦の上で入梅 (11 June; this year's 梅雨入り on 29 May), 月見寺's 紫陽花まつり today and tomorrow (千株; no branches
// broken, no tripods on the 石段), and heavy rain (up to 百ミリ by tomorrow morning; the 川沿いの土手 path may close).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [190, 191, 192, 193, 194, 195, 196]
const DATES: Record<number, [string, string, string]> = {
  190: ['2027-06-07', '月曜日', '百九十日目'],
  191: ['2027-06-08', '火曜日', '百九十一日目'],
  192: ['2027-06-09', '水曜日', '百九十二日目'],
  193: ['2027-06-10', '木曜日', '百九十三日目'],
  194: ['2027-06-11', '金曜日', '百九十四日目'],
  195: ['2027-06-12', '土曜日', '百九十五日目'],
  196: ['2027-06-13', '日曜日', '百九十六日目'],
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

describe.skipIf(!hasData)('week 28 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 6 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
  })
  it.each(DAYS)('day %i has no {player}, is authored and names no real city', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋/u)
    expect(src.source).toBe('authored')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('names no shop, no person and no quest detail (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.text).join('')
    expect(text).not.toMatch(/山口|藤井|佐藤|陽太|井上|高橋|鈴木|部長|蓮|ハルト|そば屋|まるや|薬局/u)
  })
  it('day 190: muggy, up to 三十度 this afternoon; drink before thirst; 経口補水液 when unwell; pins', () => {
    const { headline, text } = item(190).src
    expect(headline).toBe('熱中症、早めの対策を')
    expect(text).toContain('気温が三十度まで上がる見込みです')
    expect(text).toContain('のどが渇く前に、水やお茶を少しずつ飲む')
    expect(text).toContain('具合が悪いと感じたときは、経口補水液を飲むといい')
    expect(all(190, '熱中症')).toHaveLength(2)
    expect(all(190, '熱中症').every((t) => t.reading === 'ねっちゅうしょう' && t.dictId === '2097700')).toBe(true)
    expect(word(190, '経口補水液')).toMatchObject({ reading: 'けいこうほすいえき', dictId: '2834479' })
    expect(word(190, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(190, 'とる')).toMatchObject({ dictId: '1326980', sense: 6 })
  })
  it('day 191: tourists to hydrangea temples; 月見寺 crowded this weekend; manners; pins', () => {
    const { headline, text } = item(191).src
    expect(headline).toBe('外国人観光客、紫陽花の寺へ')
    expect(text).toContain('外国からの観光客が増えています')
    expect(text).toContain('月見寺など、紫陽花で知られるお寺では、この週末、特に混雑が予想される')
    expect(text).toContain('ほかの人の通り道をふさがない')
    expect(word(191, '月見寺')).toMatchObject({ reading: 'つきみでら' })
    expect(word(191, '月見寺')?.gloss).toBeDefined()
    expect(word(191, '境内')).toMatchObject({ reading: 'けいだい' })
    expect(word(191, 'ふさが')).toMatchObject({ dictId: '1602590', sense: 1 })
  })
  it('day 192: a primary school\'s プール開き; 二十七度; swimming to mid-July; pins', () => {
    const { headline, text } = item(192).src
    expect(headline).toBe('小学校でプール開き')
    expect(text).toContain('市内の小学校でプール開きが行われ')
    expect(text).toContain('気温が二十七度まで上がりました')
    expect(text).toContain('七月の半ばまで続く')
    expect(all(192, 'プール開き')).toHaveLength(2)
    expect(all(192, 'プール開き').every((t) => t.dictId === '2259150')).toBe(true)
    expect(word(192, '泳げる')).toMatchObject({ reading: 'およげる', dictId: '1174340' })
    expect(word(192, '笛')).toMatchObject({ dictId: '1437310', sense: 1 })
  })
  it('day 193: 時の記念日 (10 June); the station\'s 大時計 cleaned and checked; pins', () => {
    const { headline, text } = item(193).src
    expect(headline).toBe('時の記念日、駅の大時計')
    expect(text).toContain('きょう六月十日は「時の記念日」です')
    expect(text).toContain('駅の改札の上にある大時計は、四十年以上前から')
    expect(text).toContain('毎年この日に合わせて、大時計の掃除と点検をしていて')
    expect(text).toContain('水時計')
    expect(word(193, '六月十日')).toMatchObject({ reading: 'ろくがつとおか', gloss: 'the tenth of June' })
    expect(all(193, '大時計')).toHaveLength(3)
    expect(all(193, '大時計').every((t) => t.reading === 'おおどけい' && t.gloss === 'big clock')).toBe(true)
    expect(word(193, '文字盤')).toMatchObject({ reading: 'もじばん', dictId: '1723170', sense: 0 })
    expect(word(193, '針')).toMatchObject({ reading: 'はり', dictId: '1366210', sense: 3 })
    expect(word(193, '日本')).toMatchObject({ reading: 'にほん' })
    expect(word(193, '上り')).toMatchObject({ reading: 'のぼり' })
  })
  it('day 194: 暦の上で入梅 (11 June); 梅雨入り on 29 May, nearly two weeks earlier; pins', () => {
    const { headline, text } = item(194).src
    expect(headline).toBe('暦の上で入梅')
    expect(text).toContain('きょう六月十一日は、暦の上での「入梅」です')
    expect(text).toContain('気象台が五月二十九日に梅雨入りを発表していて、暦より二週間近く早い梅雨入りでした')
    expect(word(194, '六月十一日')).toMatchObject({ reading: 'ろくがつじゅういちにち', gloss: 'the eleventh of June' })
    expect(word(194, '五月二十九日')).toMatchObject({ reading: 'ごがつにじゅうくにち', gloss: 'the twenty-ninth of May' })
    expect(all(194, '入梅')).toHaveLength(3)
    expect(all(194, '入梅').every((t) => t.reading === 'にゅうばい' && t.dictId === '1466690')).toBe(true)
    expect(all(194, '梅雨入り').every((t) => t.reading === 'つゆいり')).toBe(true)
    expect(word(194, '来')).toMatchObject({ dictId: '1547720', sense: 3 })
  })
  it('day 195: 月見寺\'s 紫陽花まつり today and tomorrow; 千株; no branches broken, no tripods on the 石段; pins', () => {
    const { headline, text } = item(195).src
    expect(headline).toBe('月見寺で紫陽花まつり')
    expect(text).toContain('きょうとあすの二日間、「紫陽花まつり」が開かれています')
    expect(text).toContain('およそ千株の紫陽花が見ごろを迎え')
    expect(text).toContain('山門から本堂までの道')
    expect(text).toContain('花の枝を折らないことや、石段で三脚を使わないこと')
    expect(word(195, '月見町')).toMatchObject({ reading: 'つきみちょう' })
    expect(all(195, '月見寺')).toHaveLength(2)
    expect(all(195, '月見寺').every((t) => t.reading === 'つきみでら')).toBe(true)
    expect(word(195, '二日間')).toMatchObject({ reading: 'ふつかかん', dictId: '2012690' })
    expect(word(195, '見ごろ')).toMatchObject({ reading: 'みごろ', dictId: '1259590' })
    expect(word(195, '家族連れ')).toMatchObject({ reading: 'かぞくづれ', dictId: '1192190' })
    expect(word(195, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
    expect(word(195, '迎え')).toMatchObject({ dictId: '1253190', sense: 3 })
    expect(word(195, '差し')).toMatchObject({ dictId: '1291330', sense: 5 })
    expect(word(195, '一段と')).toMatchObject({ dictId: '1164690', sense: 0 })
  })
  it('day 196: heavy rain in many places; up to 百ミリ by tomorrow morning; the 土手 path may close; no damage', () => {
    const { headline, text } = item(196).src
    expect(headline).toBe('雨、各地で強まる')
    expect(text).toContain('きょうは各地で雨が強まっています')
    expect(text).toContain('多いところで百ミリの見込みです')
    expect(text).toContain('川沿いの土手の道は、水が増えた場合、通行止めになることがある')
    expect(text).not.toMatch(/被害|けが|浸水|避難/u)
    expect(word(196, '梅雨前線')).toMatchObject({ reading: 'ばいうぜんせん', dictId: '1783200' })
    expect(word(196, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(196, '土手')).toMatchObject({ reading: 'どて' })
  })
})

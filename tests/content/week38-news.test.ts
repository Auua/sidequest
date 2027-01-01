// The week 38 news items (content/news/day260.yaml … day266.yaml) and day files, compiled with the real dictionary.
// Day 260 is the 実家's home-region news on the morning the player leaves (only 県内, no 市, as days 257–259);
// days 261–266 are the town's news (the unnamed 市, the 県, and the fictional かもめ浜海水浴場 of news 214). The
// Ｕターンラッシュ at its peak today (上り 新幹線 指定席 almost full from early afternoon; 県内 expressway jams over
// 二十五キロ by the evening; until about noon tomorrow), 残暑 (三十五度 again; mornings and evenings slowly easier; the
// daytime heat all this week), the 市's primary-school pools open from today (weekdays 午前十時〜正午, free; the
// プールカード as news 211; years 1 and 2 with a 保護者), 夏バテ (don't make do with cold things; sleep; breakfast),
// かもめ浜's last swimming days (ends Sun 二十二日; ライフセーバー 午前九時〜午後五時; more クラゲ since お盆), 海の事故
// (swim inside the flags near the ライフセーバー; no serious accident so far this summer) and the last week of the
// summer holidays (the 市立図書館 open to 夜八時 instead of 夕方六時 from tomorrow for 自由研究 and 読書感想文).
// Off the banned list: 自由研究 and 読書感想文 (today's news topic), かき氷 and 写真 (not needed).
// On it this week: the quests' souvenirs (せんべい, 梅干し, 漬物, 静岡, 仙台), 六十六点, the beach day (焼きそば,
// パラソル, 砂, タオル, 日焼け止め, 帽子, 八時半), the laundry, そうめん, the targets' phrasing (ばかり, しょうがない,
// っぽい, ところが, によって違, ように言, 慣れ) and the train times.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [260, 261, 262, 263, 264, 265, 266]
const DATES: Record<number, [string, string, string]> = {
  260: ['2027-08-16', '月曜日', '二百六十日目'],
  261: ['2027-08-17', '火曜日', '二百六十一日目'],
  262: ['2027-08-18', '水曜日', '二百六十二日目'],
  263: ['2027-08-19', '木曜日', '二百六十三日目'],
  264: ['2027-08-20', '金曜日', '二百六十四日目'],
  265: ['2027-08-21', '土曜日', '二百六十五日目'],
  266: ['2027-08-22', '日曜日', '二百六十六日目'],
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

describe.skipIf(!hasData)('week 38 news', () => {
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
  it('day 260 is home-region news: 県内, never the 市', () => {
    const { headline, text } = item(260).src
    expect(headline + text).toContain('県内')
    expect(headline + text).not.toContain('市')
  })
  it('names no shop, no person, no client, no railway company and no quest detail (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toMatch(
      /山口|藤井|葵|佐藤|中島|美和|陽太|井上|高橋|鈴木|部長|森|松田|蓮|ハルト|中村|まるや|さくら台|大川|商事|本配属|梅酒|和菓子屋|名刺|古紙|提案|見積|明細|ミニトマト|トマト|バジル|フィルター|本屋|ずんだ|かまぼこ|駅員|朝会|打ち合わせ|通路側|号車|基本情報|試験|仏壇|迎え火|冷やし|ラーメン|期末|休暇|あさがお|帯|東口|JR|林|切手|インターン|台湾|中国語|浴衣|着付け|下駄|草履|スーパー|桜|橋|シート|一万発|うな重|はなみずき|扇子|寄せ書き|発表|報連相|予約システム|デパート|お土産|長靴|田んぼ|おばあちゃん|手をつな|熱帯夜|タイマー|窓側|手順書|宅配便|過去問|課長|台中|ボタン|社会人|六十点|合格|日傘|手ぬぐい|焼き菓子|羊羹|金魚飴|ほこり|詰め込|冷蔵庫|墓参り|若葉台|残暑見舞いを書|水やり|自動返信|引き継ぎ|紅葉|初心者|ゼラニウム|水ようかん|栗|和紙|稲穂|とんぼ|物置|メダカ|カエル|網|バケツ|線香|縁側|送り火|取れたて|焼きたて|揚げたて|直売|セミ|蝉|父方|健太|改札|駐車場|暑中見舞い|せんべい|梅干し|漬物|巾着|おがら|静岡|六十六点|お茶|緑茶|焼きそば|パラソル|砂|タオル|コインランドリー|洗濯|そうめん|麺|ばかり|しょうがない|っぽい|日焼け止め|帽子|保育園|早起き|慣れ|稲刈り|お米|ペース|九時半|八時半|十五時|十八時|仙台|ところが|によって違|ように言/u,
    )
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toContain('降り')
  })
  it('day 260: the Ｕターンラッシュ peaks today (Mon 16); 上り 新幹線 指定席 almost full from early afternoon; 県内 jams', () => {
    const { headline, text } = item(260).src
    expect(headline).toBe('Ｕターンラッシュ、きょうピーク')
    expect(text).toContain('Ｕターンラッシュが、きょうピークを迎えています')
    expect(text).toContain('上りの新幹線は、昼すぎから夜にかけての指定席がほとんど満席')
    expect(text).toContain('県内の高速道路でも、昼ごろから上りの車が増え')
    expect(text).toContain('二十五キロを超える渋滞が予想されています')
    expect(text).toContain('あすの昼ごろまで続く見込みです')
    expect(text).not.toContain('下り')
    expect(word(260, '迎え')).toMatchObject({ sense: 3 })
    expect(word(260, '上り')).toMatchObject({ reading: 'のぼり', dictId: '1352510', sense: 2 })
    expect(word(260, '指定席')).toMatchObject({ reading: 'していせき' })
  })
  it('day 261: 残暑 goes on; 三十五度 again this afternoon; mornings and evenings slowly easier; heatstroke advice', () => {
    const { headline, text } = item(261).src
    expect(headline).toBe('残暑、まだ続く')
    expect(text).toContain('お盆が過ぎても、厳しい残暑が続いています')
    expect(text).toContain('午後には、また三十五度まで気温が上がる見込みです')
    expect(text).toContain('朝と夜は少しずつ過ごしやすくなりますが、日中の暑さは今週いっぱい続く')
    expect(text).toContain('熱中症になりやすい')
    expect(word(261, 'いっぱい')).toMatchObject({ dictId: '1165670', sense: 5 })
    expect(word(261, '日中')).toMatchObject({ reading: 'にっちゅう', sense: 0 })
  })
  it('day 262: the 市\'s primary-school pools open from today; weekdays 午前十時〜正午, free; years 1–2 with a 保護者', () => {
    const { headline, text } = item(262).src
    expect(headline).toBe('市内の小学校でプール開放')
    expect(text).toContain('夏休みが残り二週間になり')
    expect(text).toContain('時間は平日の午前十時から正午までで')
    expect(text).toContain('だれでも無料で泳ぐことができます')
    expect(text).toContain('保護者がサインしたプールカード')
    expect(text).toContain('小学一年生と二年生は、保護者がいっしょに来ることが決まり')
    expect(word(262, '開放')).toMatchObject({ reading: 'かいほう', sense: 1 })
    expect(word(262, '後')).toMatchObject({ reading: 'あと' })
  })
  it('day 263: 夏バテ: tired and no appetite; don\'t make do with cold things; sleep; a doctor (unnamed) on breakfast', () => {
    const { headline, text } = item(263).src
    expect(headline).toBe('夏バテに注意')
    expect(text).toContain('「体がだるい」「食欲がない」といった夏バテを訴える人が増えています')
    expect(text).toContain('冷たい物だけで済ませずに')
    expect(text).toContain('ぐっすり眠るようにしましょう')
    expect(text).toContain('朝ご飯を抜かないだけでも')
    expect(word(263, '抜か')).toMatchObject({ dictId: '1478190', sense: 1 })
  })
  it('day 264: かもめ浜 swimming ends Sun 二十二日; ライフセーバー 午前九時〜午後五時; more クラゲ since お盆', () => {
    const { headline, text } = item(264).src
    expect(headline).toBe('かもめ浜、遊泳は日曜まで')
    expect(text).toContain('七月一日に海開きをした「かもめ浜海水浴場」は、あさって二十二日の日曜日で、今年の遊泳期間が終わります')
    expect(text).toContain('毎日午前九時から午後五時までです')
    expect(text).toContain('お盆を過ぎてから、浜の近くでクラゲが増えている')
    expect(word(264, '一日')).toMatchObject({ reading: 'ついたち' })
    expect(word(264, '二十二日')).toMatchObject({ reading: 'にじゅうににち' })
    expect(word(264, '上がっ')).toMatchObject({ dictId: '1352290', sense: 3 })
    expect(word(264, '海開き')).toMatchObject({ reading: 'うみびらき' })
  })
  it('day 265: 海の事故: swim inside the flags near the ライフセーバー; no serious accident this summer; nobody hurt', () => {
    const { headline, text } = item(265).src
    expect(headline).toBe('海の事故に注意')
    expect(text).toContain('必ず旗の内側で、ライフセーバーの近くで泳いでください')
    expect(text).toContain('お酒を飲んだ後は海に入らない')
    expect(text).toContain('これまで大きな事故は起きていません')
    expect(text).not.toMatch(/けが|亡くな|死|溺れ|おぼれ|[0-9０-９一二三四五六七八九十]+人/u)
    expect(word(265, '後')).toMatchObject({ reading: 'あと' })
  })
  it('day 266: the summer holidays have just over a week left; the 市立図書館 open to 夜八時 (usually 夕方六時) from tomorrow', () => {
    const { headline, text } = item(266).src
    expect(headline).toBe('夏休み、残り一週間')
    expect(text).toContain('残り一週間あまりになりました')
    expect(text).toContain('自由研究や読書感想文など')
    expect(text).toContain('あすから夏休みの終わりまで、ふだんは夕方六時までの開館時間を、夜八時まで延ばします')
    expect(word(266, '調べ物')).toMatchObject({ reading: 'しらべもの', dictId: '1716930' })
    expect(word(266, '向く')).toMatchObject({ sense: 3 })
  })
})

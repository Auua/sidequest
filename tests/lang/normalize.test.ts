import { describe, expect, it } from 'vitest'
import { matchAnswer, normalizeAnswer, numberToKana, type AcceptedAnswer } from '../../src/lang/normalize'

describe('normalizeAnswer', () => {
  it('strips punctuation', () => expect(normalizeAnswer('いいえ、大丈夫です。')).toBe('いいえ大丈夫です'))
  it('strips whitespace and full-width', () => expect(normalizeAnswer('　大丈夫です！ ')).toBe('大丈夫です'))
  it('katakana to hiragana', () => expect(normalizeAnswer('イイエ')).toBe('いいえ'))
  it('romaji to hiragana', () => expect(normalizeAnswer('iie')).toBe('いいえ'))
  it('keeps long vowel mark', () => expect(normalizeAnswer('コーヒー')).toBe('こーひー'))
  it('strips brackets, full-width and half-width', () =>
    expect(normalizeAnswer('（はい）［え］｛お｝【か】〔き〕〈く〉《け》(こ)[さ]')).toBe('はいえおかきくけこさ'))
})

describe('matchAnswer', () => {
  const accepted: AcceptedAnswer[] = [
    { raw: '大丈夫です', norm: '大丈夫です', readingNorm: 'だいじょうぶです' },
  ]
  it('matches reading', () => expect(matchAnswer('だいじょうぶです', accepted)).toBe(true))
  it('matches with punctuation', () => expect(matchAnswer('大丈夫です。', accepted)).toBe(true))
  it('matches romaji', () => expect(matchAnswer('daijoubudesu', accepted)).toBe(true))
  it('rejects partial', () => expect(matchAnswer('大丈夫', accepted)).toBe(false))
})

describe('matchAnswer with mixed kana and counter kanji', () => {
  const ans = (raw: string, readingNorm: string, altNorms?: string[]): AcceptedAnswer => ({
    raw,
    norm: normalizeAnswer(raw),
    readingNorm,
    ...(altNorms ? { altNorms } : {}),
  })
  const yen = ans('430円', '430えん', ['よんひゃくさんじゅうえん'])
  it('kana number with a counter kanji', () => expect(matchAnswer('よんひゃくさんじゅう円', [yen])).toBe(true))
  it('digits with kana counter', () => expect(matchAnswer('430えん', [yen])).toBe(true))
  it('full-width digits with kana counter', () => expect(matchAnswer('４３０えん', [yen])).toBe(true))
  it('a wrong number still fails', () => {
    expect(matchAnswer('よんひゃく円', [yen])).toBe(false)
    expect(matchAnswer('よんひゃくさんじゅうご円', [yen])).toBe(false)
  })
  it('kana time with 半', () => expect(matchAnswer('ごじ半', [ans('5時半', 'ごじはん')])).toBe(true))
  it('kana counter', () => expect(matchAnswer('さんまい', [ans('3枚', 'さんまい')])).toBe(true))
  it('tries each counter reading', () => {
    expect(matchAnswer('さん本', [ans('3本', 'さんぼん')])).toBe(true)
    expect(matchAnswer('ろっ本', [ans('6本', 'ろっぽん')])).toBe(true)
    expect(matchAnswer('いち本', [ans('2本', 'にほん')])).toBe(false)
  })
  it('works without altNorms (old compiled content)', () => expect(matchAnswer('ごじ半', [{ raw: '5時半', norm: '5時半', readingNorm: 'ごじはん' }])).toBe(true))
})

describe('matchAnswer with leading fillers', () => {
  const a = (raw: string, readingNorm = normalizeAnswer(raw)): AcceptedAnswer => ({ raw, norm: normalizeAnswer(raw), readingNorm })
  const latte = [a('ホットのカフェラテのMで')]
  it('strips one filler', () => expect(matchAnswer('じゃあ、ホットのカフェラテのMで', latte)).toBe(true))
  it('strips several fillers', () => expect(matchAnswer('えっと、あの、カフェラテをください', [a('カフェラテをください')])).toBe(true))
  it('strips すみません', () => expect(matchAnswer('すみません、紅茶のLをください', [a('紅茶のLをください', 'こうちゃのLをください')])).toBe(true))
  it('bare fillers fail', () => {
    expect(matchAnswer('えっと', latte)).toBe(false)
    expect(matchAnswer('あ、えっと', latte)).toBe(false)
  })
  it('does not turn a rejected answer into a match', () => {
    expect(matchAnswer('あ、はい', [a('いいえ')])).toBe(false)
    expect(matchAnswer('あ、はい', [a('はい')])).toBe(true)
  })
  it('a filler word that is itself the answer still matches', () => expect(matchAnswer('すみません', [a('すみません')])).toBe(true))
  it('more than three fillers are not stripped', () => expect(matchAnswer('あ、あ、あ、あ、カフェラテ', [a('カフェラテ')])).toBe(false))
  it('じゃ／では before a negative is not a filler', () => {
    const neg = [a('ないです')]
    expect(matchAnswer('じゃないです', neg)).toBe(false)
    expect(matchAnswer('ではありません', [a('ありません')])).toBe(false)
    expect(matchAnswer('ではない', [a('ない')])).toBe(false)
    expect(matchAnswer('じゃなくて', [a('なくて')])).toBe(false)
    expect(matchAnswer('じゃない', [a('ない')])).toBe(false)
    expect(matchAnswer('じゃなきゃ', [a('なきゃ')])).toBe(false)
    expect(matchAnswer('じゃなかった', [a('なかった')])).toBe(false)
    expect(matchAnswer('じゃあ、ないです', neg)).toBe(true)
    expect(matchAnswer('じゃないです', [a('じゃないです')])).toBe(true)
    expect(matchAnswer('じゃ、お願いします', [a('お願いします')])).toBe(true)
  })
  it('ignores the long-vowel mark', () => {
    expect(matchAnswer('お願いしまーす', [a('お願いします', 'おねがいします')])).toBe(true)
    expect(matchAnswer('えーと、お願いしまーす', [a('お願いします', 'おねがいします')])).toBe(true)
  })
})

describe('matchAnswer long-vowel mark', () => {
  const a = (raw: string): AcceptedAnswer => ({ raw, norm: normalizeAnswer(raw), readingNorm: normalizeAnswer(raw) })
  it('keeps ー in katakana words', () => {
    expect(matchAnswer('ビール', [a('ビル')])).toBe(false)
    expect(matchAnswer('ケーキ', [a('ケキ')])).toBe(false)
  })
  it('うーん is not うん', () => {
    expect(matchAnswer('うーん', [a('うん')])).toBe(false)
    expect(matchAnswer('うーん、ちょっとだるい', [a('うん、ちょっとだるい')])).toBe(false)
  })
  it('still drops ー after hiragana', () => expect(matchAnswer('お願いしまーす', [a('お願いします')])).toBe(true))
})

describe('numberToKana', () => {
  const cases: [number, string][] = [
    [0, 'ぜろ'], [10, 'じゅう'], [430, 'よんひゃくさんじゅう'], [300, 'さんびゃく'], [600, 'ろっぴゃく'], [800, 'はっぴゃく'],
    [1000, 'せん'], [3000, 'さんぜん'], [8000, 'はっせん'], [1500, 'せんごひゃく'], [10000, 'いちまん'], [25000, 'にまんごせん'],
  ]
  for (const [n, k] of cases) it(`${n}`, () => expect(numberToKana(n)).toBe(k))
})

describe('matchAnswer final particles and contractions', () => {
  const a = (raw: string, reading = raw): AcceptedAnswer => ({ raw, norm: normalizeAnswer(raw), readingNorm: normalizeAnswer(reading) })
  it('drops a final ね／よ／よね', () => {
    expect(matchAnswer('確認してくださいね', [a('確認してください')])).toBe(true)
    expect(matchAnswer('よかったよね', [a('よかった')])).toBe(true)
    expect(matchAnswer('行くよ', [a('行く')])).toBe(true)
    expect(matchAnswer('えっと、行きますね。', [a('行きます')])).toBe(true)
  })
  it('an accepted answer that ends in ね still matches exactly', () => {
    expect(matchAnswer('いいですね', [a('いいですね')])).toBe(true)
  })
  it('drops a final だよ／だね／だよね', () => {
    expect(matchAnswer('大丈夫だよ', [a('大丈夫')])).toBe(true)
    expect(matchAnswer('楽しみだね', [a('楽しみ')])).toBe(true)
    expect(matchAnswer('そうだよね', [a('そう')])).toBe(true)
    expect(matchAnswer('雪だよ', [a('雪')])).toBe(true)
    expect(matchAnswer('雪だよ', [a('雪だ')])).toBe(true)
    expect(matchAnswer('雪だよ', [a('雪だよ')])).toBe(true)
    expect(matchAnswer('雪だ', [a('雪')])).toBe(false)
    expect(matchAnswer('雪だよ', [a('雨')])).toBe(false)
    expect(matchAnswer('だよ', [a('')])).toBe(false)
  })
  it('はーい／はあい match はい; bare はい is not a filler', () => {
    expect(matchAnswer('はーい、おやすみ', [a('はい、おやすみ')])).toBe(true)
    expect(matchAnswer('はあい、おやすみ', [a('はい、おやすみ')])).toBe(true)
    expect(matchAnswer('はい、おやすみ', [a('おやすみ')])).toBe(false)
    expect(matchAnswer('はい', [a('おやすみ')])).toBe(false)
  })
  it('bare ね／よ／よね fail', () => {
    for (const s of ['ね', 'よ', 'よね', 'ねね']) expect(matchAnswer(s, [a('行く')])).toBe(false)
  })
  it('食べるな is not 食べる', () => expect(matchAnswer('食べるな', [a('食べる')])).toBe(false))
  it('expands contractions', () => {
    expect(matchAnswer('消されてます', [a('消されています')])).toBe(true)
    expect(matchAnswer('見てる', [a('見ている')])).toBe(true)
    expect(matchAnswer('見てた', [a('見ていた')])).toBe(true)
    expect(matchAnswer('片付けとく', [a('片付けておく')])).toBe(true)
    expect(matchAnswer('忘れちゃった', [a('忘れてしまった')])).toBe(true)
    expect(matchAnswer('読んじゃう', [a('読んでしまう')])).toBe(true)
    expect(matchAnswer('読んでる', [a('読んでいる')])).toBe(true)
    expect(matchAnswer('消されちゃいました', [a('消されてしまいました')])).toBe(true)
    expect(matchAnswer('消えちゃいました', [a('消えてしまいました')])).toBe(true)
    expect(matchAnswer('読んじゃいました', [a('読んでしまいました')])).toBe(true)
    expect(matchAnswer('消えちゃいません', [a('消えてしまいません')])).toBe(true)
  })
  it('expands more contractions anywhere in the sentence', () => {
    expect(matchAnswer('残しといてね', [a('残しておいて')])).toBe(true)
    expect(matchAnswer('待っててよ', [a('待っていて')])).toBe(true)
    expect(matchAnswer('買ってなかった', [a('買っていなかった')])).toBe(true)
    expect(matchAnswer('読んどいた', [a('読んでおいた')])).toBe(true)
    expect(matchAnswer('飲んでなくて困った', [a('飲んでいなくて困った')])).toBe(true)
    expect(matchAnswer('待ってて、すぐ行く', [a('待っていて、すぐ行く')])).toBe(true)
    expect(matchAnswer('知らなかった', [a('知らなかった')])).toBe(true)
    expect(matchAnswer('知らなかった', [a('知っていなかった')])).toBe(false)
  })
  it('expands ときます／どきます family and とこう／どこう', () => {
    expect(matchAnswer('遠慮しときます', [a('遠慮しておきます')])).toBe(true)
    expect(matchAnswer('やめときます', [a('やめておきます')])).toBe(true)
    expect(matchAnswer('やめときました', [a('やめておきました')])).toBe(true)
    expect(matchAnswer('やめときません', [a('やめておきません')])).toBe(true)
    expect(matchAnswer('やめときましょう', [a('やめておきましょう')])).toBe(true)
    expect(matchAnswer('読んどきます', [a('読んでおきます')])).toBe(true)
    expect(matchAnswer('読んどきました', [a('読んでおきました')])).toBe(true)
    expect(matchAnswer('読んどきません', [a('読んでおきません')])).toBe(true)
    expect(matchAnswer('読んどきましょう', [a('読んでおきましょう')])).toBe(true)
    expect(matchAnswer('やめとこう', [a('やめておこう')])).toBe(true)
    expect(matchAnswer('読んどこう', [a('読んでおこう')])).toBe(true)
  })
  it('does not mangle words that merely contain とき', () => {
    expect(matchAnswer('ときどき行きます', [a('ときどき行きます')])).toBe(true)
    expect(matchAnswer('ときどき行きます', [a('ときどき行っておきます')])).toBe(false)
    expect(matchAnswer('その時きます', [a('その時きます')])).toBe(true)
    expect(matchAnswer('その時きます', [a('その時ておきます')])).toBe(false)
  })
  it('expands なきゃ／なくちゃ, also at the end with いけない／ならない unsaid', () => {
    expect(matchAnswer('買わなきゃ', [a('買わなければ')])).toBe(true)
    expect(matchAnswer('買わなくちゃ', [a('買わなくては')])).toBe(true)
    expect(matchAnswer('買わなきゃ', [a('買わなければいけない')])).toBe(true)
    expect(matchAnswer('買わなくちゃね', [a('買わなければならない')])).toBe(true)
    expect(matchAnswer('買わなくちゃ', [a('買わなくてはいけません')])).toBe(true)
    expect(matchAnswer('買わなきゃいけない', [a('買わなければいけない')])).toBe(true)
    expect(matchAnswer('買わなきゃ', [a('買わない')])).toBe(false)
    expect(matchAnswer('じゃあ行く', [a('ではあ行く')])).toBe(false)
  })
  it('expands しとかない／しとかなきゃ (negative とく)', () => {
    expect(matchAnswer('今のうちにしとかない', [a('今のうちにしておかない')])).toBe(true)
    expect(matchAnswer('しとかなきゃ', [a('しておかなければ')])).toBe(true)
    expect(matchAnswer('しとかなきゃ', [a('しておかなければいけない')])).toBe(true)
    expect(matchAnswer('しとかなきゃ', [a('しておかなければならない')])).toBe(true)
    expect(matchAnswer('読んどかなきゃ', [a('読んでおかなければ')])).toBe(true)
    expect(matchAnswer('しとかない', [a('しておく')])).toBe(false)
  })
  it('expands ちゃって／じゃって', () => {
    expect(matchAnswer('消しちゃっても', [a('消してしまっても')])).toBe(true)
    expect(matchAnswer('飲んじゃって', [a('飲んでしまって')])).toBe(true)
    expect(matchAnswer('消しちゃってね', [a('消してしまって')])).toBe(true)
  })
  it('combines endings, contractions and fillers', () => {
    expect(matchAnswer('あ、消されてますね', [a('消されています')])).toBe(true)
    expect(matchAnswer('片付けとくよ', [a('片付けておく')])).toBe(true)
  })
  it('works through the reading form', () => {
    expect(matchAnswer('かたづけとく', [a('片付けておく', 'かたづけておく')])).toBe(true)
  })
  it('wrong expansions still fail', () => {
    expect(matchAnswer('見てる', [a('見ておく')])).toBe(false)
    expect(matchAnswer('見るね', [a('見ない')])).toBe(false)
  })
})

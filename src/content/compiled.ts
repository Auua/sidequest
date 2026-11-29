export type RubySeg = { text: string; rt?: string }

export type Token = {
  surface: string
  /** hiragana */
  reading: string
  base: string
  pos: string
  posDetail: string
  content: boolean
  ruby: RubySeg[]
  dictId?: string
}

export type RichText = { raw: string; tokens: Token[] }

export type KanjiInfo = { literal: string; meanings: string[]; on: string[]; kun: string[]; jlpt?: number }

export type DictEntry = {
  id: string
  kanji: string[]
  kana: string[]
  senses: { pos: string[]; gloss: string[] }[]
  kanjiInfo: KanjiInfo[]
}

export type QuestDict = Record<string, DictEntry>

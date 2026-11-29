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

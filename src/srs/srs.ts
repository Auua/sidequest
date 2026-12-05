import { createEmptyCard, fsrs, State, type Card, type Grade } from 'ts-fsrs'
import type { RichText } from '../content/compiled'

export type SrsItem = {
  id: string
  kind: 'word' | 'grammar'
  label: string
  reading?: string
  meaning: string
  example: { questId: string; text: RichText; en: string }
  card: Card
}

const KNOWN_STABILITY = 21

function reviveCard(c: Card): Card {
  const card = { ...c, due: new Date(c.due) }
  if (c.last_review != null) card.last_review = new Date(c.last_review)
  return card
}

export class Srs {
  private items: Record<string, SrsItem>
  private f = fsrs()

  constructor(items: Record<string, SrsItem> = {}, private now: () => Date = () => new Date()) {
    this.items = items
  }

  add(item: Omit<SrsItem, 'card'>): boolean {
    if (this.items[item.id]) return false
    this.items[item.id] = { ...item, card: createEmptyCard(this.now()) }
    return true
  }

  remove(id: string): boolean {
    if (!(id in this.items)) return false
    delete this.items[id]
    return true
  }

  has(id: string): boolean {
    return id in this.items
  }

  due(now: Date = this.now()): SrsItem[] {
    return Object.values(this.items)
      .filter((i) => i.card.due.getTime() <= now.getTime())
      .sort((a, b) => a.card.due.getTime() - b.card.due.getTime())
  }

  grade(id: string, rating: Grade): void {
    const it = this.items[id]
    if (!it) return
    it.card = this.f.next(it.card, this.now(), rating).card
  }

  isKnown(id: string): boolean {
    const c = this.items[id]?.card
    return !!c && c.state === State.Review && c.stability >= KNOWN_STABILITY
  }

  toJSON(): Record<string, SrsItem> {
    return this.items
  }

  static fromJSON(raw: unknown, now?: () => Date): Srs {
    const out: Record<string, SrsItem> = {}
    for (const [k, v] of Object.entries((raw ?? {}) as Record<string, SrsItem>)) {
      out[k] = { ...v, card: reviveCard(v.card) }
    }
    return new Srs(out, now)
  }
}

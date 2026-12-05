// Writes a ContentBuild to disk as the JSON files the browser loads (public/content/).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { ContentBuild } from './pipeline'

function write(path: string, data: unknown): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(data))
}

export function writeContent(build: ContentBuild, out: string): void {
  rmSync(out, { recursive: true, force: true })
  for (const q of build.quests) {
    for (const [profile, { quest, dict }] of q.byProfile) write(join(out, 'quests', q.src.id, `${profile}.json`), { quest, dict })
  }
  for (const n of build.news) write(join(out, 'news', `day${n.src.day}.json`), n.result)
  for (const day of build.days) write(join(out, 'days', `day${day.day}.json`), day)
  write(join(out, 'grammar.json'), build.grammar)
  write(join(out, 'grammar-dict.json'), build.grammarDict)
  write(join(out, 'characters.json'), build.characters)
  write(join(out, 'places.json'), build.places)
  write(join(out, 'vault-links.json'), build.vaultLinks)
}

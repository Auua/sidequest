// Vocabulary reports over a content build: how much of each day's teaching was already met, and vault coverage.
import { allTexts } from '../../src/content/issues'
import type { CompiledQuest } from '../../src/content/compiled'
import type { ContentBuild } from './pipeline'
import { vaultGrammarUsage } from './suggest'
import type { VaultIndex, VaultStatus } from './vault'

export type DayCarry = { day: number; teach: string[]; carried: string[]; ratio: number }
export type VaultCoverage = { linked: { vaultId: string; ja: string; quests: string[] }[]; uncoveredWeak: { ja: string; status: VaultStatus }[] }

type Build = Pick<ContentBuild, 'quests' | 'days'>

function questOf(build: Build, id: string): CompiledQuest | undefined {
  const set = build.quests.find((q) => q.src.id === id)
  return (set?.byProfile.get('f-m') ?? set?.byProfile.values().next().value)?.quest
}

function teachAndSeen(quest: CompiledQuest): { teach: Set<string>; seen: Set<string> } {
  const teach = new Set<string>()
  const seen = new Set<string>()
  for (const n of Object.values(quest.nodes)) {
    if ('teachIds' in n) for (const id of n.teachIds) teach.add(id)
    for (const t of allTexts(n)) for (const tok of t.tokens) if (tok.content) seen.add(`word:${tok.base}`)
  }
  return { teach, seen }
}

/** A day's teach id is carried when an earlier day taught it or showed the word in a node text. */
export function carryOver(build: Build): DayCarry[] {
  const known = new Set<string>()
  let first = true
  return [...build.days]
    .sort((a, b) => a.day - b.day)
    .map((d) => {
      const teach = new Set<string>()
      const seen = new Set<string>()
      for (const slot of d.slots) {
        if (!('quest' in slot)) continue
        const quest = questOf(build, slot.quest)
        if (!quest) continue
        const r = teachAndSeen(quest)
        r.teach.forEach((x) => teach.add(x))
        r.seen.forEach((x) => seen.add(x))
      }
      const teachList = [...teach]
      const carried = teachList.filter((id) => known.has(id))
      teach.forEach((x) => known.add(x))
      seen.forEach((x) => known.add(x))
      const noEarlier = first
      first = false
      // The first day has nothing to carry from, so its ratio is 1 by definition.
      return { day: d.day, teach: teachList, carried, ratio: noEarlier || !teachList.length ? 1 : carried.length / teachList.length }
    })
}

export function vaultCoverage(build: Pick<ContentBuild, 'quests' | 'vaultLinks'>, vault: VaultIndex): VaultCoverage {
  const use = vaultGrammarUsage(build)
  const linked = [...use].map(([vaultId, quests]) => ({ vaultId, ja: vault.grammar.get(vaultId)?.ja ?? '(unknown note)', quests: [...quests].sort() }))
  const uncoveredWeak = [...vault.grammar.values()]
    .filter((g) => (g.status === 'shaky' || g.status === 'learning') && !use.has(g.id))
    .map((g) => ({ ja: g.ja, status: g.status }))
    .sort((a, b) => (a.status === b.status ? 0 : a.status === 'shaky' ? -1 : 1) || a.ja.localeCompare(b.ja))
  return { linked, uncoveredWeak }
}

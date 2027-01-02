// `npm run ai-usage`: prints a summary of the spending ledger (shared by all git worktrees). With --drop-unreported, first drops
// entries that were never settled (neither reported nor rejected) and are older than 10 minutes and dated before 2026-12-01 (newer ones may have been billed). No network, no keys.
import { dropUnreported, ledgerPath as sharedLedgerPath, ledgerSummary, type LedgerGroup } from './lib/ai-budget'

let ledgerPath: string
try {
  ledgerPath = sharedLedgerPath()
} catch (e) {
  console.error(`ai-usage: ${(e as Error).message}`)
  process.exit(1)
}
const line = (name: string, g: LedgerGroup): string => `  ${name.padEnd(10)} ${String(g.count).padStart(4)} entries  $${g.usd.toFixed(4)}`
const print = (title: string): void => {
  const s = ledgerSummary(ledgerPath)
  console.log(`${title}\n${line('reported', s.reported)}\n${line('rejected', s.rejected)}\n${line('unreported', s.unreported)}`)
}

print('ledger')
if (process.argv.includes('--drop-unreported')) {
  const d = dropUnreported(ledgerPath)
  console.log(`dropped ${d.count} unreported entries from before 2026-12-01 (older than 10 minutes), $${d.usd.toFixed(4)} in total`)
  print('ledger after')
}

// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { dayLabel, Hud, type HudDeps } from '../../src/ui/hud'

const settings = { furigana: 'auto', tts: false, profile: null, playerName: 'Anna' } as const

function setup(onExport: HudDeps['onExport']) {
  const root = document.createElement('div')
  document.body.append(root)
  const deps: HudDeps = {
    settings: () => settings,
    dayLog: () => [],
    questLog: async () => [],
    canOpen: () => true,
    onOpen: () => {},
    onClose: () => {},
    onSettings: () => {},
    onProfile: () => {},
    onReplay: () => {},
    onNews: () => {},
    onContinue: () => {},
    onExport,
  }
  return { root, hud: new Hud(root, deps) }
}
const exportButton = (root: HTMLElement) => [...root.querySelectorAll('button')].find((b) => b.textContent === '学習ノートに書き出す')

describe('Hud export', () => {
  it('shows the export item and calls onExport on click', async () => {
    const onExport = vi.fn(async () => 'done' as const)
    const { root, hud } = setup(onExport)
    await hud.open()
    exportButton(root)!.click()
    await vi.waitFor(() => expect(onExport).toHaveBeenCalledOnce())
    expect(root.textContent).not.toContain('書き出す新しい記録はありません')
  })

  it('drops an export result that arrives after the panel was closed', async () => {
    let finish!: (r: 'done') => void
    const { root, hud } = setup(() => new Promise((res) => { finish = res }))
    await hud.open()
    exportButton(root)!.click()
    hud.close()
    finish('done')
    await Promise.resolve()
    await hud.open()
    expect(root.textContent).not.toContain('書き出しました')
  })

  it('says so in the panel when there is nothing new', async () => {
    const { root, hud } = setup(async () => 'empty')
    await hud.open()
    exportButton(root)!.click()
    await vi.waitFor(() => expect(root.textContent).toContain('書き出す新しい記録はありません'))
  })
})

describe('dayLabel', () => {
  it('adds the weekday before the time of day', () => {
    expect(dayLabel(2, '朝', '火曜日')).toBe('二日目（火曜日）・朝')
    expect(dayLabel(2, undefined, '火曜日')).toBe('二日目（火曜日）')
  })
  it('is unchanged without a weekday', () => {
    expect(dayLabel(2, '朝')).toBe('二日目・朝')
    expect(dayLabel(1)).toBe('一日目')
  })
})

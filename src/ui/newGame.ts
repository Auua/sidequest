import { profileParts, type Gender, type Profile } from '../content/schema'
import { NAME_RE } from '../save/playerName'
import { button, el } from './dialogueParts'

export { NAME_RE }

export type ProfileChoice = { playerName: string; profile: Profile }

const LETTER: Record<Gender, 'f' | 'm'> = { female: 'f', male: 'm' }

/** Two-button gender picker (aria-pressed marks the choice). */
function picker(cls: string, label: string, order: Gender[], initial: Gender | null): { el: HTMLElement; value: () => Gender | null } {
  let value = initial
  const row = el('div', `ng-row ${cls}`)
  row.append(el('div', 'ng-label', label))
  const buttons = order.map((g) => {
    const b = button('ng-choice', g === 'female' ? '女性' : '男性', () => {
      value = g
      for (const x of buttons) x.setAttribute('aria-pressed', String(x === b))
    })
    b.setAttribute('aria-pressed', String(g === initial))
    return b
  })
  row.append(...buttons)
  return { el: row, value: () => value }
}

/** Name + player gender + partner gender; used by the new-game screen and the settings panel. */
export function profileForm(initial: { playerName: string; profile: Profile | null }, submitLabel: string, onSubmit: (c: ProfileChoice) => void): HTMLElement {
  const parts = initial.profile ? profileParts(initial.profile) : null
  const form = el('div', 'profile-form')
  const nameRow = el('label', 'ng-row')
  nameRow.append(el('span', 'ng-label', 'なまえ'))
  const name = el('input', 'ng-name')
  name.type = 'text'
  name.lang = 'ja'
  name.autocomplete = 'off'
  name.maxLength = 8
  name.placeholder = 'ひらがな・カタカナ'
  name.value = initial.playerName
  nameRow.append(name)
  const player = picker('ng-player', 'あなたは？', ['female', 'male'], parts?.player ?? null)
  const partner = picker('ng-partner', '恋人は？', ['male', 'female'], parts?.partner ?? null)
  const error = el('div', 'ng-error')
  error.setAttribute('role', 'alert')
  const submit = button('next', submitLabel, () => {
    const n = name.value.trim()
    const p = player.value()
    const q = partner.value()
    if (!NAME_RE.test(n)) return void (error.textContent = 'なまえは ひらがな か カタカナ で、８文字までです。')
    if (!p || !q) return void (error.textContent = 'あなたと恋人を えらんでください。')
    error.textContent = ''
    onSubmit({ playerName: n, profile: `${LETTER[p]}-${LETTER[q]}` as Profile })
  })
  form.append(nameRow, player.el, partner.el, error, submit)
  return form
}

/** The 「はじめまして」 screen; resolves once a valid name and profile are chosen. */
export function showNewGame(root: HTMLElement): Promise<ProfileChoice> {
  return new Promise((resolve) => {
    const box = el('div', 'new-game')
    box.append(
      el('h1', 'ng-title', 'はじめまして'),
      profileForm({ playerName: '', profile: null }, 'はじめる', (c) => {
        box.remove()
        resolve(c)
      }),
    )
    root.append(box)
    box.querySelector('input')?.focus()
  })
}

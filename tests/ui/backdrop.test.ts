// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { showBackdrop } from '../../src/ui/backdrop'

describe('showBackdrop', () => {
  it('adds one backdrop with the place image', () => {
    const root = document.createElement('div')
    showBackdrop(root, 'aquarium')
    const els = root.querySelectorAll<HTMLElement>('.backdrop')
    expect(els).toHaveLength(1)
    expect(els[0]!.style.backgroundImage).toContain('backdrops/aquarium.svg')
  })

  it('keeps one element when called twice, showing the latest place', () => {
    const root = document.createElement('div')
    showBackdrop(root, 'aquarium')
    showBackdrop(root, 'zoo')
    expect(root.querySelectorAll('.backdrop')).toHaveLength(1)
    expect(root.querySelector<HTMLElement>('.backdrop')!.style.backgroundImage).toContain('zoo.svg')
  })

  it('keeps the same element when the place is unchanged', () => {
    const root = document.createElement('div')
    showBackdrop(root, 'zoo')
    const el = root.querySelector('.backdrop')
    showBackdrop(root, 'zoo')
    expect(root.querySelector('.backdrop')).toBe(el)
  })

  it('null removes it', () => {
    const root = document.createElement('div')
    showBackdrop(root, 'zoo')
    showBackdrop(root, null)
    expect(root.querySelector('.backdrop')).toBeNull()
  })
})

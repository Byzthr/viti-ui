import { describe, expect, it } from 'vitest'
import { LOOKS, resolveLook } from './vUseLook'

describe('resolveLook', () => {
  it('keeps the saved look', () => {
    expect(resolveLook('minimal')).toBe('minimal')
    expect(resolveLook('hand-drawn')).toBe('hand-drawn')
  })

  it('falls back to the default look when none was chosen', () => {
    expect(resolveLook(null)).toBe('twilight')
  })

  it('ignores a saved look the app no longer has', () => {
    expect(resolveLook('vaporwave')).toBe('twilight')
  })
})

// Only the paths: Vitest does not load the contents of CSS files.
const stylesheets = Object.keys(import.meta.glob('../styles/*.css'))

describe('LOOKS', () => {
  // The picker offers every look in the list, so each one but the default (style.css) needs its
  // own stylesheet in styles/, named after its id.
  it.each(LOOKS.filter((look) => look.id !== 'twilight'))('has a stylesheet for $id', ({ id }) => {
    expect(stylesheets).toContain(`../styles/${id}.css`)
  })

  it('has no two looks with the same id', () => {
    expect(new Set(LOOKS.map((look) => look.id)).size).toBe(LOOKS.length)
  })
})

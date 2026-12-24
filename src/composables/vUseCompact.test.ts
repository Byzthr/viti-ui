import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The media query is shared by the whole module, so every test loads it afresh.
async function load() {
  return (await import('./vUseCompact')).vUseCompact
}

beforeEach(() => vi.resetModules())
afterEach(() => vi.unstubAllGlobals())

describe('vUseCompact', () => {
  it('is false without a window', async () => {
    const vUseCompact = await load()
    expect(vUseCompact().value).toBe(false)
  })

  it('follows a single shared media query', async () => {
    let onChange: (event: { matches: boolean }) => void = () => {}
    const matchMedia = vi.fn((_query: string) => ({
      matches: true,
      addEventListener: (_type: string, listener: typeof onChange) => {
        onChange = listener
      },
    }))
    vi.stubGlobal('window', { matchMedia })
    const vUseCompact = await load()
    const first = vUseCompact()
    const second = vUseCompact()

    expect(first.value).toBe(true)
    onChange({ matches: false })
    expect(second.value).toBe(false)
    expect(matchMedia).toHaveBeenCalledExactlyOnceWith('(max-width: 900px)')
  })
})

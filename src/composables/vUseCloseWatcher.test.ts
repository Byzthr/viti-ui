import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { vUseCloseWatcher } from './vUseCloseWatcher'

class FakeCloseWatcher {
  static instances: FakeCloseWatcher[] = []
  onclose: (() => void) | null = null
  destroy = vi.fn()

  constructor() {
    FakeCloseWatcher.instances.push(this)
  }
}

const { instances } = FakeCloseWatcher

beforeEach(() => {
  instances.length = 0
  vi.stubGlobal('CloseWatcher', FakeCloseWatcher)
})
afterEach(() => vi.unstubAllGlobals())

function setup(initial: boolean) {
  const open = ref(initial)
  const close = vi.fn(() => {
    open.value = false
  })
  const scope = effectScope()
  scope.run(() => vUseCloseWatcher(() => open.value, close))
  return { open, close, scope }
}

describe('vUseCloseWatcher', () => {
  it('watches only while open', async () => {
    const { open } = setup(false)
    expect(instances).toHaveLength(0)

    open.value = true
    await nextTick()
    expect(instances).toHaveLength(1)
    expect(instances[0].destroy).not.toHaveBeenCalled()

    open.value = false
    await nextTick()
    expect(instances[0].destroy).toHaveBeenCalledOnce()
  })

  it('closes when the watcher fires', async () => {
    const { close } = setup(true)
    instances[0].onclose?.()
    await nextTick()
    expect(close).toHaveBeenCalledOnce()
  })

  it('stops watching when its owner goes away', () => {
    const { scope } = setup(true)
    scope.stop()
    expect(instances[0].destroy).toHaveBeenCalledOnce()
  })

  it('does nothing without CloseWatcher', () => {
    vi.unstubAllGlobals()
    expect(() => setup(true)).not.toThrow()
  })
})

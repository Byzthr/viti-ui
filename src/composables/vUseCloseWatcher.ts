import { onScopeDispose, watch } from 'vue'

// Not in TypeScript's DOM library yet.
interface CloseWatcher {
  onclose: (() => void) | null
  destroy: () => void
}

/**
 * Calls `close` on Android's back gesture while `open` is true, instead of leaving the page. The
 * browser also fires it on Esc unless the key's event is prevented. Without `CloseWatcher` in the
 * browser it does nothing, so there must be another way to close.
 */
export function vUseCloseWatcher(open: () => boolean, close: () => void): void {
  let watcher: CloseWatcher | null = null

  function stop() {
    watcher?.destroy()
    watcher = null
  }

  watch(
    open,
    (isOpen) => {
      stop()
      const { CloseWatcher } = globalThis as { CloseWatcher?: new () => CloseWatcher }
      if (!isOpen || !CloseWatcher) return
      watcher = new CloseWatcher()
      watcher.onclose = close
    },
    { immediate: true },
  )
  onScopeDispose(stop)
}

import { readonly, ref } from 'vue'
import type { Ref } from 'vue'

// The same width is written by hand in every `@media`: CSS takes no variables there.
const COMPACT = '(max-width: 900px)'

const compact = ref(false)
let started = false

/** Whether the screen is too narrow for the desktop layout. It says nothing about touch. */
export function vUseCompact(): Readonly<Ref<boolean>> {
  if (!started && typeof window !== 'undefined') {
    started = true
    const query = window.matchMedia(COMPACT)
    compact.value = query.matches
    query.addEventListener('change', (event) => {
      compact.value = event.matches
    })
  }
  return readonly(compact)
}

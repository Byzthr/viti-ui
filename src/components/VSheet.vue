<script setup lang="ts">
import { onMounted, ref, useId, watch } from 'vue'
import { vUseCloseWatcher } from '../composables/vUseCloseWatcher'

// The panel that slides up from the bottom of a compact screen, for menus and lists of options;
// forms go in ModalDialog. Closes on Esc, on a tap outside or on Android's back gesture.
const props = defineProps<{
  open: boolean
  title?: string
  /** Its accessible name when it shows no title. */
  label?: string
}>()

const emit = defineEmits<{ close: [] }>()

const titleId = useId()
const panel = ref<HTMLElement | null>(null)
let returnFocus: HTMLElement | null = null

vUseCloseWatcher(
  () => props.open,
  () => emit('close'),
)

function moveFocus(open: boolean) {
  const focused = document.activeElement as HTMLElement | null
  if (open) {
    if (panel.value?.contains(focused)) return
    returnFocus = focused
    panel.value?.focus({ preventScroll: true })
    return
  }
  // Whatever the chosen option opened may have taken the focus already: leave it there.
  if (focused === document.body || panel.value?.contains(focused)) {
    returnFocus?.focus({ preventScroll: true })
  }
  returnFocus = null
}

watch(() => props.open, moveFocus, { flush: 'post' })
onMounted(() => {
  if (props.open) moveFocus(true)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="sheet">
      <!-- Esc is prevented so the browser does not also close what is open underneath. -->
      <div
        v-if="open"
        class="overlay"
        @click.self="emit('close')"
        @keydown.esc.prevent.stop="emit('close')"
      >
        <div
          ref="panel"
          class="sheet"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          :aria-labelledby="title ? titleId : undefined"
          :aria-label="title ? undefined : label"
        >
          <h3 v-if="title" :id="titleId">{{ title }}</h3>
          <div class="content">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* Above ModalDialog, whose fields can open a menu. */
.overlay {
  position: fixed;
  inset: 0;
  z-index: 110;
  display: flex;
  align-items: flex-end;
  background: var(--color-backdrop);
  touch-action: none;
}

/* No transform nor filter at rest: they would misplace the fixed ghost of a drag inside. */
.sheet {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 90dvh;
  padding: 1rem 1rem calc(1rem + env(safe-area-inset-bottom));
  border: 1px solid var(--color-border-soft);
  border-bottom: 0;
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  background: var(--color-surface);
  box-shadow: var(--shadow-float);
  outline: none;
}

h3 {
  flex-shrink: 0;
  margin: 0 0 0.75rem;
  font-family: var(--font-display);
  font-size: 1.3rem;
  font-weight: 650;
  letter-spacing: -0.01em;
  color: var(--color-text);
}

/* Reaches the sheet's edges, so it does not clip the outline or shadow of what it holds. */
.content {
  min-height: 0;
  margin: 0 -1rem;
  padding: 0 1rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
}

/* A menu inside is not a floating box any more: the sheet is its box. */
.content :slotted(.menu-list) {
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
  animation: none;
}

.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 0.25s ease;
}

.sheet-enter-active .sheet,
.sheet-leave-active .sheet {
  transition: transform 0.25s ease;
}

.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}

.sheet-enter-from .sheet,
.sheet-leave-to .sheet {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .sheet-enter-active,
  .sheet-leave-active,
  .sheet-enter-active .sheet,
  .sheet-leave-active .sheet {
    transition: none;
  }
}
</style>

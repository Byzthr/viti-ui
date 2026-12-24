<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { vUseCompact } from '../composables/vUseCompact'
import {
  commitContextMenu,
  dropContextMenu,
  fitInViewport,
  liftContextMenu,
  vUseContextMenu,
} from '../composables/vUseContextMenu'
import { vUseLongPress } from '../composables/vUseLongPress'
import MenuList from './MenuList.vue'
import VSheet from './VSheet.vue'

// The app's right-click menu, mounted once in `App.vue`; features open it with `openContextMenu`.
// It opens at the pointer, kept inside the window, and closes with Esc, a click elsewhere, a
// scroll or when the window changes size. On a compact screen it is a bottom sheet instead. A long
// press with a finger opens it too, on release.
const { current, close } = vUseContextMenu()
const compact = vUseCompact()

const longPress = vUseLongPress({
  lift: (target, x, y) =>
    // Holding an option of a menu for long still chooses it.
    !isDragging() && !target.closest('[role="menu"]') && liftContextMenu(target, x, y),
  // A drag starts with less movement than the one that drops the press.
  commit: () => (isDragging() ? dropContextMenu() : commitContextMenu()),
  drop: dropContextMenu,
})

function isDragging() {
  return document.body.classList.contains('is-dragging')
}

// MenuList is generic, so `InstanceType` cannot describe it: this is what it exposes.
const menu = ref<{ focusFirst: () => void; el: HTMLElement | null } | null>(null)
const position = ref({ left: 0, top: 0 })

// It is first drawn at the pointer, hidden, to measure it, and then moved to where it fits.
const measured = ref(false)

watch(current, async (open) => {
  measured.value = false
  if (!open) return
  position.value = { left: open.x, top: open.y }
  await nextTick()
  const el = menu.value?.el
  if (!el) return
  if (compact.value) {
    menu.value?.focusFirst()
    return
  }
  position.value = fitInViewport(
    open.x,
    open.y,
    el.offsetWidth,
    el.offsetHeight,
    window.innerWidth,
    window.innerHeight,
  )
  measured.value = true
  menu.value?.focusFirst()
})

watch(compact, close)

function dismiss() {
  const returnFocus = current.value?.returnFocus
  close()
  returnFocus?.focus()
}

function choose(id: string) {
  const open = current.value
  dismiss()
  open?.select(id)
}

// The sheet closes itself with a tap outside, and nothing can move under it.
function closeUnlessSheet() {
  if (!compact.value) close()
}

function onPointerDown(event: PointerEvent) {
  if (!compact.value && current.value && !menu.value?.el?.contains(event.target as Node)) close()
}

function onKeyDown(event: KeyboardEvent) {
  if (current.value && event.key === 'Escape') dismiss()
}

const pressHandlers = Object.entries(longPress) as [string, EventListener][]

// Capture, so a scroll inside any panel (not only the page's) closes it too.
onMounted(() => {
  for (const [type, handler] of pressHandlers) document.addEventListener(type, handler, true)
  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('keydown', onKeyDown)
  window.addEventListener('scroll', closeUnlessSheet, true)
  window.addEventListener('resize', closeUnlessSheet)
  window.addEventListener('blur', closeUnlessSheet)
})

onBeforeUnmount(() => {
  for (const [type, handler] of pressHandlers) document.removeEventListener(type, handler, true)
  document.removeEventListener('pointerdown', onPointerDown, true)
  document.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('scroll', closeUnlessSheet, true)
  window.removeEventListener('resize', closeUnlessSheet)
  window.removeEventListener('blur', closeUnlessSheet)
})
</script>

<template>
  <VSheet v-if="compact" :open="current !== null" label="Opciones" @close="dismiss">
    <MenuList v-if="current" ref="menu" :items="current.items" @select="choose" />
  </VSheet>
  <MenuList
    v-else-if="current"
    ref="menu"
    class="context-menu"
    :class="{ measured }"
    :items="current.items"
    :style="{ left: `${position.left}px`, top: `${position.top}px` }"
    @select="choose"
    @contextmenu.prevent
  />
</template>

<style scoped>
.context-menu {
  position: fixed;
  z-index: 60;
  transform-origin: top left;
  visibility: hidden;
}

.context-menu.measured {
  visibility: visible;
}
</style>

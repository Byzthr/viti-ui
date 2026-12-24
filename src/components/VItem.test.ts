import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import VItem from './VItem.vue'

const MORE = 'aria-label="Opciones de tarea: Comprar pilas"'

function render(props: Record<string, unknown> = {}): Promise<string> {
  return renderToString(
    createSSRApp({ render: () => h(VItem, { text: 'Comprar pilas', noun: 'tarea', ...props }) }),
  )
}

describe('VItem', () => {
  it('offers its menu in a button', async () => {
    expect(await render()).toContain(MORE)
  })

  it('has no menu button once deleted', async () => {
    expect(await render({ deleted: true })).not.toContain(MORE)
  })

  it('has no menu button with no options to show', async () => {
    const none = { checkable: false, editable: false, reorderable: false, removable: false }
    expect(await render(none)).not.toContain(MORE)
    expect(await render({ ...none, openable: true })).toContain(MORE)
  })
})

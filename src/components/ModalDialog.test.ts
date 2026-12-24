import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import ModalDialog from './ModalDialog.vue'

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({ render: () => h(ModalDialog, { open: true, title: 'Title', ...props }) })
  const ctx: { teleports?: Record<string, string> } = {}
  await renderToString(app, ctx)
  return ctx.teleports?.body ?? ''
}

// Scoped style ids and the random title id say nothing about the markup.
function plain(html: string): string {
  return html
    .replace(/ data-v-[\w-]+/g, '')
    .replace(/modal-title-\w+/g, 'TITLE')
    .replace(/<!--.*?-->/g, '')
    .trim()
}

describe('ModalDialog', () => {
  it('keeps its markup', async () => {
    expect(plain(await render({ error: 'Error', deletable: true }))).toMatchInlineSnapshot(`"<div class="overlay"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="TITLE"><h3 id="TITLE">Title</h3><p class="error" role="alert">Error</p><form><div class="actions"><button type="button" class="delete"> Eliminar </button><button type="button" class="cancel">Cancelar</button><button type="submit" class="save">Guardar</button></div></form></div></div>"`)
  })

  it('renders "Guardar" by default', async () => {
    const html = await render()
    expect(html).toContain('Guardar</button>')
  })

  it('renders the given submitLabel', async () => {
    const html = await render({ submitLabel: 'Reiniciar' })
    expect(html).toContain('Reiniciar</button>')
    expect(html).not.toContain('Guardar')
  })

  it('marks the submit button as danger', async () => {
    const html = await render({ danger: true })
    expect(html).toMatch(/class="[^"]*\bdanger\b[^"]*"/)
    expect(await render()).not.toMatch(/class="[^"]*\bdanger\b/)
  })
})

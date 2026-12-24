import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import VSheet from './VSheet.vue'

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({ render: () => h(VSheet, { open: true, ...props }, () => 'Content') })
  const ctx: { teleports?: Record<string, string> } = {}
  await renderToString(app, ctx)
  return ctx.teleports?.body ?? ''
}

describe('VSheet', () => {
  it('is a labelled modal dialog', async () => {
    const html = await render({ title: 'Más' })
    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-modal="true"')
    const titleId = html.match(/aria-labelledby="([^"]+)"/)?.[1]
    expect(titleId).toBeTruthy()
    expect(html).toMatch(new RegExp(`<h3[^>]* id="${titleId}"[^>]*>Más</h3>`))
    expect(html).toContain('Content')
  })

  it('uses the label without a title', async () => {
    const html = await render({ label: 'Opciones' })
    expect(html).toContain('aria-label="Opciones"')
    expect(html).not.toContain('aria-labelledby')
    expect(html).not.toContain('<h3')
  })

  it('draws nothing while closed', async () => {
    const html = await render({ open: false, title: 'Más' })
    expect(html).not.toContain('dialog')
    expect(html).not.toContain('Content')
  })
})

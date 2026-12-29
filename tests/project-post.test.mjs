import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('routes the gpuindex write-up under Side Work', async () => {
  const routes = await import('../src/routes.ts')
  assert.equal(routes.viewFromHash('#/projects/gpuindex'), 'gpuindex')
  assert.equal(routes.viewFromHash('#/projects'), 'projects')
})

test('lists the write-up in Side Work as a page on this site', async () => {
  const { sideWork } = await import('../src/data.ts')
  const entry = sideWork.find((item) => item.href === '/#/projects/gpuindex')
  assert.ok(entry, 'gpuindex entry is missing from Side Work')
})

test('renders the post with its title, code and a way back', async () => {
  const { default: ProjectPost } = await import('../src/ProjectPost.ts')
  const source = await readFile(new URL('../src/posts/gpuindex.md', import.meta.url), 'utf8')
  const html = renderToStaticMarkup(createElement(ProjectPost, { source, label: 'gpuindex' }))

  assert.match(html, /<h1>Valuing GPU Collateral from Open Rental Data<\/h1>/)
  assert.match(html, /<pre><code/)
  assert.match(html, /href="\/#\/projects"/)
  assert.doesNotMatch(html, /DRAFT|\[link\]/)
})

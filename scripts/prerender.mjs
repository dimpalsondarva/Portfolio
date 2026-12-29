import { readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

const root = process.cwd()
const ssrOutDir = path.join(root, 'dist-ssr')

// Build a server bundle of the app so pages can be rendered to HTML at build time.
await build({
  root,
  build: {
    ssr: 'src/entry-server.tsx',
    outDir: ssrOutDir,
    emptyOutDir: true,
  },
})

const { render } = await import(pathToFileURL(path.join(ssrOutDir, 'entry-server.js')).href)

const pages = [
  { file: 'index.html', page: 'home' },
  { file: 'about/index.html', page: 'about' },
  { file: 'contact/index.html', page: 'contact' },
]

for (const { file, page } of pages) {
  const filePath = path.join(root, 'dist', file)
  const template = await readFile(filePath, 'utf8')
  const marker = `<div id="root" data-page="${page}"></div>`
  if (!template.includes(marker)) {
    throw new Error(`Prerender marker not found in dist/${file}`)
  }
  const html = render(page)
  await writeFile(filePath, template.replace(marker, `<div id="root" data-page="${page}">${html}</div>`))
  console.log(`prerendered ${file} (${html.length} chars)`)
}

await rm(ssrOutDir, { recursive: true, force: true })

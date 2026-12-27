// Folds the preview build into one HTML file.
import { readFileSync, writeFileSync } from 'node:fs'
const dir = 'dist-preview'
let html = readFileSync(`${dir}/index.html`, 'utf8')
const file = (p) => readFileSync(`${dir}${p}`, 'utf8')
let script = ''
html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/, (_, p) => {
  script = file(p).replaceAll('</script', '<\\/script')
  return ''
})
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/, (_, p) => `<style>${file(p)}</style>`)
html = html.replace('</body>', () => `<script type="module">${script}</script></body>`)
writeFileSync(`${dir}/index.html`, html)

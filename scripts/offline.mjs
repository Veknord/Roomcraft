// Bundle assets in the same document, including the local font and notices.
// A classic script works directly on file://, including in browsers that
// disallow module imports between files on disk.
import { readFileSync, writeFileSync } from 'node:fs'

const read = path => readFileSync(path, 'utf8')
const extract = path => read('dist/' + path)
let html = read('dist/index.html')
const script = html.match(/<script [^>]+src="([^"]+)"[^>]*><\/script>/)
const css = html.match(/<link [^>]+href="([^"]+\.css)"[^>]*>/)
if (!script || !css) throw Error('Expected one script and stylesheet from Vite')
const js = extract(script[1]).replace(/<\/script/gi, '<\\/script')
const notices = ['phaser/LICENSE.md', 'eventemitter3/LICENSE', '@fontsource/jersey-10/LICENSE']
  .map(path => read('node_modules/'+path)).join('\n\n')
html = html.replace(script[0], '')
  .replace(css[0], () => '<style>' + extract(css[1]) + '</style>')
  .replace('</body>', () => '<script>' + js + '</script>\n' +
    '<template id="third-party-licenses">' + notices + '</template>\n</body>')
if (/<(?:link|script|img) [^>]*(?:src|href)="(?!data:)/i.test(html)) throw Error('External asset in build')
writeFileSync('dist/Roomcraft.html', html)
console.log('Offline game ready in dist/Roomcraft.html')

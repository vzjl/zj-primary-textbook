import fs from 'node:fs'
fs.cpSync('node_modules/mathlive/fonts', 'public/fonts', { recursive: true })
let text = ''
for (const name of [
  'react',
  'react-dom',
  'scheduler',
  'jsxgraph',
  'katex',
  'mathlive',
  '@cortex-js/compute-engine',
  'idb',
  'lucide-react',
  'qrcode',
  'workbox-core',
  'workbox-precaching',
  'workbox-routing',
]) {
  const dir = 'node_modules/' + name + '/'
  const file =
    name === 'jsxgraph'
      ? 'LICENSE.MIT'
      : fs.readdirSync(dir).find((x) => /^LICENSE(\.(txt|md))?$/i.test(x))
  if (file) text += name + '\n' + fs.readFileSync(dir + file, 'utf8') + '\n\n'
  else console.warn('License?', name)
}
fs.writeFileSync('public/THIRD_PARTY.txt', text)

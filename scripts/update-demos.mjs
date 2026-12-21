import { readFileSync, writeFileSync } from 'node:fs'
import { createNewtonLab } from '../skills/shijie-content-studio/examples/physics-newton2/newton-lab.mjs'
import { demos } from './prepare-pages.mjs'

const formatting = /\p{Cf}/gu
const inlineScript = /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi
const version = JSON.parse(readFileSync('package.json','utf8')).version
for (const name of demos) {
  const path = `skills/shijie-content-studio/examples/${name}/demo-${name}.html`
  const original = readFileSync(path,'utf8').replaceAll('\r\n','\n')
  let html = original
  if (name === 'physics-newton2') {
    const oldLab = /(?:function As\(\{id:e\}\)\{[\s\S]*?\}|\/\* shijie-newton-lab:start \*\/[\s\S]*?\/\* shijie-newton-lab:end \*\/)\s*(?=var js=)/
    if (!oldLab.test(html)) throw Error('牛顿实验入口与原生成文件不匹配')
    html = html.replace(oldLab, () => `/* shijie-newton-lab:start */\nconst As=(${createNewtonLab.toString().replaceAll('\r\n','\n')})(l);\n/* shijie-newton-lab:end */\n`)
  } else {
    // 长史料和图表在窄屏上需要连续阅读，翻页键随文章排版，避免挡住图框。
    const style = '<style id="shijie-history-reading">.trial .focus .turns{position:static}</style>'
    html = html.replace(/<style id="shijie-history-reading">[^<]*<\/style>|(?=<\/head>)/i,style)
  }
  // KaTeX 的 MathML 与词法字符需要保留。转换脚本中的字面量写法，保持运行时字符不变。
  const before = [...original.matchAll(formatting)]
  html = html.replaceAll(inlineScript, (_, open, script, close) => open +
    script.replaceAll(formatting, char => {
      const cp = char.codePointAt(0).toString(16)
      return cp.length <= 4 ? '\\u' + cp.padStart(4,'0') : '\\u{' + cp + '}'
    }) + close)
  html = html.replaceAll('v2027.3.0', 'v' + version).replaceAll('content="2027.3.0"', 'content="' + version + '"')
  const remaining = [...html.matchAll(formatting)]
  if (remaining.length) throw Error(`${name}：脚本外仍有 ${remaining.length} 个控制字符`)
  const counts = Object.groupBy(before, data => 'U+' + data[0].codePointAt(0).toString(16).toUpperCase().padStart(4,'0'))
  console.log(name, JSON.stringify(Object.fromEntries(Object.entries(counts).map(([cp, hits]) => [cp,hits.length]))), '=> 0')
  if (process.argv.includes('--check') && original !== html) throw Error(`${path} 需要重新生成`)
  if (original !== html) writeFileSync(path,html)
}

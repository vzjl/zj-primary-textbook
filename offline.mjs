import {build} from 'vite'
import fs from 'node:fs'
const first=process.argv.includes('--first')
const layered=first||process.argv.includes('--bands')
const trial=layered||process.argv.includes('--trial')
const output=first?'delivery/拾阶数学·2027新高考全国Ⅰ卷完整版.html':layered?'delivery/拾阶数学·分阶学习.html':trial?'delivery/拾阶数学·互动试读.html':'delivery/拾阶数学.html'
const res=await build({
 configFile:false,publicDir:false,logLevel:'error',mode:'portable',
 define:{'import.meta.env.VITE_FULL_CATALOG':JSON.stringify(trial?'1':'0')},
 build:{write:false,cssCodeSplit:false,assetsInlineLimit:10000000,modulePreload:false,
 rollupOptions:{input:'src/main.tsx',output:{format:'iife',codeSplitting:false}}}
})
const files=res.output
const js=files.find(x=>x.type==='chunk').code.replace(/<\/script/gi,'<\\/script')
const css=files.find(x=>x.fileName.endsWith('.css')).source
if(files.filter(x=>x.type==='chunk').length!==1||css.includes('url(/assets'))throw Error('not inline')
const html=fs.readFileSync('index.html','utf8')
.replace('<head>', '<head><meta name="version" content="'+JSON.parse(fs.readFileSync('package.json','utf8')).version+'">')
.replace('</head>',()=>'<style>'+css+'</style></head>')
.replace('<div id="root"></div>','<div hidden id="notice" style="padding:10px;background:#fff0c4">当前浏览器只能临时保存进度，关闭文件后将丢失。</div><div id="root">正在打开离线课程… 若一直停在这里，请下载文件并用系统浏览器打开。</div>')
.replace('</body>',()=>'<template>'+(fs.existsSync('public/THIRD_PARTY.txt')?fs.readFileSync('public/THIRD_PARTY.txt','utf8'):fs.readFileSync('THIRD_PARTY_NOTICES.md','utf8')).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>')
.replace(/<script.*<\/script>/,()=>'<script>'+js+'\n//# sourceURL=shijie-offline.js\n</script>')
fs.mkdirSync('delivery',{recursive:true})
fs.writeFileSync(output,html)
console.log(output,fs.statSync(output).size)

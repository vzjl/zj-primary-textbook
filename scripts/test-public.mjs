// Public course tests. The historical knowledge-map prototype and private
// inventory generator do not ship with this course, tests/system.mjs, tests/mastery.mjs and tests/advanced/index.mjs need separate inputs.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
process.env.SHIJIE_LOOPBACK='1'
process.env.PYTHONUTF8='1'
if(process.env.PYTHONOPTIMIZE)throw Error('Python 断言必须开启')
const failures=[]
const node=process.execPath
async function run(cmd,...args){
 console.log('RUN',...args)
 const child=spawn(cmd,args,{stdio:'inherit'})
 const [status]=await once(child,'exit')
 console.log('EXIT',status,...args)
 if(status!==0){failures.push(args.join(' '));process.exitCode=1}
}
mkdirSync('docs/advanced',{recursive:true})
for(const test of ['check_math','advanced/check','foundationMath','bands_check'])
 await run(process.env.PYTHON || 'python','-c',
   'import os,runpy,sys; p=sys.argv[1]; sys.path.insert(0,os.path.dirname(os.path.abspath(p))); runpy.run_path(p,run_name="__main__")',
   'tests/'+test+'.py')
await run(node,'skills/shijie-content-studio/scripts/validate-lessons.mjs')
await run(node,'scripts/course-manifest.mjs','--check')
await run(node,'scripts/update-demos.mjs','--check')
for(const args of [[], ['--first'],['--bands'],['--trial']])await run(node,'offline.mjs',...args)
await run(node,'skills/shijie-content-studio/scripts/smoke-test.mjs','delivery/拾阶数学·2027新高考全国Ⅰ卷完整版.html','--ids','fraction,dataTable','--search','函数')
const server=spawn(node,['server.mjs'],{stdio:['ignore','pipe','inherit']})
try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('需要空闲的 4173 端口')})])
 await run(node,'node_modules/@playwright/test/cli.js','test')
 for(const test of ['features','smoke','inspect','advanced/access','advanced/preview','advanced/public','offline','localOnly','routeCheck','foundationTouch','paper','baseNew','baseOld','baseLegacy','bands','reuse','legacy-bands'])
  await run(node,'tests/'+test+'.mjs')
}finally{server.kill()}
console.log('Public test failures:',failures)


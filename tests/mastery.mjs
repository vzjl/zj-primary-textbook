import {assess,trace} from '../knowledge/mastery.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const nodes=JSON.parse(fs.readFileSync('docs/system/knowledge.json')).nodes
let arr=[]
function add(expected,patch={}){
 const i=arr.length+1
 arr.push({node:'F3',at:i*86400000,task:'t'+i,family:'v'+i,correct:true,kind:'test',first:true,reviewed:true,unseen:true,ownWork:true,solutionShown:false,band:3,hints:0,...patch})
 assert.equal(assess('F3',arr).level,expected)
}
for(const kind of ['view','drag','copy'])add(null,{kind})
add(0,{kind:'unfamiliar'})
add(1,{kind:'explain'})
add(2,{hints:1})
add(2,{unseen:false})
add(2,{first:false})
add(2,{solutionShown:true})
add(2,{ownWork:false})
add(2,{reviewed:false})
add(2,{family:'u'})
add(2,{family:'u'})
add(3)
add(3,{band:4})
add(4,{band:4})
add(4,{band:5})
add(5,{band:5})
add(5,{correct:false})
assert(assess('F3',arr).needsReview)
assert.deepEqual(trace(nodes,'F3',{F1:'pass',E4:'pass'}).repair,['F3'])
assert(trace(nodes,'F3',{F1:'fail'}).test.includes('A2'))
console.log('PASS evidence, levels, delayed transfer, targeted prerequisites')

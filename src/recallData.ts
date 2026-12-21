import type {RecallItem} from './recall/types'
import {basics} from './recall/basics.ts'
import {functions} from './recall/functions.ts'
import {geometry} from './recall/geometry.ts'
import {probability} from './recall/probability.ts'

const factories = { ...basics, ...functions, ...geometry, ...probability }
export function hasRecall(id: string) { return Object.hasOwn(factories,id) }
export function recall(id: string, round: number): RecallItem | undefined {
 if (!hasRecall(id)) return undefined
 // 沿用每五轮循环一次的规则，旧备份中的 round 值无需迁移。
 const t = round % 5
 const n = t + 2
 return factories[id]({t,n,m:n+2,a:2*n,b:3*n})
}

export function numeric(str:string){
 const s=str.normalize('NFKC').replaceAll('−','-').trim().replace(/\s*\/\s*/g,'/')
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/\d+|%)?$/.test(s))return NaN
 const [x,y]=s.replace('%','').split('/')
 return Number(x)/(s.endsWith('%')?100:Number(y??1))
}

import type {References,QuestionFigures} from '../Visual'
export type Lesson=References & {
 figures?:QuestionFigures
 stage:0|1|2|3|4; name:string; aim:string; book:string; exam:string
 intro:string; why:string; rule:string
 ask:string; hints:string[]; result:string
 test:string; options:string[]; correct:number; feedback:string[]
 back:string; next:string
}

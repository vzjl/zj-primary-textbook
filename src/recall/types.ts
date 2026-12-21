import type {QuestionFigures,References} from '../Visual'
export type RecallItem=[string,number,string,(References & {figures?:QuestionFigures})?]
export type RecallFactory = (values: { t: number; n: number; m: number; a: number; b: number }) => RecallItem

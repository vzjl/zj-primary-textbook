import {basics} from './quizFigures/basics'
import {geometry} from './quizFigures/geometry'
import {probability} from './quizFigures/probability'
import {functions} from './quizFigures/functions'
import type {QuizFigureId,QuizFigureParams,QuizDrawing} from './quizFigures/types'
export type {QuizFigureId,QuizFigureParams} from './quizFigures/types'

const drawings: Record<QuizFigureId, QuizDrawing> = { ...basics, ...geometry, ...probability, ...functions }
// 题意、错因和解析图由题库指定槽位，同一绘图函数可接收换数后的参数。
export function QuizFigure({id,params}: {id: QuizFigureId; params?: QuizFigureParams}) {
 return drawings[id]?.(params) ?? null
}

export type QuizFigureId =
 | 'complement' | 'coordinates' | 'mirror' | 'radian' | 'rise' | 'sign' | 'axes'
 | 'line' | 'hinge' | 'parabola' | 'quadIneq' | 'derivMono' | 'expMono' | 'normalDist' | 'expectVal'
 | 'expBridge' | 'compFunc' | 'vietaChord' | 'commonTan' | 'derivParam' | 'funcZero' | 'circumSphere' | 'conicFixed' | 'expCross'
 | 'unitEven' | 'unitAddition'

export type QuizFigureParams = Record<string, number | string>

export type QuizDrawing = (params?: QuizFigureParams) => import('react').ReactNode

import {createRoot} from 'react-dom/client'
import {foundations} from '../src/foundations'
import {units} from '../src/units'
import {QuestionArt} from '../src/Visual'
import '../src/style.css'
import '../src/trial.css'

const cards = Object.entries({...foundations,...units}).filter(([,course])=>course.figures)
createRoot(document.getElementById('root')!).render(<div className="trial"><main>
 {cards.map(([id,course])=><article key={id} className="leaf" data-math-figure={id}>
  <h2>{course.name}</h2>
  <QuestionArt figures={course.figures} answered wrong/>
 </article>)}
</main></div>)

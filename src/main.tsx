import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BasicCourse } from './BasicCourse'
import { Catalog } from './Catalog'
import { Mark } from './CourseIcons'
import { db, read } from './courseProgress'
import { courses } from './content'
import { courseQuery } from './navigation'
import { empty } from './advanced/Record'

const root = createRoot(document.getElementById('root')!)
const Advanced = lazy(() => import('./advanced/Advanced'))
let current = ''

async function renderCourse() {
 const unit = new URLSearchParams(courseQuery()).get('unit')
 const route = unit === 'exp' ? 'advanced' : unit && courses.some(course => course.id === unit) ? 'basic' : 'catalog'
 // 单文件的同一课堂内部也会变更 hash。保留已挂载组件及作答状态。
 if (current === route) return
 current = route
 if (route === 'advanced') {
  root.render(<Suspense fallback={<p>正在准备进阶专题…</p>}><Advanced db={db} Mark={Mark}/></Suspense>)
  return
 }
 const basic = await read()
 if (route === 'basic') {
  if (current === route) root.render(<BasicCourse initial={{...basic,course:unit!}}/>)
  return
 }
 const exp = await db.then(store => store.get('progress','exp-v1')).catch(() => null)
 if (current === route) root.render(<Catalog basic={basic} exp={exp||empty} Mark={Mark}/>)
}

if (import.meta.env.MODE === 'portable') {
 window.addEventListener('hashchange', () => {
  void renderCourse()
  window.scrollTo(0,0)
 })
}
void renderCourse()

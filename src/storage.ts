// Set both identifiers when adapting the source to another course.
export const scope={subject:'math',course:'anhui-2027'}
const original=scope.subject==='math' && scope.course==='anhui-2027'
const prefix=original?'':'shijie/'+encodeURIComponent(scope.subject)+'/'+encodeURIComponent(scope.course)+'/'
export const database=original?'shijie-math':prefix+'progress'
export const storage={
 getItem:(key:string)=>localStorage.getItem(prefix+key),
 setItem:(key:string,value:string)=>localStorage.setItem(prefix+key,value),
 removeItem:(key:string)=>localStorage.removeItem(prefix+key)
}


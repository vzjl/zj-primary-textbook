import {useRef,useState} from 'react'
import {OrthographicCamera,Vector3} from 'three'
export type Point=number[]
export function useScene(home=[.62,.45],center=[0,0,.7],scale=62){
 const [[u,v,z],move]=useState([...home,1])
 const drag=useRef<number[]|null>(null)
 const eye=new Vector3(...center)
 const cam=new OrthographicCamera(-170,170,140,-140,.01,100)
 cam.up.set(0,0,1)
 cam.position.set(Math.sin(u)*Math.cos(v),Math.cos(u)*Math.cos(v),Math.sin(v)).multiplyScalar(12).add(eye)
 cam.lookAt(eye);cam.zoom=z*scale;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 function project(pos:Point){
 const a=new Vector3(...pos).project(cam)
 return [170-170*a.x,140-140*a.y]
 }
 const props={viewBox:'0 0 340 280',className:'prism',
 onPointerDown:(e:React.PointerEvent<SVGSVGElement>)=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,u,v]},
 onPointerMove:(e:React.PointerEvent<SVGSVGElement>)=>{const d=drag.current;if(d&&!e.currentTarget.closest('.expanded')&&e.pointerType==='touch'&&Math.abs(e.clientY-d[1])>Math.abs(e.clientX-d[0]))return;if(d)move([d[2]-(e.clientX-d[0])/95,Math.max(-1.56,Math.min(1.56,d[3]+(e.clientY-d[1])/95)),z])},
 onPointerUp:()=>drag.current=null,onPointerCancel:()=>drag.current=null}
 function controls(front:number[],title:string,extra?:React.ReactNode){
 return <div className="tools"><button aria-label="缩小" onClick={()=>move([u,v,Math.max(.6,z-.15)])}>−</button><button aria-label="放大" onClick={()=>move([u,v,Math.min(1.75,z+.15)])}>＋</button><button onClick={()=>move([...front,1])}>{title}</button><button onClick={()=>move([...home,1])}>复位</button>{extra}</div>
 }
 return {props,project,controls}
}

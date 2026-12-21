// 用 React 原生接口接入旧版单文件示例，同时保留可阅读的实验源码。
export function createNewtonLab(React) {
  const {createElement: el, useState} = React

  function arrow(group, start, tip, y, color) {
    const direction = Math.sign(tip - start)
    return el('g', {'data-arrow': group, 'data-length': Math.abs(tip - start)},
      el('line', {x1:start, y1:y, x2:tip - direction * 2, y2:y, stroke:color, strokeWidth:4}),
      el('path', {d:`M${tip} ${y} l${-12*direction} -7 v14 Z`, fill:color}))
  }

  function label(x, y, text, fill, anchor = 'middle', size = 17) {
    return el('text', {x,y,fill,textAnchor:anchor,fontSize:size,fontWeight:650}, text)
  }

  function slider(name, readerName, value, min, max, step, unit, set) {
    return el('label', {className:'slide'}, `${name}：${value} ${unit}`,
      el('input', {type:'range', 'aria-label':readerName, value,min,max,step,
        onChange:event=>set(Number(event.target.value))}))
  }

  return function NewtonLab({id}) {
    const [right,setRight] = useState(10)
    const [left,setLeft] = useState(4)
    const [mass,setMass] = useState(2)
    if (id !== 'newton2') return null

    const net = right - left
    const acceleration = Number((net / mass).toFixed(2))
    const direction = net > 0 ? '右' : '左'
    const green = '#14785f', blue = '#435db7', orange = '#be5618', ink = '#23414c'
    // 非零力同用一把尺，最小非零值 2 N，20 N 时箭尖到物块边缘 128。
    const length = force => force === 0 ? 0 : 46 + (force - 2) * 82 / 18
    const leftTip = 156 - length(left), rightTip = 284 + length(right)
    const accelerationTip = 220 + Math.sign(net) * Math.min(142, 27 + Math.abs(acceleration) * 12)
    const restore = (force) => { setRight(force); setLeft(4); setMass(2) }
    return el('div', {className:'tryit newton-lab'},
      el('b', null, '拖动滑块调节拉力、反向外力与质量，观察合外力与加速度变化'),
      el('svg', {viewBox:'0 0 440 184',className:'mini',role:'img',
        'aria-label':`拉力 ${right} N，反向外力 ${left} N，质量 ${mass} kg，加速度 ${acceleration} m/s²`},
        el('rect', {x:6,y:6,width:428,height:172,rx:12,fill:'#f5f9fc',stroke:'#d3e1e8'}),
        el('line', {x1:22,y1:160,x2:418,y2:160,stroke:'#708793',strokeWidth:2.5}),
        el('rect', {x:156,y:103,width:128,height:55,rx:8,fill:'#d7ede5',stroke:green,strokeWidth:2.2,'data-block':''}),
        label(220,137,`m = ${mass} kg`,green),
        left > 0 && arrow('left',156,leftTip,134,blue),
        right > 0 && arrow('right',284,rightTip,134,orange),
        label(Math.max(108,Math.min(150,leftTip + 3)),112,`F₂ = ${left} N`,blue,'end'),
        label(Math.min(332,Math.max(290,rightTip - 3)),112,`F₁ = ${right} N`,orange,'start'),
        el('g', {'data-acceleration':''}, net === 0
          ? [label(220,31,'合外力 = 0 N，加速度 = 0',ink), label(220,51,'静止或做匀速直线运动',ink,'middle',14)]
          : [label(220,28,`加速度 a = ${Math.abs(acceleration)} m/s²，向${direction}`,green),
            arrow('acceleration',220,accelerationTip,47,green)])),
      el('div', {className:'explain newton-equations','aria-label':'合力与加速度计算',style:{display:'flex',flexWrap:'wrap',columnGap:'1em',rowGap:'.2em',overflowWrap:'anywhere'}},
        el('span', null, `F合 = F₁ − F₂ = ${right} − ${left} = ${net} N`),
        el('span', null, `a = F合 ÷ m = ${net} ÷ ${mass} = ${acceleration} m/s²`)),
      slider('向右拉力 F₁','向右拉力 F1',right,0,20,2,'N',setRight),
      slider('向左阻力 F₂','向左阻力 F2',left,0,12,2,'N',setLeft),
      slider('滑块质量 m','滑块质量 m',mass,1,5,1,'kg',setMass),
      el('div', {className:'tools'},
        el('button',{type:'button',onClick:()=>restore(10)},'恢复例题初态'),
        el('button',{type:'button',onClick:()=>restore(0)},'撤去 F₁ 瞬间')),
      el('div',{className:'explain','aria-live':'polite'}, right===0 && left>0
        ? `撤去 F₁ 后，合外力为向左 ${left} N，加速度为向左 ${Math.abs(acceleration)} m/s²。若撤力之前滑块向右运动，撤力瞬间速度保持向右，随后减速。`
        : net===0 ? '合外力为零，加速度为零。滑块保持静止或匀速直线运动。'
        : `当前合外力向${direction}，大小为 ${Math.abs(net)} N，加速度同向，大小为 ${Math.abs(acceleration)} m/s²。`))
  }
}

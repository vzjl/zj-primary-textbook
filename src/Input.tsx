import { useEffect, useRef } from 'react'
import { MathfieldElement } from 'mathlive'
MathfieldElement.fontsDirectory = import.meta.env.MODE === 'portable' ? null : import.meta.env.BASE_URL + 'fonts'
MathfieldElement.soundsDirectory = null
export default function Field({ value, change }: { value: string; change: (s: string) => void }) {
  const host = useRef<HTMLDivElement>(null),
    latest = useRef(change)
  latest.current = change
  useEffect(() => {
    const m = new MathfieldElement()
    m.setAttribute('aria-label', '一次式输入框')
    m.mathVirtualKeyboardPolicy = 'auto'
    window.mathVirtualKeyboard.layouts = {
      rows: [
        ['7', '8', '9', '+', { label: '退格', command: 'deleteBackward' }],
        ['4', '5', '6', '-', 'x'],
        ['1', '2', '3', '(', ')'],
        ['0', '.', '[left]', '[right]', { label: '完成', command: 'hideVirtualKeyboard' }],
      ],
    }
    m.value = value
    m.addEventListener('input', () => latest.current(m.value))
    host.current!.append(m)
    return () => {
      window.mathVirtualKeyboard?.hide()
      m.remove()
    }
  }, [])
  useEffect(() => {
    const m = host.current?.firstChild as MathfieldElement
    if (m && m.value !== value) m.setValue(value, { silenceNotifications: true })
  }, [value])
  return <div ref={host} className="mathfield" />
}

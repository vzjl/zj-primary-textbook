import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown, X } from 'lucide-react'
import './catalog-picker.css'

type Option = { value: number; label: string }
const narrow = '(width < 640px)'
const historyKey = 'shijieCatalogPicker'

export function CatalogPicker({ options, value, onChange }: {
  options: Option[]
  value: number
  onChange: (value: number) => void
}) {
  const id = useId()
  const selected = Math.max(0, options.findIndex(option => option.value === value))
  const [mobile, setMobile] = useState(() => matchMedia(narrow).matches)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(selected)
  const frame = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLDivElement>(null)

  function close(fromHistory = false) {
    setOpen(false)
    if (!fromHistory && history.state?.[historyKey] === id) history.back()
    trigger.current?.focus()
  }

  function show(index = selected) {
    setActive(index)
    if (mobile && history.state?.[historyKey] !== id) {
      history.pushState({ ...history.state, [historyKey]: id }, '')
    }
    setOpen(true)
  }

  useEffect(() => {
    const query = matchMedia(narrow)
    const change = () => {
      close()
      setMobile(query.matches)
    }
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [id])

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!mobile && event.target instanceof Node && !frame.current?.contains(event.target)) setOpen(false)
    }
    const back = () => close(true)
    window.addEventListener('popstate', back)
    document.addEventListener('pointerdown', outside)
    const sheet = dialog.current
    const overflow = document.body.style.overflow
    if (mobile && sheet) {
      sheet.showModal()
      list.current?.focus()
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('popstate', back)
      document.removeEventListener('pointerdown', outside)
      sheet?.close()
      if (mobile) document.body.style.overflow = overflow
    }
  }, [open, mobile, id])

  useEffect(() => {
    if (open) list.current?.children.item(active)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  function select(index: number) {
    onChange(options[index].value)
    close()
  }

  function keyboard(event: KeyboardEvent) {
    const { key } = event
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape', 'Tab'].includes(key)) return
    if (key === 'Tab') {
      if (!mobile && open) setOpen(false)
      return
    }
    if (key === 'Escape' && !open) return
    event.preventDefault()
    if (key === 'Escape') return close()
    const last = options.length - 1
    if (!open) return show(key === 'Home' ? 0 : key === 'End' ? last : selected)
    if (key === 'Enter' || key === ' ') return select(active)
    setActive(key === 'Home' ? 0 : key === 'End' ? last :
      key === 'ArrowDown' ? Math.min(last, active + 1) : Math.max(0, active - 1))
  }

  const activeId = id + '-option-' + active
  const choices = open && (
    <div className="catalog-picker-list" ref={list} id={id} role="listbox" aria-label="按目标选小组"
      tabIndex={mobile ? 0 : undefined} aria-activedescendant={mobile ? activeId : undefined}
      onKeyDown={mobile ? keyboard : undefined}>
      {options.map((option, index) => (
        <div className="catalog-picker-option" role="option" id={id + '-option-' + index} key={option.value}
          aria-selected={index === selected} data-active={index === active} onMouseEnter={() => setActive(index)}
          onMouseDown={event => { if (!mobile) event.preventDefault() }} onClick={() => select(index)}>
          <span>{option.label}</span>{index === selected && <Check size={18} aria-hidden="true" />}
        </div>
      ))}
    </div>
  )

  return <div className="catalog-picker" ref={frame}>
    <button type="button" ref={trigger} className="catalog-picker-button" role="combobox"
      aria-label={`按目标选小组：${options[selected].label}`} aria-expanded={open} aria-controls={open ? id : undefined}
      aria-haspopup="listbox" aria-activedescendant={open && !mobile ? activeId : undefined}
      onClick={() => open ? close() : show()} onKeyDown={keyboard}>
      <span>{options[selected].label}</span><ChevronDown size={18} aria-hidden="true" />
    </button>
    {open && (mobile ?
      <dialog className="catalog-picker-sheet" ref={dialog} aria-labelledby={id + '-title'}
        onCancel={event => { event.preventDefault(); close() }}
        onClick={event => { if (event.target === event.currentTarget) close() }}>
        <div className="catalog-picker-sheet-content">
          <div className="catalog-picker-handle" aria-hidden="true" />
          <div className="catalog-picker-heading">
            <h3 id={id + '-title'}>按目标选小组</h3>
            <button type="button" aria-label="关闭目录选择" onClick={() => close()}><X size={20} /></button>
          </div>
          {choices}
        </div>
      </dialog> : <div className="catalog-picker-dropdown">{choices}</div>)}
  </div>
}

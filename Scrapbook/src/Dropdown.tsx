import { Check, ChevronDown } from 'lucide-react'
import { Children, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

interface OptionProps { children?: ReactNode; value?: string; disabled?: boolean }
interface Props {
  children: ReactNode
  value?: string
  defaultValue?: string
  name?: string
  disabled?: boolean
  onValueChange?: (value: string) => void
  'aria-label': string
}

export function Dropdown({ children, value, defaultValue, name, disabled, onValueChange, 'aria-label': label }: Props) {
  const options = Children.toArray(children).flatMap(node => {
    if (!isValidElement<OptionProps>(node) || node.type !== 'option') return []
    return [{ ...node.props, value: node.props.value ?? String(node.props.children) }]
  })
  const [internal, setInternal] = useState(defaultValue)
  const selection = value ?? internal ?? options[0]?.value ?? ''
  const selected = options.findIndex(option => option.value === selection)
  const enabled = options.flatMap((option, index) => option.disabled ? [] : [index])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const typeahead = useRef({ text: '', time: 0 })
  const id = useId()
  const labelId = id + '-label'
  const valueId = id + '-value'
  const optionId = (index: number) => id + '-option-' + index
  const unavailable = disabled || !enabled.length

  useLayoutEffect(() => {
    const panel = popup.current
    const button = trigger.current
    if (!panel || !button) return
    if (!open || unavailable) {
      if (panel.matches(':popover-open')) panel.hidePopover()
      return
    }
    panel.showPopover()
    function position() {
      if (!panel || !button) return
      const rect = button.getBoundingClientRect()
      const viewport = window.visualViewport
      const top = viewport?.offsetTop ?? 0
      const left = viewport?.offsetLeft ?? 0
      const bottom = top + (viewport?.height ?? window.innerHeight)
      const right = left + (viewport?.width ?? window.innerWidth)
      if (rect.bottom < top || rect.top > bottom) { setOpen(false); return }
      const below = bottom - rect.bottom - 14
      const above = rect.top - top - 14
      const upward = below < Math.min(panel.scrollHeight, 230) && above > below
      const width = Math.min(Math.max(rect.width, 174), right - left - 16)
      panel.style.width = width + 'px'
      panel.style.maxHeight = Math.max(40, Math.min(upward ? above : below, 300)) + 'px'
      panel.style.left = Math.max(left + 8, Math.min(rect.left, right - width - 8)) + 'px'
      panel.style.top = (upward ? rect.top - panel.offsetHeight - 6 : rect.bottom + 6) + 'px'
    }
    position()
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    window.visualViewport?.addEventListener('resize', position)
    window.visualViewport?.addEventListener('scroll', position)
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      window.visualViewport?.removeEventListener('resize', position)
      window.visualViewport?.removeEventListener('scroll', position)
    }
  }, [open, unavailable])

  useEffect(() => {
    if (!open) return
    function outside(event: Event) {
      if (event.target instanceof Node && !trigger.current?.contains(event.target) && !popup.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('click', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('click', outside)
    }
  }, [open])

  useLayoutEffect(() => {
    const panel = popup.current
    const option = panel?.children[active] as HTMLElement | undefined
    if (!open || !panel || !option) return
    if (option.offsetTop < panel.scrollTop) panel.scrollTop = option.offsetTop
    else if (option.offsetTop + option.offsetHeight > panel.scrollTop + panel.clientHeight) panel.scrollTop = option.offsetTop + option.offsetHeight - panel.clientHeight
  }, [active, open])

  function start(edge?: 'first' | 'last') {
    trigger.current?.focus({ preventScroll: true })
    setActive(edge === 'first' ? enabled[0] : edge === 'last' ? enabled.at(-1)! : enabled.includes(selected) ? selected : enabled[0])
    typeahead.current = { text: '', time: 0 }
    setOpen(true)
  }
  function choose(index: number) {
    const option = options[index]
    if (!option || option.disabled) return
    setInternal(option.value)
    onValueChange?.(option.value)
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }
  function keys(event: KeyboardEvent<HTMLButtonElement>) {
    const key = event.key
    if (key === 'Tab') { setOpen(false); return }
    if (key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      return
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      if (open) choose(active)
      else start()
      return
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
      event.preventDefault()
      const edge = key === 'Home' ? 'first' : key === 'End' ? 'last' : undefined
      if (!open) { start(edge ?? (selected < 0 && key === 'ArrowUp' ? 'last' : undefined)); return }
      if (edge) setActive(edge === 'first' ? enabled[0] : enabled.at(-1)!)
      else {
        const next = enabled.indexOf(active) + (key === 'ArrowDown' ? 1 : -1)
        setActive(enabled[Math.max(0, Math.min(enabled.length - 1, next))])
      }
      return
    }
    if (key.length !== 1 || event.metaKey || event.ctrlKey || event.altKey) return
    event.preventDefault()
    const last = typeahead.current
    const time = Date.now()
    const query = (time - last.time < 650 ? last.text : '') + key.toLocaleLowerCase()
    const repeated = [...query].every(letter => letter === query[0])
    const needle = repeated ? query[0] : query
    const origin = enabled.indexOf(open ? active : selected)
    const candidates = repeated ? [...enabled.slice(origin + 1), ...enabled.slice(0, origin + 1)] : enabled
    const match = candidates.find(index => String(options[index].children).trim().toLocaleLowerCase().startsWith(needle))
    typeahead.current = { text: query, time }
    if (!open) setOpen(true)
    if (match !== undefined) setActive(match)
    else if (!open) setActive(enabled.includes(selected) ? selected : enabled[0])
  }

  if (typeof HTMLElement === 'undefined' || !('showPopover' in HTMLElement.prototype)) {
    return <select aria-label={label} name={name} disabled={unavailable} value={selection}
      onChange={event => choose(options.findIndex(option => option.value === event.target.value))}>{children}</select>
  }

  return <span className="dropdown">
    <span className="control-sr" id={labelId}>{label}</span>
    {name && <input type="hidden" name={name} value={selection} disabled={disabled}/>}
    <button ref={trigger} className="dropdown-trigger" type="button" role="combobox" aria-labelledby={labelId + ' ' + valueId}
      aria-expanded={open && !unavailable} aria-controls={id} aria-haspopup="listbox" aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
      disabled={unavailable} onClick={() => open ? setOpen(false) : start()} onKeyDown={keys} onBlur={() => setOpen(false)}>
      <span id={valueId}>{options[selected]?.children ?? 'Select an option'}</span><ChevronDown size={16} aria-hidden="true"/>
    </button>
    <div ref={popup} className="dropdown-menu" id={id} role="listbox" aria-labelledby={labelId} popover="manual">
      {options.map((option, index) => <div key={option.value} id={optionId(index)} role="option" aria-selected={index === selected}
        aria-disabled={option.disabled || undefined} data-active={open && index === active} className="dropdown-option"
        onPointerMove={event => { if (event.pointerType === 'mouse' && !option.disabled) setActive(index) }}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}>
        <span>{option.children}</span>{index === selected && <Check size={16} aria-hidden="true"/>}
      </div>)}
    </div>
  </span>
}

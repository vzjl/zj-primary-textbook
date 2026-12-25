// Minimal DOM shim for mounting React 19 components under plain Node.
// It intentionally implements only what React DOM's client renderer touches:
// a small element tree, bubbling events (capture/target/bubble), attributes,
// form-control value/checked accessors, class/style objects and common selectors.
// No external dependencies. Used by test-practice-interaction.mjs.

const HTML_NS = 'http://www.w3.org/1999/xhtml'

function camelToData(name) {
  return 'data-' + name.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())
}

class ShimEvent {
  constructor(type, init = {}) {
    this.type = String(type)
    this.bubbles = !!init.bubbles
    this.cancelable = !!init.cancelable
    this.composed = !!init.composed
    this.defaultPrevented = false
    this.target = null
    this.currentTarget = null
    this.eventPhase = 0
    this.isTrusted = false
    this.timeStamp = Date.now()
    this._propagationStopped = false
    this._immediateStopped = false
    // Mouse/keyboard-ish fields commonly read by React / handlers.
    this.button = init.button ?? 0
    this.buttons = init.buttons ?? 0
    this.detail = init.detail ?? 0
    this.view = init.view ?? null
    this.relatedTarget = init.relatedTarget ?? null
    this.key = init.key ?? ''
    this.code = init.code ?? ''
    if (init.key !== undefined || init.code !== undefined) {
      this.keyCode = init.key === 'Escape' ? 27 : init.key === 'Enter' ? 13 : 0
      this.which = this.keyCode
    }
  }
  get srcElement() {
    return this.target
  }
  preventDefault() {
    if (this.cancelable) this.defaultPrevented = true
  }
  stopPropagation() {
    this._propagationStopped = true
  }
  stopImmediatePropagation() {
    this._propagationStopped = true
    this._immediateStopped = true
  }
}

class ShimEventTarget {
  constructor() {
    this._listeners = new Map()
  }
  addEventListener(type, listener, options) {
    if (listener == null) return
    const capture = typeof options === 'boolean' ? options : !!(options && options.capture)
    const once = !!(options && typeof options === 'object' && options.once)
    const list = this._listeners.get(type) || []
    if (list.some((e) => e.listener === listener && e.capture === capture)) return
    list.push({ listener, capture, once })
    this._listeners.set(type, list)
  }
  removeEventListener(type, listener, options) {
    const capture = typeof options === 'boolean' ? options : !!(options && options.capture)
    const list = this._listeners.get(type)
    if (!list) return
    const idx = list.findIndex((e) => e.listener === listener && e.capture === capture)
    if (idx >= 0) list.splice(idx, 1)
  }
  _invoke(type, event, phase, mode) {
    const list = this._listeners.get(type)
    if (!list || list.length === 0) return
    event.currentTarget = this
    event.eventPhase = phase
    for (const entry of [...list]) {
      if (event._immediateStopped) break
      if (mode === 'capture' && !entry.capture) continue
      if (mode === 'bubble' && entry.capture) continue
      if (entry.once) this.removeEventListener(type, entry.listener, entry.capture)
      entry.listener.call(this, event)
    }
  }
  dispatchEvent(event) {
    if (!event || typeof event.type !== 'string') {
      throw new TypeError('dispatchEvent: event with a string type is required')
    }
    const isNode = typeof this.nodeType === 'number'
    const doc = isNode ? (this.nodeType === 9 ? this : this.ownerDocument) : this.document
    const win = (doc && doc.defaultView) || (isNode ? null : this)
    event.target = this
    event._propagationStopped = false
    event._immediateStopped = false

    const path = []
    if (isNode) {
      let n = this
      while (n) {
        path.push(n)
        if (n === doc) {
          if (win && win !== doc) path.push(win)
          break
        }
        n = n.parentNode
      }
    } else {
      path.push(this)
    }

    const prevWindowEvent = win ? win.event : undefined
    if (win) win.event = event
    try {
      // Capture phase: window -> ... -> parent of target.
      for (let i = path.length - 1; i > 0; i--) {
        if (event._propagationStopped) break
        path[i]._invoke(event.type, event, 1, 'capture')
      }
      // Target phase: all listeners on target in registration order.
      if (!event._propagationStopped) {
        event.currentTarget = this
        event.eventPhase = 2
        this._invoke(event.type, event, 2, 'target')
      }
      // Bubble phase: parent of target -> ... -> window (only if bubbles).
      if (event.bubbles) {
        for (let i = 1; i < path.length; i++) {
          if (event._propagationStopped) break
          path[i]._invoke(event.type, event, 3, 'bubble')
        }
      }
    } finally {
      event.currentTarget = null
      event.eventPhase = 0
      if (win) {
        if (prevWindowEvent === undefined) delete win.event
        else win.event = prevWindowEvent
      }
    }
    return !event.defaultPrevented
  }
}

class ShimNode extends ShimEventTarget {
  constructor(ownerDocument, nodeType, nodeName) {
    super()
    this.ownerDocument = ownerDocument
    this.nodeType = nodeType
    this.nodeName = nodeName
    this.parentNode = null
    this.childNodes = []
  }
  get parentElement() {
    return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null
  }
  get firstChild() {
    return this.childNodes[0] || null
  }
  get lastChild() {
    return this.childNodes[this.childNodes.length - 1] || null
  }
  get nextSibling() {
    if (!this.parentNode) return null
    const list = this.parentNode.childNodes
    const i = list.indexOf(this)
    return i >= 0 ? list[i + 1] || null : null
  }
  get previousSibling() {
    if (!this.parentNode) return null
    const list = this.parentNode.childNodes
    const i = list.indexOf(this)
    return i > 0 ? list[i - 1] || null : null
  }
  get nextElementSibling() {
    let n = this.nextSibling
    while (n && n.nodeType !== 1) n = n.nextSibling
    return n
  }
  get previousElementSibling() {
    let n = this.previousSibling
    while (n && n.nodeType !== 1) n = n.previousSibling
    return n
  }
  get isConnected() {
    let n = this
    while (n) {
      if (n.nodeType === 9) return true
      n = n.parentNode
    }
    return false
  }
  hasChildNodes() {
    return this.childNodes.length > 0
  }
  contains(node) {
    if (!node) return false
    let n = node
    while (n) {
      if (n === this) return true
      n = n.parentNode
    }
    return false
  }
  appendChild(node) {
    return this.insertBefore(node, null)
  }
  insertBefore(node, ref) {
    if (!node) throw new TypeError('insertBefore: node is required')
    if (node.nodeType === 11) {
      for (const child of [...node.childNodes]) this.insertBefore(child, ref)
      return node
    }
    if (node.parentNode) node.parentNode.removeChild(node)
    const doc = this.nodeType === 9 ? this : this.ownerDocument
    if (!node.ownerDocument && doc) node.ownerDocument = doc
    let idx = ref ? this.childNodes.indexOf(ref) : -1
    if (ref && idx < 0) throw new Error('insertBefore: reference node is not a child')
    if (!ref) idx = this.childNodes.length
    node.parentNode = this
    this.childNodes.splice(idx, 0, node)
    return node
  }
  removeChild(node) {
    const idx = this.childNodes.indexOf(node)
    if (idx < 0) throw new Error('removeChild: node is not a child')
    this.childNodes.splice(idx, 1)
    node.parentNode = null
    return node
  }
  replaceChild(node, oldNode) {
    this.insertBefore(node, oldNode)
    return this.removeChild(oldNode)
  }
  remove() {
    if (this.parentNode) this.parentNode.removeChild(this)
  }
  get textContent() {
    let out = ''
    for (const c of this.childNodes) {
      if (c.nodeType === 3) out += c.data
      else if (c.nodeType === 1 || c.nodeType === 11) out += c.textContent
    }
    return out
  }
  set textContent(value) {
    const text = value == null ? '' : String(value)
    for (const c of this.childNodes) c.parentNode = null
    this.childNodes = []
    if (text !== '') {
      const doc = this.nodeType === 9 ? this : this.ownerDocument
      const t = new ShimText(doc, text)
      t.parentNode = this
      this.childNodes.push(t)
    }
  }
}

class ShimText extends ShimNode {
  constructor(ownerDocument, data) {
    super(ownerDocument, 3, '#text')
    this.data = String(data)
  }
  get nodeValue() {
    return this.data
  }
  set nodeValue(v) {
    this.data = String(v)
  }
  get textContent() {
    return this.data
  }
  set textContent(v) {
    this.data = String(v)
  }
}

class ShimComment extends ShimNode {
  constructor(ownerDocument, data) {
    super(ownerDocument, 8, '#comment')
    this.data = String(data)
  }
  get nodeValue() {
    return this.data
  }
  set nodeValue(v) {
    this.data = String(v)
  }
}

class ShimDocumentFragment extends ShimNode {
  constructor(ownerDocument) {
    super(ownerDocument, 11, '#document-fragment')
  }
}

function createStyle() {
  const style = {
    setProperty(name, value) {
      style[name] = value == null ? '' : String(value)
    },
    removeProperty(name) {
      const old = style[name] ?? ''
      style[name] = ''
      return old
    },
    getPropertyValue(name) {
      return style[name] ?? ''
    },
  }
  return style
}

const ATTR_PROPS = [
  ['id', 'id'],
  ['className', 'class'],
  ['title', 'title'],
  ['htmlFor', 'for'],
  ['href', 'href'],
  ['src', 'src'],
  ['alt', 'alt'],
  ['placeholder', 'placeholder'],
  ['name', 'name'],
  ['role', 'role'],
  ['dir', 'dir'],
  ['lang', 'lang'],
  ['target', 'target'],
  ['rel', 'rel'],
  ['action', 'action'],
  ['method', 'method'],
  ['accept', 'accept'],
  ['acceptCharset', 'accept-charset'],
  ['autoComplete', 'autocomplete'],
  ['colSpan', 'colspan'],
  ['rowSpan', 'rowspan'],
  ['contentEditable', 'contenteditable'],
  ['dateTime', 'datetime'],
  ['encType', 'enctype'],
  ['formAction', 'formaction'],
  ['formEncType', 'formenctype'],
  ['formMethod', 'formmethod'],
  ['formNoValidate', 'formnovalidate'],
  ['formTarget', 'formtarget'],
  ['inputMode', 'inputmode'],
  ['maxLength', 'maxlength'],
  ['minLength', 'minlength'],
  ['referrerPolicy', 'referrerpolicy'],
  ['srcDoc', 'srcdoc'],
  ['srcLang', 'srclang'],
  ['useMap', 'usemap'],
]

const BOOL_PROPS = [
  ['disabled', 'disabled'],
  ['readOnly', 'readonly'],
  ['required', 'required'],
  ['multiple', 'multiple'],
  ['hidden', 'hidden'],
  ['autoFocus', 'autofocus'],
  ['autoPlay', 'autoplay'],
  ['controls', 'controls'],
  ['loop', 'loop'],
  ['muted', 'muted'],
  ['noValidate', 'novalidate'],
  ['open', 'open'],
  ['selected', 'selected'],
  ['defaultChecked', 'checked'],
]

class ShimElement extends ShimNode {
  constructor(ownerDocument, tagName, namespaceURI = HTML_NS) {
    const local = String(tagName)
    super(ownerDocument, 1, namespaceURI === HTML_NS ? local.toUpperCase() : local)
    this.tagName = namespaceURI === HTML_NS ? local.toUpperCase() : local
    this.localName = local
    this.namespaceURI = namespaceURI
    this._attributes = new Map()
    this._style = createStyle()
    this._value = undefined
    this._checked = undefined
  }
  get style() {
    return this._style
  }
  get attributes() {
    return [...this._attributes.entries()].map(([name, value]) => ({ name, value }))
  }
  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1)
  }
  get childElementCount() {
    return this.children.length
  }
  get firstElementChild() {
    return this.children[0] || null
  }
  get lastElementChild() {
    return this.children[this.children.length - 1] || null
  }
  get classList() {
    const el = this
    const read = () => (el.getAttribute('class') || '').split(/\s+/).filter(Boolean)
    const write = (list) => el.setAttribute('class', [...new Set(list)].join(' '))
    return {
      add(...names) {
        write([...read(), ...names])
      },
      remove(...names) {
        write(read().filter((c) => !names.includes(c)))
      },
      contains(name) {
        return read().includes(name)
      },
      toggle(name, force) {
        const has = read().includes(name)
        const next = force === undefined ? !has : !!force
        if (next && !has) write([...read(), name])
        if (!next && has) write(read().filter((c) => c !== name))
        return next
      },
      replace(oldName, newName) {
        const list = read()
        const i = list.indexOf(oldName)
        if (i < 0) return false
        list[i] = newName
        write(list)
        return true
      },
      get value() {
        return read().join(' ')
      },
      get length() {
        return read().length
      },
      item(i) {
        return read()[i] ?? null
      },
    }
  }
  get dataset() {
    const el = this
    return new Proxy(
      {},
      {
        get(_t, prop) {
          if (typeof prop !== 'string') return undefined
          const v = el.getAttribute(camelToData(prop))
          return v === null ? undefined : v
        },
        set(_t, prop, value) {
          el.setAttribute(camelToData(String(prop)), String(value))
          return true
        },
        deleteProperty(_t, prop) {
          el.removeAttribute(camelToData(String(prop)))
          return true
        },
      },
    )
  }
  setAttribute(name, value) {
    const key = this.namespaceURI === HTML_NS ? String(name).toLowerCase() : String(name)
    const val = String(value)
    this._attributes.set(key, val)
    if (key === 'checked') this._checked = true
    if (key === 'value' && this._value === undefined) {
      // value attribute is visible via .value fallback; keep _value undefined
    }
  }
  setAttributeNS(_ns, name, value) {
    this.setAttribute(name, value)
  }
  getAttribute(name) {
    const key = this.namespaceURI === HTML_NS ? String(name).toLowerCase() : String(name)
    return this._attributes.has(key) ? this._attributes.get(key) : null
  }
  getAttributeNS(_ns, name) {
    return this.getAttribute(name)
  }
  getAttributeNames() {
    return [...this._attributes.keys()]
  }
  hasAttribute(name) {
    const key = this.namespaceURI === HTML_NS ? String(name).toLowerCase() : String(name)
    return this._attributes.has(key)
  }
  hasAttributes() {
    return this._attributes.size > 0
  }
  removeAttribute(name) {
    const key = this.namespaceURI === HTML_NS ? String(name).toLowerCase() : String(name)
    this._attributes.delete(key)
    if (key === 'checked') this._checked = false
  }
  removeAttributeNS(_ns, name) {
    this.removeAttribute(name)
  }
  toggleAttribute(name, force) {
    const has = this.hasAttribute(name)
    const next = force === undefined ? !has : !!force
    if (next) this.setAttribute(name, '')
    else this.removeAttribute(name)
    return next
  }
  get value() {
    if (this._value !== undefined) return this._value
    if (this.localName === 'textarea') return this.textContent
    if (this.localName === 'select') {
      const opt = this.querySelector('option[selected]') || this.querySelector('option')
      return opt ? opt.value : ''
    }
    return this.getAttribute('value') ?? ''
  }
  set value(v) {
    this._value = v == null ? '' : String(v)
  }
  get defaultValue() {
    if (this.localName === 'textarea') return this.textContent
    return this.getAttribute('value') ?? ''
  }
  set defaultValue(v) {
    const text = v == null ? '' : String(v)
    if (this.localName === 'textarea') this.textContent = text
    else this.setAttribute('value', text)
  }
  get checked() {
    if (this._checked !== undefined) return this._checked
    return this.hasAttribute('checked')
  }
  set checked(v) {
    const next = !!v
    this._checked = next
    if (next) this._attributes.set('checked', '')
    else this._attributes.delete('checked')
  }
  get type() {
    if (this.localName === 'input') return (this.getAttribute('type') || 'text').toLowerCase()
    if (this.localName === 'button') return (this.getAttribute('type') || 'submit').toLowerCase()
    return this.getAttribute('type') ?? ''
  }
  set type(v) {
    this.setAttribute('type', v)
  }
  get tabIndex() {
    const v = this.getAttribute('tabindex')
    if (v === null) return this.localName === 'a' || this.localName === 'button' || this.localName === 'input' || this.localName === 'textarea' ? 0 : -1
    const n = Number(v)
    return Number.isNaN(n) ? -1 : n
  }
  set tabIndex(v) {
    this.setAttribute('tabindex', String(v))
  }
  focus() {
    const doc = this.ownerDocument
    if (doc && doc._activeElement !== this) {
      const prev = doc._activeElement
      doc._activeElement = this
      if (prev && prev !== this) prev.dispatchEvent(new ShimEvent('blur', { bubbles: false }))
      this.dispatchEvent(new ShimEvent('focus', { bubbles: false }))
    }
  }
  blur() {
    const doc = this.ownerDocument
    if (doc && doc._activeElement === this) {
      doc._activeElement = doc.body
      this.dispatchEvent(new ShimEvent('blur', { bubbles: false }))
    }
  }
  click() {
    return dispatchClick(this)
  }
  select() {}
  scrollIntoView() {}
  scrollTo() {}
  getBoundingClientRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() { return this } }
  }
  getClientRects() {
    return []
  }
  matches(selector) {
    return parseSelector(selector).some((complex) => matchesComplex(this, complex))
  }
  closest(selector) {
    let n = this
    while (n && n.nodeType === 1) {
      if (n.matches(selector)) return n
      n = n.parentElement
    }
    return null
  }
  querySelector(selector) {
    return querySelectorAll(this, selector)[0] || null
  }
  querySelectorAll(selector) {
    return querySelectorAll(this, selector)
  }
  getElementsByTagName(tag) {
    const lower = String(tag).toLowerCase()
    return allDescendants(this).filter((el) => lower === '*' || el.localName === lower)
  }
  getElementsByClassName(names) {
    const wanted = String(names).split(/\s+/).filter(Boolean)
    return allDescendants(this).filter((el) => wanted.every((c) => el.classList.contains(c)))
  }
  get innerText() {
    return this.textContent
  }
  set innerText(v) {
    this.textContent = v
  }
  get innerHTML() {
    return ''
  }
  set innerHTML(_v) {
    this.textContent = ''
  }
}

for (const [prop, attr] of ATTR_PROPS) {
  Object.defineProperty(ShimElement.prototype, prop, {
    configurable: true,
    enumerable: true,
    get() {
      return this.getAttribute(attr) ?? ''
    },
    set(v) {
      if (v == null) this.removeAttribute(attr)
      else this.setAttribute(attr, v)
    },
  })
}
for (const [prop, attr] of BOOL_PROPS) {
  Object.defineProperty(ShimElement.prototype, prop, {
    configurable: true,
    enumerable: true,
    get() {
      return this.hasAttribute(attr)
    },
    set(v) {
      if (v) this.setAttribute(attr, '')
      else this.removeAttribute(attr)
    },
  })
}

function allDescendants(root) {
  const out = []
  const walk = (node) => {
    for (const c of node.childNodes) {
      if (c.nodeType === 1) {
        out.push(c)
        walk(c)
      }
    }
  }
  if (root.nodeType === 9) {
    if (root.documentElement) {
      out.push(root.documentElement)
      walk(root.documentElement)
    }
  } else {
    walk(root)
  }
  return out
}

// ---------- Selector engine (tag/#id/.class/[attr], descendant/'>', comma) ----------

function parseCompound(text) {
  const compound = { tag: null, id: null, classes: [], attrs: [] }
  let i = 0
  const n = text.length
  while (i < n) {
    const ch = text[i]
    if (ch === '*') {
      i++
      continue
    }
    if (ch === '#') {
      let j = i + 1
      while (j < n && !'.#['.includes(text[j])) j++
      compound.id = text.slice(i + 1, j)
      i = j
      continue
    }
    if (ch === '.') {
      let j = i + 1
      while (j < n && !'.#['.includes(text[j])) j++
      compound.classes.push(text.slice(i + 1, j))
      i = j
      continue
    }
    if (ch === '[') {
      let j = i + 1
      let quote = null
      while (j < n) {
        const c = text[j]
        if (quote) {
          if (c === quote && text[j - 1] !== '\\') quote = null
        } else if (c === '"' || c === "'") {
          quote = c
        } else if (c === ']') {
          break
        }
        j++
      }
      const body = text.slice(i + 1, j).trim()
      const m = body.match(/^([^\s~^$*|=]+)\s*(?:([~^$*|]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]]*)))?$/)
      if (!m) throw new Error(`Unsupported selector attribute: [${body}]`)
      compound.attrs.push({
        name: m[1].toLowerCase(),
        op: m[2] || null,
        value: m[3] ?? m[4] ?? m[5] ?? null,
      })
      i = j + 1
      continue
    }
    if (ch === '>' || ch === '+' || ch === '~' || /\s/.test(ch)) break
    let j = i
    while (j < n && !'.#[>+~'.includes(text[j]) && !/\s/.test(text[j])) j++
    compound.tag = text.slice(i, j).toLowerCase()
    i = j
  }
  return compound
}

function parseComplex(text) {
  const parts = [] // left-to-right: { compound, combinator } ; combinator relates previous part to this one
  let i = 0
  const n = text.length
  let combinator = null
  while (i < n) {
    while (i < n && /\s/.test(text[i])) i++
    if (i >= n) break
    if ('>+~'.includes(text[i])) {
      combinator = text[i]
      i++
      continue
    }
    const start = i
    let bracket = 0
    let quote = null
    while (i < n) {
      const c = text[i]
      if (quote) {
        if (c === quote && text[i - 1] !== '\\') quote = null
      } else if (c === '"' || c === "'") quote = c
      else if (c === '[') bracket++
      else if (c === ']') bracket--
      if (bracket === 0 && !quote && (/\s/.test(c) || '>+~'.includes(c))) break
      i++
    }
    const piece = text.slice(start, i)
    if (piece) parts.push({ compound: parseCompound(piece), combinator })
    combinator = null
    while (i < n && /\s/.test(text[i])) i++
    if (i < n && '>+~'.includes(text[i])) {
      combinator = text[i]
      i++
    } else if (i < n) {
      combinator = ' '
    }
  }
  if (combinator && parts.length) {
    // trailing combinator is invalid; ignore
  }
  return parts
}

function parseSelector(selector) {
  const out = []
  let depth = 0
  let quote = null
  let start = 0
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i]
    if (quote) {
      if (c === quote && selector[i - 1] !== '\\') quote = null
    } else if (c === '"' || c === "'") quote = c
    else if (c === '[') depth++
    else if (c === ']') depth--
    else if (c === ',' && depth === 0) {
      out.push(parseComplex(selector.slice(start, i).trim()))
      start = i + 1
    }
  }
  out.push(parseComplex(selector.slice(start).trim()))
  return out.filter((c) => c.length > 0)
}

function matchesCompound(el, c) {
  if (el.nodeType !== 1) return false
  if (c.tag && c.tag !== '*' && el.localName !== c.tag) return false
  if (c.id && el.getAttribute('id') !== c.id) return false
  if (c.classes.length) {
    const classes = (el.getAttribute('class') || '').split(/\s+/).filter(Boolean)
    for (const cls of c.classes) if (!classes.includes(cls)) return false
  }
  for (const attr of c.attrs) {
    const actual = el.getAttribute(attr.name)
    if (actual === null) return false
    if (attr.op === '=' && actual !== attr.value) return false
    if (attr.op === '^=' && !actual.startsWith(attr.value)) return false
    if (attr.op === '$=' && !actual.endsWith(attr.value)) return false
    if (attr.op === '*=' && !actual.includes(attr.value)) return false
    if (attr.op === '~=' && !actual.split(/\s+/).includes(attr.value)) return false
    if (attr.op === '|=' && actual !== attr.value && !actual.startsWith(attr.value + '-')) return false
  }
  return true
}

function matchComplexFrom(el, parts, idx) {
  if (!el || el.nodeType !== 1) return false
  if (!matchesCompound(el, parts[idx].compound)) return false
  if (idx === 0) return true
  const combinator = parts[idx].combinator || ' '
  if (combinator === '>') return matchComplexFrom(el.parentElement, parts, idx - 1)
  if (combinator === ' ') {
    let p = el.parentElement
    while (p) {
      if (matchComplexFrom(p, parts, idx - 1)) return true
      p = p.parentElement
    }
    return false
  }
  if (combinator === '+') {
    const prev = el.previousSibling
    return prev ? matchComplexFrom(prev, parts, idx - 1) : false
  }
  if (combinator === '~') {
    let prev = el.previousElementSibling || (el.previousSibling && el.previousSibling.nodeType === 1 ? el.previousSibling : null)
    while (prev) {
      if (matchComplexFrom(prev, parts, idx - 1)) return true
      const p = prev.previousSibling
      prev = p && p.nodeType === 1 ? p : null
    }
    return false
  }
  return false
}

function matchesComplex(el, complex) {
  return matchComplexFrom(el, complex, complex.length - 1)
}

function querySelectorAll(root, selector) {
  const complexes = parseSelector(selector)
  return allDescendants(root).filter((el) => complexes.some((c) => matchesComplex(el, c)))
}

class ShimDocument extends ShimNode {
  constructor() {
    super(null, 9, '#document')
    this._activeElement = null
    this.defaultView = null
    this.readyState = 'complete'
    this.visibilityState = 'visible'
    this.hidden = false
    this.oninput = null
    this.onclick = null
    this.onselectionchange = null
    const html = new ShimElement(this, 'html')
    const head = new ShimElement(this, 'head')
    const body = new ShimElement(this, 'body')
    html.appendChild(head)
    html.appendChild(body)
    this.appendChild(html)
    this._html = html
    this._head = head
    this._body = body
    this._activeElement = body
  }
  get documentElement() {
    return this._html
  }
  get head() {
    return this._head
  }
  get body() {
    return this._body
  }
  get activeElement() {
    return this._activeElement || this._body
  }
  get ownerDocument() {
    return null
  }
  set ownerDocument(_v) {}
  get defaultView() {
    return this._defaultView
  }
  set defaultView(v) {
    this._defaultView = v
  }
  createElement(tagName) {
    return new ShimElement(this, String(tagName).toLowerCase())
  }
  createElementNS(ns, tagName) {
    const local = String(tagName)
    return new ShimElement(this, ns === HTML_NS ? local.toLowerCase() : local, ns)
  }
  createTextNode(data) {
    return new ShimText(this, data)
  }
  createComment(data) {
    return new ShimComment(this, data)
  }
  createDocumentFragment() {
    return new ShimDocumentFragment(this)
  }
  getElementById(id) {
    return allDescendants(this).find((el) => el.getAttribute('id') === String(id)) || null
  }
  getElementsByTagName(tag) {
    return this.documentElement.getElementsByTagName(tag)
  }
  getElementsByClassName(names) {
    return this.documentElement.getElementsByClassName(names)
  }
  querySelector(selector) {
    return querySelectorAll(this, selector)[0] || null
  }
  querySelectorAll(selector) {
    return querySelectorAll(this, selector)
  }
  getSelection() {
    return { removeAllRanges() {}, addRange() {}, rangeCount: 0, toString: () => '' }
  }
  createRange() {
    return {
      setStart() {},
      setEnd() {},
      selectNodeContents() {},
      collapse() {},
      getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
      getClientRects: () => [],
    }
  }
  createEvent() {
    return new ShimEvent('event')
  }
}

class MemoryStorage {
  constructor() {
    this._map = new Map()
  }
  get length() {
    return this._map.size
  }
  key(i) {
    return [...this._map.keys()][i] ?? null
  }
  getItem(k) {
    const key = String(k)
    return this._map.has(key) ? this._map.get(key) : null
  }
  setItem(k, v) {
    this._map.set(String(k), String(v))
  }
  removeItem(k) {
    this._map.delete(String(k))
  }
  clear() {
    this._map.clear()
  }
}

class ShimWindow extends ShimEventTarget {
  constructor() {
    super()
    this.name = ''
    this.closed = false
  }
}

function dispatchClick(el) {
  if (!el || el.nodeType !== 1) throw new TypeError('click target must be an element')
  const blocker = el.closest('button, input, textarea, select, fieldset[disabled]')
  if (blocker && blocker.disabled) return false
  if (el.localName === 'input' && (el.type === 'checkbox' || el.type === 'radio')) {
    setTrackedProperty(el, 'checked', el.type === 'checkbox' ? !el.checked : true)
  }
  const win = el.ownerDocument && el.ownerDocument.defaultView
  const ev = new ShimEvent('click', { bubbles: true, cancelable: true, button: 0, detail: 1, view: win })
  el.dispatchEvent(ev)
  return true
}

// Set a property while bypassing React's own value-tracking accessor on the node,
// which is what a real user input does (React then notices the value changed).
function setTrackedProperty(el, prop, value) {
  let proto = Object.getPrototypeOf(el)
  while (proto) {
    const desc = Object.getOwnPropertyDescriptor(proto, prop)
    if (desc && typeof desc.set === 'function') {
      desc.set.call(el, value)
      return true
    }
    proto = Object.getPrototypeOf(proto)
  }
  el[prop] = value
  return false
}

/** Simulate a user click (real DOM event, bubbles through React's root listener). */
export function click(el) {
  return dispatchClick(el)
}

/** Simulate typing into an input/textarea: set value like a user, then fire `input`. */
export function typeInto(el, value) {
  const win = el.ownerDocument.defaultView
  setTrackedProperty(el, 'value', value)
  el.dispatchEvent(new ShimEvent('input', { bubbles: true, cancelable: false, view: win }))
  return el.value
}

/** Fire an arbitrary DOM event on an element. */
export function fireEvent(el, type, init = {}) {
  const win = el.ownerDocument.defaultView
  const ev = new ShimEvent(type, { bubbles: true, cancelable: true, view: win, ...init })
  el.dispatchEvent(ev)
  return ev
}

export function isDisabled(el) {
  const blocker = el && el.closest ? el.closest('button, input, textarea, select, fieldset[disabled]') : null
  return !!(blocker && blocker.disabled)
}

export function textOf(node) {
  return (node ? node.textContent : '').replace(/\s+/g, ' ').trim()
}

/** Install a fake browser DOM into globalThis. Call cleanup() to restore globals. */
export function installDOM() {
  const win = new ShimWindow()
  const doc = new ShimDocument()
  doc.defaultView = win
  win.window = win
  win.self = win
  win.top = win
  win.parent = win
  win.frames = win
  win.document = doc
  win.location = {
    href: 'http://localhost/',
    protocol: 'http:',
    host: 'localhost',
    hostname: 'localhost',
    port: '',
    pathname: '/',
    search: '',
    hash: '',
    origin: 'http://localhost',
  }
  win.history = {
    state: null,
    length: 1,
    pushState() {},
    replaceState() {},
    back() {},
    forward() {},
    go() {},
  }
  win.localStorage = new MemoryStorage()
  win.sessionStorage = new MemoryStorage()
  win.Event = ShimEvent
  win.MouseEvent = ShimEvent
  win.KeyboardEvent = ShimEvent
  win.HTMLElement = ShimElement
  win.Element = ShimElement
  win.Node = ShimNode
  win.EventTarget = ShimEventTarget
  // React's getActiveElementDeep checks `activeElement instanceof window.HTMLIFrameElement`.
  // Keep this a separate constructor so ordinary elements are never treated as iframes.
  win.HTMLIFrameElement = class HTMLIFrameElement {}
  win.HTMLInputElement = class HTMLInputElement {}
  win.HTMLTextAreaElement = class HTMLTextAreaElement {}
  win.HTMLSelectElement = class HTMLSelectElement {}
  win.HTMLButtonElement = class HTMLButtonElement {}
  win.HTMLDivElement = class HTMLDivElement {}
  win.HTMLSpanElement = class HTMLSpanElement {}
  win.HTMLFormElement = class HTMLFormElement {}
  win.HTMLAnchorElement = class HTMLAnchorElement {}
  win.HTMLImageElement = class HTMLImageElement {}
  win.HTMLAudioElement = class HTMLAudioElement {}
  win.HTMLVideoElement = class HTMLVideoElement {}
  win.HTMLParagraphElement = class HTMLParagraphElement {}
  win.HTMLHeadingElement = class HTMLHeadingElement {}
  win.HTMLUListElement = class HTMLUListElement {}
  win.HTMLLIElement = class HTMLLIElement {}
  win.HTMLLabelElement = class HTMLLabelElement {}
  win.getComputedStyle = (el) => {
    const base = el && el.style ? el.style : createStyle()
    return new Proxy(base, {
      get(target, prop) {
        if (prop === 'getPropertyValue') return (name) => target[name] ?? ''
        return target[prop] ?? ''
      },
    })
  }
  win.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 0)
  win.cancelAnimationFrame = (id) => clearTimeout(id)
  win.queueMicrotask = (cb) => queueMicrotask(cb)
  win.console = console
  win.performance = globalThis.performance

  const nav = {
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    platform: 'Win32',
    language: 'zh-CN',
    languages: ['zh-CN', 'zh'],
    onLine: true,
    cookieEnabled: true,
    hardwareConcurrency: 4,
    maxTouchPoints: 0,
  }
  Object.defineProperty(nav, 'mediaDevices', {
    value: undefined,
    writable: true,
    configurable: true,
    enumerable: true,
  })
  win.navigator = nav
  doc.defaultView = win

  const saved = new Map()
  const setGlobal = (key, value) => {
    if (!saved.has(key)) saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.defineProperty(globalThis, key, {
      value,
      configurable: true,
      writable: true,
      enumerable: true,
    })
  }
  setGlobal('window', win)
  setGlobal('document', doc)
  setGlobal('navigator', nav)
  setGlobal('localStorage', win.localStorage)
  setGlobal('sessionStorage', win.sessionStorage)
  setGlobal('HTMLElement', ShimElement)
  setGlobal('Element', ShimElement)
  setGlobal('Node', ShimNode)
  setGlobal('getComputedStyle', win.getComputedStyle)
  setGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  return {
    window: win,
    document: doc,
    navigator: nav,
    localStorage: win.localStorage,
    sessionStorage: win.sessionStorage,
    cleanup() {
      for (const [key, desc] of saved) {
        if (desc) Object.defineProperty(globalThis, key, desc)
        else delete globalThis[key]
      }
      saved.clear()
    },
  }
}

export { ShimElement, ShimEvent, ShimNode, ShimDocument }

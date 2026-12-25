import { useMemo, useState } from 'react'

/** 规范化文本：去首尾空格、全角转半角、去空白、统一小写。 */
export function normTap(s: string): string {
  return s
    .trim()
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/\s+/g, '')
    .toLowerCase()
}

/** 所有可接受答案是否都是纯数字（纯数字用数字键盘，避免打字）。 */
export function numericAlts(alts: string[]): boolean {
  return alts.length > 0 && alts.every((a) => /^-?\d+(\.\d+)?$/.test(a.trim()))
}

function seededShuffle<T>(arr: T[], seedStr: string): T[] {
  let h = 2166136261
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const rnd = () => {
    h ^= h << 13
    h ^= h >>> 17
    h ^= h << 5
    return ((h >>> 0) % 100000) / 100000
  }
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const FALLBACK_CHARS = '的一是了我不人在有上大中小多来去天日月水火山石田土口手目耳心'

/** 大号数字键盘：给低年级孩子点选数字用，不弹出系统键盘。 */
export function NumberPad({
  value,
  onChange,
  disabled,
  maxLen = 6,
}: {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  maxLen?: number
}) {
  const press = (d: string) => {
    if (disabled) return
    if (value.length >= maxLen) return
    if (value === '0') onChange(d)
    else onChange(value + d)
  }
  return (
    <div className="numpad" role="group" aria-label="数字键盘">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button key={d} type="button" className="numpad-key" disabled={disabled} onClick={() => press(d)}>
          {d}
        </button>
      ))}
      <button type="button" className="numpad-key ghost" disabled={disabled} onClick={() => onChange('')}>
        清空
      </button>
      <button type="button" className="numpad-key" disabled={disabled} onClick={() => press('0')}>
        0
      </button>
      <button type="button" className="numpad-key ghost" disabled={disabled} onClick={() => onChange(value.slice(0, -1))}>
        ⌫
      </button>
    </div>
  )
}

export interface TapFillProps {
  /** 每空的可接受答案（同义写法都算对） */
  answers: string[][]
  /** 选项：单空共用一组 string[]，或多空各自一组 string[][] */
  choices?: string[][] | string[]
  value: string[]
  onChange: (next: string[]) => void
  disabled?: boolean
  /** 判题后每空对错，用于给反馈着色 */
  flags?: boolean[]
  /** 额外的字词来源（如题干），用于生成干扰字卡 */
  extra?: string
}

/**
 * 点选式填空：一次只回答一空。
 * - 有选项：点词卡；
 * - 纯数字：点大号数字键盘；
 * - 其它：点字卡把答案拼出来（不用打字）。
 */
export function TapFill({ answers, choices, value, onChange, disabled, flags, extra }: TapFillProps) {
  const n = Math.max(1, answers.length)
  const [activeRaw, setActive] = useState(0)
  const active = Math.min(activeRaw, n - 1)
  const vals = Array.from({ length: n }, (_, i) => value[i] ?? '')
  const activeAlts = answers[active] ?? ['']

  const explicit = useMemo<string[] | null>(() => {
    if (!choices || choices.length === 0) return null
    if (Array.isArray(choices[0])) {
      const list = (choices as string[][])[active] ?? []
      return list.length > 0 ? list : null
    }
    const list = choices as string[]
    return list.length > 0 ? list : null
  }, [choices, active])

  const numeric = !explicit && numericAlts(activeAlts)

  const tiles = useMemo<string[]>(() => {
    const own = new Set<string>()
    for (const alt of activeAlts) for (const ch of alt) if (ch.trim()) own.add(ch)
    const ascii = activeAlts.every((a) => /^[a-zA-Z\u00C0-\u024F]+$/.test(a))
    const rawPool = ascii ? 'abcdefghijklmnopqrstuvwxyz' : `${extra ?? ''}${FALLBACK_CHARS}`
    const pool: string[] = []
    const seen = new Set(own)
    for (const ch of rawPool) {
      if (!/\s/.test(ch) && !seen.has(ch)) {
        seen.add(ch)
        pool.push(ch)
      }
    }
    const distract = seededShuffle(pool, `${activeAlts.join('|')}#${active}`).slice(0, 4)
    return seededShuffle([...own, ...distract], `${activeAlts[0] ?? ''}@${active}`)
  }, [activeAlts, extra, active])

  const setBlank = (i: number, v: string) => {
    const next = vals.slice()
    next[i] = v
    onChange(next)
  }

  const afterPick = () => {
    if (n > 1 && active < n - 1 && !vals[active + 1]) setActive(active + 1)
  }

  const maxLen = Math.max(2, ...activeAlts.map((a) => a.length)) + 2
  const cur = vals[active]
  const curBad = disabled && flags ? flags[active] === false : false
  const curGood = disabled && flags ? flags[active] === true : false

  return (
    <div className={`tap-fill ${disabled ? 'is-disabled' : ''}`}>
      {n > 1 ? (
        <div className="tap-blanks" role="tablist" aria-label="填空进度">
          {vals.map((v, i) => {
            const f = disabled && flags ? flags[i] : undefined
            return (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === active}
                className={`tap-blank ${i === active ? 'active' : ''} ${v ? 'answered' : 'unanswered'} ${f === true ? 'good' : f === false ? 'bad' : ''}`}
                disabled={disabled}
                onClick={() => setActive(i)}
              >
                <span className="tap-blank-no">第 {i + 1} 空</span>
                <span className="tap-blank-sep">：</span>
                <span className="tap-blank-val">{v || '未答'}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      {numeric ? (
        <>
          <div className={`tap-display ${cur ? 'answered' : 'unanswered'} ${curGood ? 'good' : curBad ? 'bad' : ''}`} aria-live="polite">
            <span className="tap-display-label">第 {active + 1} 空：</span>
            <span className="tap-display-val">{cur || '未答'}</span>
          </div>
          <NumberPad value={cur} onChange={(v) => setBlank(active, v)} disabled={disabled} maxLen={6} />
        </>
      ) : explicit ? (
        <div className="tap-options">
          {explicit.map((c) => (
            <button
              key={c}
              type="button"
              className={`tap-option ${cur === c ? 'on' : ''}`}
              disabled={disabled}
              onClick={() => {
                setBlank(active, c)
                afterPick()
              }}
            >
              {c}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className={`tap-display ${cur ? 'answered' : 'unanswered'} ${curGood ? 'good' : curBad ? 'bad' : ''}`} aria-live="polite">
            <span className="tap-display-label">第 {active + 1} 空：</span>
            <span className="tap-display-val">{cur || '点字卡拼答案'}</span>
          </div>
          <div className="tap-tiles">
            {tiles.map((ch, i) => (
              <button
                key={`${ch}-${i}`}
                type="button"
                className="tap-tile"
                disabled={disabled || cur.length >= maxLen}
                onClick={() => setBlank(active, cur + ch)}
              >
                {ch}
              </button>
            ))}
          </div>
          <div className="tap-tile-ctrl">
            <button type="button" className="btn ghost small" disabled={disabled || !cur} onClick={() => setBlank(active, cur.slice(0, -1))}>
              ⌫ 删一个字
            </button>
            <button type="button" className="btn ghost small" disabled={disabled || !cur} onClick={() => setBlank(active, '')}>
              清空
            </button>
          </div>
        </>
      )}

      {n > 1 && !disabled ? (
        <div className="tap-blank-nav">
          <button type="button" className="btn ghost small" disabled={active === 0} onClick={() => setActive(active - 1)}>
            ← 上一空
          </button>
          <button type="button" className="btn ghost small" disabled={active === n - 1} onClick={() => setActive(active + 1)}>
            下一空 →
          </button>
        </div>
      ) : null}
    </div>
  )
}

import {homeUrl} from '../navigation'
import {selectPart,remember,currentPart} from '../Catalog'
import type {CourseStore} from '../courseProgress'
import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CircleHelp,
  Clock3,
  BookOpen,
  ChartNoAxesColumn,
  Compass,
  Layers,
  Waypoints,
  NotebookPen,
  RotateCcw,
  X,
  HardDrive,
} from 'lucide-react'
import { Text, Formula, QuizBox } from '../ui'
import { Guided, Independent } from './Practice'
import { skills, units, models, sequence, problem } from './data'
import { empty, type Props, type Progress, type Patch } from './Record'
import './advanced.css'
const Linked = lazy(() => import('./Linked'))
const icons = [Compass, Layers, Waypoints, NotebookPen, BookOpen, Clock3]
function Diagnostic({ p, set, go }: Props) {
  const i = p.diag.length,
    s = skills[i]
  const [answer, choose] = useState(-1)
  const uncertain = skills.map((s, k) => (p.diag[k] !== s.answer ? k : -1)).filter((n) => n !== -1)
  if (i === skills.length)
    return (
      <>
        <h2>这次可以从哪里开始？</h2>
        <p>
          {uncertain.length
            ? '先复查你不确定的步骤。每题只测到一个小点，结果供选课参考。'
            : '四道题都答对了。可以直接挑战组合题，或先看双图发现换元的理由。'}
        </p>
        <div className="diagnostic-summary">
          {skills.map((sk, n) => (
            <div key={sk.id}>
              <div>
                <b>{sk.title}</b>　
                <span>
                  {p.diag[n] === sk.answer ? '本次答对' : p.diag[n] === 3 ? '待确认' : '建议复查'}
                </span>
                <p>{sk.reason}</p>
              </div>
              <button className="outline" onClick={() => go(1, { foundation: n, back: 0 })}>
                补练
              </button>
            </div>
          ))}
        </div>
        <div className="bottom">
          <button
            className="rewind"
            onClick={() => {
              choose(-1)
              set({ diag: [] })
            }}
          >
            <RotateCcw size={16} />
            重新诊断
          </button>
          <button
            className="primary proceed"
            onClick={() => (uncertain.length ? go(1, { foundation: uncertain[0], back: 0 }) : go(3))}
          >
            {uncertain.length ? '补练第一项' : '去分步训练'}
            <ArrowRight size={17} />
          </button>
        </div>
      </>
    )
  return (
    <>
      <div className="diag-top">
        <h2>课前诊断</h2>
        <b>{i + 1} / 4</b>
      </div>
      <p>先独立判断，拿不准就选“不确定”。也可以直接选择任意层级。</p>
      <div className="diag-progress">
        {skills.map((sk, n) => (
          <div key={sk.id} className={n <= i ? 'past' : ''}>
            {sk.title}
          </div>
        ))}
      </div>
      <h3 className="diag-prompt">
        <Text text={s.question} />
      </h3>
      <div className="diag-options options">
        {[...s.options, '还不确定'].map((op, n) => (
          <button key={n} aria-pressed={answer === n} onClick={() => choose(n)}>
            <span>{n < 3 ? 'ABC'[n] : '?'}</span>
            <Text text={op} />
          </button>
        ))}
      </div>
      <div className="bottom">
        <button className="rewind" onClick={() => (i ? set({ diag: p.diag.slice(0, -1) }) : go(2))}>
          {i ? '返回上一题' : '跳过诊断，先看双图'}
        </button>
        <button
          className="primary proceed"
          disabled={answer < 0}
          onClick={() => {
            set({ diag: [...p.diag, answer] })
            choose(-1)
          }}
        >
          {i === 3 ? '查看建议' : '下一题'}
          <ArrowRight size={17} />
        </button>
      </div>
    </>
  )
}
function Foundation({ p, set, go }: Props) {
  const s = skills[p.foundation]
  return (
    <>
      <h2>只补需要的那一步</h2>
      <div className="segments topics">
        {skills.map((a, i) => (
          <button key={a.id} aria-pressed={i === p.foundation} onClick={() => set({ foundation: i })}>
            {a.title}
          </button>
        ))}
      </div>
      <p>{s.lesson}</p>
      <div className="hero-formula">
        <Formula value={s.example} />
      </div>
      <QuizBox
        key={s.id}
        w={p.basics[s.id] || {}}
        quiz={s.quiz}
        independent={false}
        update={(patch) => set({ basics: { ...p.basics, [s.id]: { ...p.basics[s.id], ...patch } } })}
        review={() => window.scrollTo(0, 0)}
      />
      <div className="bottom">
        <button className="outline" onClick={() => go(0)}>
          查看诊断
        </button>
        <button className="primary" onClick={() => go(p.back ?? 2)}>
          {p.back !== undefined ? '返回原处' : '发现换元'}
          <ArrowRight size={17} />
        </button>
      </div>
    </>
  )
}
function Discovery({ p, set, go }: Props) {
  const revealed = p.ratio === 1
  return (
    <>
      <h2>两种幂，能用同一个量表示吗？</h2>
      <p>练习册让我们找出让函数值落在 1 到 7 之间（含两端）的所有 x。</p>
      <div className="hero-formula">
        <Formula value={problem(models[0])} />
      </div>
      <details className="meaning">
        <summary>原题写“值域为 [1,7]”，有什么区别？</summary>
        <p>
          值域是给定定义域内的全部输出。如果只说输出恰好覆盖 [1,7]，没有要求把合格的 x
          全找出来，就不能唯一确定定义域。按练习册选项，这里求最大的可行集合。
        </p>
        <p>
          例如只取 [1,2] 时，2 的 x 次方从 2 增到 4，输出连续地从 1 增到 7。再加入 x = 0，输出仍是
          1，值域没变。在全体实数上原函数的值域其实是 $[3/4,+\\infty)$。
        </p>
      </details>
      {!revealed ? (
        <>
          <p>直接比较两项的大小不方便，它们都随 x 变化。看看每一列，上下两行有什么关系？</p>
          <table>
            <tbody>
              {[
                ['x', '0', '1', '2', '3'],
                ['2^x', '1', '2', '4', '8'],
                ['4^x', '1', '4', '16', '?'],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((v, i) => (
                    <td key={i}>
                      <Formula value={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <h3>哪种关系始终成立？</h3>
          <div className="options">
            {['4^x=2\\cdot 2^x', '4^x=(2^x)^2', '4^x=2^x+2'].map((f, n) => (
              <button key={f} aria-pressed={p.ratio === n} onClick={() => set({ ratio: n })}>
                <Formula value={f} />
              </button>
            ))}
          </div>
          {p.ratio !== undefined && (
            <p className="feedback">
              {p.ratio === 0
                ? '试试 x = 2。把 4 翻倍只得到 8，表中却是 16。'
                : '试试 x = 0。1 加 2 不等于 1。'}{' '}
              再沿着同一列比较。
            </p>
          )}
          <button className="rewind" onClick={() => go(1, { foundation: 0, back: 2 })}>
            回看指数运算
          </button>
        </>
      ) : (
        <>
          <div className="note-box">
            <b>平方关系让两个未知的量变成一个</b>
            <Formula value="4^x=(2^2)^x=2^{2x}=(2^x)^2" />
            <p>
              所以问号处是 64。把反复出现的 $2^x$ 暂时叫作
              t。这样就能用熟悉的抛物线找边界。指数函数只输出正数，抛物线左侧 t 不大于 0 的部分必须舍去。
            </p>
            <Formula value="t=2^x>0,\\quad y=t^2-3t+3" />
          </div>
          {p.predict === undefined ? (
            <>
              <h3>先预测，再动手</h3>
              <p>x = 0 和 x = 1 时，y 都是 1。那么 0 与 1 之间的 x 都合格吗？</p>
              <div className="options predict">
                {['都合格', '中间有不合格的点', '暂时不确定'].map((s, i) => (
                  <button
                    key={s}
                    onClick={() => {
                      set({ predict: i })
                      requestAnimationFrame(() =>
                        document.querySelector('.experiment')?.scrollIntoView({ block: 'start' }),
                      )
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="experiment">
                <h3>双图实验</h3>
                <p>
                  你的预测是“{['都合格', '中间有不合格的点', '暂时不确定'][p.predict]}
                  ”。拖动点，检查两端之间的高度。
                </p>
                <Suspense fallback={<p>正在载入图板…</p>}>
                  <Linked view={p.view} change={(view) => set({ view })} />
                </Suspense>
              </div>
              {p.view.moved && (
                <div className="explanation">
                  <p>
                    当 t = 1.5 时，y 只有 0.75。原来
                    $t^2-3t+3=(t-1.5)^2+0.75$，最低点在目标带下方。所以两端合格不能保证中间也合格。
                  </p>
                  <label className="explain">
                    用自己的话说说，为什么要换元？为什么 t 不能取 0？
                    <textarea
                      rows={3}
                      placeholder="先写下你的理解，再对照。"
                      maxLength={600}
                      value={p.explain}
                      onChange={(e) => set({ explain: e.target.value, compared: false })}
                    />
                  </label>
                  <button
                    className="outline"
                    disabled={!p.explain.trim()}
                    onClick={() => set({ compared: true })}
                  >
                    对照思路
                  </button>
                  {p.compared && (
                    <p className="feedback ok">
                      自查两点：是否说清 4 的 x 次方是 2 的 x
                      次方的平方？是否说清换元后能用二次不等式，而且指数的输出恒正？这里保存你的说明，不自动给分。
                    </p>
                  )}
                </div>
              )}
            </>
          )}
          <div className="bottom">
            <button
              className="rewind"
              onClick={() => go(2, { ratio: undefined, predict: undefined, view: empty.view })}
            >
              <RotateCcw size={16} />
              重新探索
            </button>
            <button className="primary" onClick={() => go(3)}>
              去分步计算
              <ArrowRight size={17} />
            </button>
          </div>
        </>
      )}
    </>
  )
}
function Report({ p, now }: { p: Progress; now: number }) {
  return (
    <>
      <h2>本机学习记录</h2>
      <p>只记录这次网页上的表现。首答、订正和自查分开看。</p>
      <h3>基础小测</h3>
      {skills.map((s, k) => (
        <div className="report-line" key={s.id}>
          {s.title}
          <span>
            {p.diag[k] === undefined
              ? '未测'
              : p.diag[k] === 3
                ? '不确定'
                : p.diag[k] === s.answer
                  ? '本次正确'
                  : '待复查'}{' '}
            ·{' '}
            {p.basics[s.id]?.result === 'right'
              ? '补练通过'
              : p.basics[s.id]?.result === 'wrong'
                ? '补练待订正'
                : '未完成补练'}
          </span>
        </div>
      ))}
      <h3>方法与计算</h3>
      <p>{p.explain ? '自己的说明　' + p.explain : '还没有写下换元理由。'}</p>
      {models.slice(0, 2).map((m) => {
        const rows = sequence(m).map((q) => p.entries[m.id + '.' + q.id]?.attempts)
        return (
          <details key={m.id}>
            <summary>
              {m.name}　
              {rows.some((r) => r?.length)
                ? rows.filter((a) => a?.[0].correct && !a[0].hints).length + ' / 6 无提示首答正确'
                : '未提交'}
            </summary>
            {sequence(m).map((q, i) => (
              <div className="report-line" key={q.id}>
                {q.title}
                <span>
                  {!rows[i]?.length
                    ? '未提交'
                    : (rows[i]![0].hints ? '用过提示 · ' : '') +
                      (rows[i]![0].correct
                        ? '首答正确'
                        : rows[i]!.some((a) => a.correct)
                          ? '订正后正确'
                          : '待复查')}
                </span>
              </div>
            ))}
          </details>
        )
      })}
      <h3>独立与迁移</h3>
      {models.slice(2).map((m) => {
        const entry = p.entries[m.id],
          att = entry?.attempts
        return (
          <details key={m.id}>
            <summary>
              {m.name}　
              {att?.length
                ? att[0].correct
                  ? '首答正确'
                  : att.some((a) => a.correct)
                    ? '订正后正确'
                    : '尚未答对'
                : '未提交'}
            </summary>
            {att?.map((a, i) => (
              <p key={i}>
                第 {i + 1} 次 · {new Date(a.at).toLocaleString('zh-CN')}
                <br />
                {a.answer}　{a.correct ? '正确' : '未通过'}
                <br />
                {a.notes}
              </p>
            ))}
            <p>纸笔自查 {entry?.checks?.length || 0} / 3</p>
          </details>
        )
      })}
      <p>
        {p.due
          ? now >= p.due
            ? '复习题已开放。'
            : '复习开放时间　' + new Date(p.due).toLocaleString('zh-CN')
          : '两道独立题都提交后，24 小时开放复习。'}
      </p>
    </>
  )
}
export default function Advanced({
  db,
  Mark,
}: {
  db: Promise<CourseStore>
  Mark: React.ComponentType
}) {
  const [p, put] = useState<Progress | null>(null),
    [saved, save] = useState(true),
    [now, tick] = useState(Date.now())
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    document.title = '指数函数与二次换元 · 拾阶数学'
    db.then((d) => d.get('progress', 'exp-v1'))
      .then((v) => put(selectPart(v || empty)))
      .catch(() => {
        put(selectPart(empty))
        save(false)
      })
    const id = setInterval(() => tick(Date.now()), 1000 * 15)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    if(p)remember(currentPart(p)[0])
    if (p)
      db.then((d) => d.put('progress', p, 'exp-v1'))
        .then(() => save(true))
        .catch(() => save(false))
  }, [p])
  if (!p) return <p>读取本机进度…</p>
  const set: Patch = (patch) => put((prev) => ({ ...prev!, ...patch }))
  const go: Props['go'] = (page, patch = {}) => {
    set({ page, back: undefined, ...patch })
    tick(Date.now())
    window.scrollTo(0, 0)
  }
  const props = { p, set, go },
    page = p.page
  const status = [
    p.diag.length + ' / 4',
    skills.filter((s) => p.basics[s.id]?.result === 'right').length + ' / 4',
    p.compared ? '已对照' : p.view.moved ? '已操作' : '',
    Object.keys(p.entries).filter((k) => k.includes('.') && p.entries[k].result === 'right').length +
      ' / 12',
    models.slice(2, 4).filter((m) => p.entries[m.id]?.attempts?.length).length + ' / 2',
    p.entries.recall?.attempts?.length
      ? '已提交'
      : p.due && p.due <= now
        ? '已开放'
        : p.due
          ? '等待中'
          : '',
  ]
  const navigation = (
    <nav aria-label="专题学习路径">
      {units.map(([code, title], i) => {
        const Icon = icons[i]
        return (
          <button
            key={code}
            className={'level level' + i}
            aria-current={page === i ? 'step' : undefined}
            onClick={() => go(i)}
          >
            <Icon size={18} />
            <b>{code}</b>
            <span>{title}</span>
            {i > 0 && i < 5 && <em>{['', '基础', '双图', '分步', '独练'][i]}</em>}
            <small>{status[i]}</small>
          </button>
        )
      })}
    </nav>
  )
  return (
    <div className="advanced">
      <header>
        <div className="wrap top">
          <a href={homeUrl} className="brand">
            <Mark />
            拾阶数学
          </a>
          <span className="tag">全国Ⅰ卷·2027</span>
          <div className="actions">
            <a href={homeUrl}>
              <BookOpen size={17} />
              课程目录
            </a>
            <button onClick={() => dialog.current?.showModal()}>
              <ChartNoAxesColumn size={18} />
              学习记录
            </button>
          </div>
        </div>
      </header>
      <div className="wrap advanced-title">
        <div>
          <small>{['基础','进阶 · 冲 100','挑战 · 冲 120'][currentPart(p)[3]]}</small>
          <h1>指数函数与二次换元</h1>
        </div>
        <div className="saved">
          <HardDrive size={16} />
          {saved ? '进度已保存在本机' : '存储不可用'}
        </div>
      </div>
      <div className="wrap advanced-grid">
        <aside>
          <h3>学习路径</h3>
          {navigation}
          <div className="route-tip">
            <CircleHelp size={16} />
            各层可以直接进入，遇到困难再回看。
          </div>
        </aside>
        <div className="small-nav">{navigation}</div>
        <main>
          {!saved && <p role="alert">浏览器存储不可用，离开页面会丢失记录。</p>}
          {page !== 5 && p.due && p.due <= now && !p.entries.recall?.attempts?.length && (
            <button className="review-open" onClick={() => go(5)}>
              隔日复习已开放 <ArrowRight size={15} />
            </button>
          )}
          {p.back !== undefined && (
            <button className="rewind" onClick={() => go(p.back!)}>
              <ArrowLeft size={17} />
              返回原处
            </button>
          )}
          <article key={page}>
            <div className="lesson">
              {page !== 0 && (
                <div className="eyebrow">
                  {page === 5 ? '' : units[page][0]}　{units[page][1]}
                </div>
              )}
              {page === 0 ? (
                <Diagnostic key={p.diag.length} {...props} />
              ) : page === 1 ? (
                <Foundation {...props} />
              ) : page === 2 ? (
                <Discovery {...props} />
              ) : page === 3 ? (
                <Guided {...props} />
              ) : (
                <Independent {...props} now={now} />
              )}
            </div>
          </article>
        </main>
      </div>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div>
          <button className="close" aria-label="关闭记录" onClick={() => dialog.current?.close()}>
            <X />
          </button>
          <Report p={p} now={now} />
        </div>
      </dialog>
    </div>
  )
}
import './advanced.css'

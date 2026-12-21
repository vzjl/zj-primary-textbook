import {homeUrl} from './navigation'
import { useEffect, useState, useRef, lazy, Suspense } from 'react'
import {remember} from './Catalog'
import {db,type Progress} from './courseProgress'
import {Mark,CourseIcon} from './CourseIcons'
import {
  Check,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Menu,
  X,
  BookOpen,
  ChartNoAxesColumn,
  HardDrive,
  Lightbulb,
  RotateCcw,
  ArrowRight,
  CircleHelp,
  CheckCircle2,
  Smartphone,
  ArrowLeft,
} from 'lucide-react'
import { courses } from './content'
import type { State, Update } from './course'
import { Text, Formula, QuizBox } from './ui'
import Venn from './Venn'
import './style.css'
const Graph = lazy(() => import('./Graph'))
export function BasicCourse({ initial }: { initial: Progress }) {
  const [p, set] = useState(initial),
    [dialog, show] = useState(''),
    [saved, save] = useState(true)
  const [missing, showMissing] = useState(false)
  const [back, returnTo] = useState(''),
    [note, notify] = useState('')
  const c = courses.find((x) => x.id === p.course) || courses[0],
    idx = Math.max(
      0,
      c.steps.findIndex((x) => x.id === p.steps[c.id]),
    ),
    s = c.steps[idx]
  const key = c.id + '/' + s.id,
    w = p.work[key] || {},
    last = idx === c.steps.length - 1
  const update: Update = (patch) =>
    set((prev) => ({ ...prev, work: { ...prev.work, [key]: { ...prev.work[key], ...patch } } }))
  const values = w.values || s.initial || []
  const ready =
    (!s.placements || Object.entries(s.placements).every(([n, r]) => values[+n - 1] === r)) &&
    (!s.quiz || w.result === 'right') &&
    (!s.derivation || (w.revealed || 1) >= s.derivation.length)
  const total = (id: string) =>
    Object.entries(p.work).filter(([k, v]) => k.startsWith(id + '/') && v.done).length
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (dialog) {
      modal.current?.showModal()
    } else modal.current?.close()
  }, [dialog])
  useEffect(() => {
    db.then((d) => d.put('progress', p, 'v1'))
      .then(() => save(true))
      .catch(() => save(false))
  }, [p])
  useEffect(() => {
    notify('')
    window.scrollTo(0, 0)
    remember(c.id)
    document.title = s.title + ' · 拾阶数学'
  }, [key])
  function go(id: string, step?: string, from = '') {
    if (from && step === s.id) window.scrollTo(0, 0)
    showMissing(false)
    returnTo(from)
    show('')
    set((prev) => ({ ...prev, course: id, steps: step ? { ...prev.steps, [id]: step } : prev.steps }))
  }
  function next() {
    if (!ready) {
      notify(
        s.placements
          ? '再看一下每一组的名单，检查是否符合题意。'
          : s.quiz
            ? '先完成本步问题，再继续。'
            : '点“继续推导”，看看下一行。',
      )
      return
    }
    update({ done: true })
    if (last || (!w.done && c.steps.every((st) => st === s || p.work[c.id + '/' + st.id]?.done))) {
      const missed = c.steps.filter((st) => st !== s).find((x) => !p.work[c.id + '/' + x.id]?.done)
      if (missed) {
        go(c.id, missed.id)
        showMissing(true)
      } else show('finish')
    } else go(c.id, c.steps[idx + 1].id)
  }
  const nav = (
    <>
      <div className="navtitle">
        <BookOpen size={19} />
        基础课与步骤
        <button className="mobile" aria-label="关闭目录" onClick={() => show('')}>
          <X />
        </button>
      </div>
      {courses.map((item, i) => (
        <div key={item.id} className={'section ' + (item === c ? 'active' : '')}>
          <button
            className="course"
            onClick={() => (item === c ? go(item.id, item.steps[0].id) : go(item.id))}
          >
            <CourseIcon n={i} />
            <span>
              <small>第 {String(i + 1).padStart(2, '0')} 课</small>
              {item.title}
            </span>
            {item === c ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
          </button>
          {item === c && (
            <div className="timeline">
              {c.steps.map((st, j) => (
                <button
                  key={st.id}
                  aria-current={j === idx ? 'step' : undefined}
                  onClick={() => go(c.id, st.id)}
                >
                  <i className={p.work[c.id + '/' + st.id]?.done ? 'done' : ''}>
                    {p.work[c.id + '/' + st.id]?.done && <Check size={11} strokeWidth={3} />}
                  </i>
                  {st.title}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </>
  )
  const [resetCount, resetUI] = useState(0)
  const reset = () => {
    resetUI((n) => n + 1)
    update({ values: s.initial })
    notify('')
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <div className="brand">
            <Mark />
            拾阶数学
          </div>
          <span className="tag">全国Ⅰ卷·2027</span>
          <div className="actions">
            <a href={homeUrl} className="exp-link">
              课程目录
            </a>
            <button onClick={() => show('progress')}>
              <ChartNoAxesColumn size={19} />
              学习进度
            </button>
            <button aria-label="使用帮助" onClick={() => show('help')}>
              <CircleHelp size={21} />
            </button>
          </div>
        </div>
      </header>
      <div className="wrap layout">
        <aside>
          {nav}
          <div className="saved">
            <HardDrive size={16} />
            {saved ? '进度已保存在本机' : '本机存储不可用'}
          </div>
        </aside>
        <main>
          <button className="mobile menu" onClick={() => show('menu')}>
            <Menu size={18} />
            选择步骤
          </button>
          <div className="title">
            <h1>{c.title}</h1>
            <div className="meter">
              <span>
                第 <b>{idx + 1}</b> / {c.steps.length} 步
              </span>
              <div>
                {c.steps.map((st, i) => (
                  <i key={st.id} className={i === idx || p.work[c.id + '/' + st.id]?.done ? 'on' : ''} />
                ))}
              </div>
            </div>
          </div>
          {missing && <div className="tip">最后一题已完成。还有没做完的步骤，从这里接着学吧。</div>}
          {back && (
            <button className="back" onClick={() => go(c.id, back)}>
              <ArrowLeft size={18} />
              返回原题
            </button>
          )}
          <article key={key}>
            <div className="lesson">
              <h2>
                <span>{String(idx + 1).padStart(2, '0')}</span>
                {s.title}
              </h2>
              <p>
                <Text text={s.body} />
              </p>
              {s.task && (
                <div className="tip">
                  <Lightbulb size={20} />
                  <div>
                    <strong>试一试</strong>
                    {s.task}
                  </div>
                </div>
              )}
              {s.lab && (
                <div className="lab">
                  {s.lab !== 'recognize' && (
                    <button className="reset" onClick={reset} aria-label="重置图形">
                      <RotateCcw size={15} />
                      重置
                    </button>
                  )}
                  {s.lab === 'venn' || s.lab === 'union' ? (
                    <Venn
                      key={resetCount}
                      values={values}
                      change={(v) => {
                        update({ values: v })
                        notify('')
                      }}
                      mode={s.lab}
                      placements={s.placements}
                      success={s.success}
                      ready={ready}
                    />
                  ) : (
                    <Suspense fallback={<p>正在准备坐标系…</p>}>
                      <Graph kind={s.lab} v={values} change={(values) => update({ values })} />
                    </Suspense>
                  )}
                </div>
              )}
              {s.derivation && (
                <section className="derive">
                  {s.derivation.slice(0, w.revealed || 1).map(([hint, f], i) => (
                    <div key={i}>
                      <span>{i + 1}</span>
                      <div>
                        <Text text={hint} />
                        <Formula value={f} />
                      </div>
                    </div>
                  ))}
                  {(w.revealed || 1) < s.derivation.length && (
                    <button
                      className="outline"
                      onClick={() => {
                        update({ revealed: (w.revealed || 1) + 1 })
                        notify('')
                      }}
                    >
                      继续推导 <ChevronDown size={17} />
                    </button>
                  )}
                </section>
              )}
              {s.quiz && (!s.derivation || (w.revealed || 1) >= s.derivation.length) && (
                <QuizBox
                  quiz={s.quiz}
                  independent={!!s.independent}
                  w={w}
                  update={(x) => {
                    update(x)
                    notify('')
                  }}
                  review={() => go(c.id, s.quiz!.check.review, s.id)}
                />
              )}

              {note && !ready && (
                <p className="feedback" role="alert">
                  {note}
                </p>
              )}
            </div>
            <footer>
              <button className="prev" disabled={!idx} onClick={() => go(c.id, c.steps[idx - 1].id)}>
                <ChevronLeft size={18} />
                上一步
              </button>
              <button className="primary next" onClick={next}>
                {last ? '完成本课' : '下一步'}
                <ArrowRight size={19} />
              </button>
            </footer>
          </article>
          {!saved && <p role="alert">浏览器存储不可用，关闭后进度可能丢失。</p>}
        </main>
      </div>
      <dialog
        ref={modal}
        onCancel={() => show('')}
        onClick={(e) => {
          if (e.target === modal.current) show('')
        }}
        className={dialog === 'menu' ? 'drawer' : ''}
      >
        <div>
          {dialog === 'menu' ? (
            nav
          ) : (
            <>
              <button className="close" aria-label="关闭" onClick={() => show('')}>
                <X size={21} />
              </button>
              {dialog === 'help' ? (
                <>
                  <h2>使用帮助</h2>
                  <p>
                    打开课程目录，随时切换课程或回到某一步。拖不准数字时，先点数字再点目标区域。曲线上的点也可以用滑块控制。
                  </p>
                  <p>答错后可做一个小检查，回看讲解后点“返回原题”。独立练习不提供提示。</p>
                  <p>进度只保存在当前设备的这个浏览器和网址中。</p>
                  {document.querySelector('meta[name="shijie-local-server"]') && (
                    <a className="outline" href="/phone" target="_blank" rel="noreferrer">
                      <Smartphone size={18} />
                      手机访问二维码
                    </a>
                  )}
                </>
              ) : (
                <>
                  <h2>
                    {dialog === 'finish' ? (
                      <>
                        <CheckCircle2 color="#17755b" /> 本课已完成
                      </>
                    ) : (
                      '学习进度'
                    )}
                  </h2>
                  {courses.map((x, i) => (
                    <button
                      className="record"
                      key={x.id}
                      onClick={() =>
                        go(
                          x.id,
                          x.steps.find((y) => !p.work[x.id + '/' + y.id]?.done)?.id || x.steps[0].id,
                        )
                      }
                    >
                      <CourseIcon n={i} />
                      {x.title}
                      <small>
                        {total(x.id)} / {x.steps.length} 步
                      </small>
                      <ChevronRight size={16} />
                    </button>
                  ))}
                  <p>完成每步任务后，点“下一步”或“完成本课”记录进度。跳过的步骤可以随时补做。</p>
                </>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  )
}

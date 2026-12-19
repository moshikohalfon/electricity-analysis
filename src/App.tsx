import { useEffect, useMemo, useState } from 'react'
import { RANGES, rangeWindow, slice, summarize, toHourList, type RangeKey } from './lib/analytics'
import { evaluatePlans, type Plan } from './lib/plans'
import { ParseError, parseFile } from './lib/parse'
import { applyDocumentLang, setLang, t, type Lang } from './lib/i18n'
import { demoHours } from './lib/demo'
import { clearData, loadData, loadSettings, mergeImport, saveSettings, type DataState, type Settings } from './lib/store'
import { fmtDay } from './lib/dates'
import { Segmented } from './components/ui'
import { Bolt, Chart, Folder, Grid, Home, Tag } from './components/Icons'
import { Overview } from './components/Overview'
import { Trends } from './components/Trends'
import { Patterns } from './components/Patterns'
import { Plans } from './components/Plans'
import { DataTab, HowTo, ImportBox } from './components/DataTab'

type Tab = 'overview' | 'trends' | 'patterns' | 'plans' | 'data'
const TABS: { key: Tab; icon: typeof Home }[] = [
  { key: 'overview', icon: Home },
  { key: 'trends', icon: Chart },
  { key: 'patterns', icon: Grid },
  { key: 'plans', icon: Tag },
  { key: 'data', icon: Folder },
]

export default function App() {
  const [data, setData] = useState<DataState | null>(null)
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [tab, setTab] = useState<Tab>('overview')
  const [range, setRange] = useState<RangeKey>('30d')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null)

  // Set the UI language before any child renders; helpers in lib/ read it via t()
  setLang(settings.lang)
  const T = t()
  useEffect(() => { applyDocumentLang(settings.lang); document.title = t().appTitle }, [settings.lang])
  const changeLang = (lang: Lang) => setSettings((s) => ({ ...s, lang, langChosen: true }))

  useEffect(() => { loadData().then(setData) }, [])
  useEffect(() => { saveSettings(settings) }, [settings])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), toast.err ? 6000 : 3500)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [tab])

  const all = useMemo(() => (data ? toHourList(data.hours) : []), [data])
  const win = useMemo(() => rangeWindow(all, range), [all, range])
  const current = useMemo(() => (win ? slice(all, win.start, win.end) : []), [all, win])
  const summary = useMemo(() => summarize(current), [current])
  const prevTotal = useMemo(() => {
    if (!win || win.prevStart == null || win.prevEnd == null) return null
    const prev = slice(all, win.prevStart, win.prevEnd)
    return prev.length ? prev.reduce((s, h) => s + h.kwh, 0) : null
  }, [all, win])
  const planResults = useMemo(() => evaluatePlans(current, settings.price, settings.plans), [current, settings])

  async function importFile(file: File) {
    if (!data) return
    setBusy(true)
    try {
      const r = await parseFile(file)
      const hadDemo = data.imports.some((i) => i.source === 'demo')
      const next = await mergeImport(data, r.hours, r.exportHours, {
        id: crypto.randomUUID?.() ?? String(Date.now()),
        name: file.name, at: Date.now(), readings: r.readings, first: r.first!, last: r.last!, source: 'file', meter: r.meter,
      }, hadDemo)
      setData(next)
      setToast({ msg: t().imported(r.readings.toLocaleString('en-US'), r.first!, r.last!) })
      setTab('overview')
    } catch (e) {
      const msg = e instanceof ParseError && e.code ? t().errors[e.code] : e instanceof Error ? e.message : t().readError
      setToast({ msg, err: true })
    } finally {
      setBusy(false)
    }
  }

  async function loadDemo() {
    if (!data) return
    const hours = demoHours()
    const keys = Object.keys(hours).sort()
    const next = await mergeImport(data, hours, {}, {
      id: 'demo', name: 'Sample household (1 year)', at: Date.now(), readings: keys.length,
      first: keys[0].slice(0, 10), last: keys[keys.length - 1].slice(0, 10), source: 'demo',
    }, true)
    setData(next)
    setTab('overview')
    setToast({ msg: t().sampleLoaded })
  }

  async function clear() {
    if (!confirm(t().confirmClear)) return
    setData(await clearData())
    setToast({ msg: t().cleared })
  }

  const updatePlan = (p: Plan) => setSettings((s) => ({ ...s, plans: s.plans.map((x) => (x.id === p.id ? p : x)) }))

  if (!data) return <div className="app" />

  const empty = all.length === 0
  const isDemo = data.imports.some((i) => i.source === 'demo')
  const showRange = !empty && tab !== 'data'

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>{tab === 'overview' ? T.appTitle : T.tabs[tab]}</h1>
          <div className="sub">
            {empty ? T.subtitleEmpty
              : win ? `${fmtDay(win.start, true)} – ${fmtDay(win.end, true)}${isDemo ? T.sampleSuffix : ''}` : ''}
          </div>
        </div>
        <div className="top-actions">
          <button className="lang-btn" onClick={() => changeLang(settings.lang === 'he' ? 'en' : 'he')} aria-label={T.switchLangAria}>
            {T.switchLang}
          </button>
          <div className="logo"><Bolt width={20} height={20} /></div>
        </div>
      </header>

      {showRange && (
        <div className="sticky-range">
          <Segmented value={range} onChange={setRange} options={RANGES.map((r) => ({ key: r.key, label: T.ranges[r.key] }))} />
        </div>
      )}

      {empty && tab !== 'data' ? (
        <div className="stack fade">
          <div className="card welcome">
            <div className="orb"><Bolt width={38} height={38} /></div>
            <h2>{T.welcomeTitle}</h2>
            <p>{T.welcomeBody}</p>
            <div className="actions">
              <ImportBox busy={busy} onFile={importFile} />
              <button className="btn ghost block" onClick={loadDemo}>{T.exploreSample}</button>
            </div>
          </div>
          <div className="card"><h3 style={{ marginBottom: 12 }}>{T.howToTitle}</h3><HowTo /></div>
        </div>
      ) : (
        <main key={tab}>
          {tab === 'overview' && win && (
            <Overview hours={current} win={win} summary={summary} prevTotal={prevTotal} price={settings.price}
              rangeLabel={range !== 'all' && win.days < (RANGES.find((r) => r.key === range)!.days ?? 0) ? T.allDays(win.days) : T.rangeLong[range]} plans={planResults} onPlans={() => setTab('plans')} />
          )}
          {tab === 'trends' && <Trends hours={current} range={range} price={settings.price} />}
          {tab === 'patterns' && <Patterns hours={current} />}
          {tab === 'plans' && <Plans results={planResults} days={summary.days} price={settings.price} onChange={updatePlan} />}
          {tab === 'data' && (
            <DataTab imports={data.imports} hourCount={all.length} price={settings.price} busy={busy}
              onFile={importFile} onDemo={loadDemo} lang={settings.lang} onLang={changeLang} onPrice={(price) => setSettings((s) => ({ ...s, price }))} onClear={clear} />
          )}
        </main>
      )}

      <nav className="nav">
        {TABS.map(({ key, icon: Icon }) => (
          <button key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)} aria-label={T.tabs[key]}>
            <Icon width={21} height={21} />
            {T.tabs[key]}
          </button>
        ))}
      </nav>

      {toast && <div className={`toast ${toast.err ? 'err' : ''}`} role="status">{toast.err ? '⚠️' : '✅'} {toast.msg}</div>}
    </div>
  )
}

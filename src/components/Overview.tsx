import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { Hour, Summary, Window } from '../lib/analytics'
import { dailyTotals } from '../lib/analytics'
import { fmtDay } from '../lib/dates'
import { fmtHour, fmtIls, fmtKwh, fmtPct } from '../lib/format'
import { planText, type PlanResult } from '../lib/plans'
import { ltr, t } from '../lib/i18n'
import { Card, Tile, Tip } from './ui'
import { ArrowRight, Clock, Moon, Plug, Calendar } from './Icons'

interface Props {
  hours: Hour[]
  win: Window
  summary: Summary
  prevTotal: number | null
  price: number
  rangeLabel: string
  plans: PlanResult[]
  onPlans: () => void
}

export function Overview({ hours, win, summary: s, prevTotal, price, rangeLabel, plans, onPlans }: Props) {
  const daily = dailyTotals(hours)
  const series: { day: number; kwh: number }[] = []
  for (let d = win.start; d <= win.end; d++) series.push({ day: d, kwh: daily.get(d) ?? 0 })
  const change = prevTotal ? (s.total - prevTotal) / prevTotal : null
  const yearFactor = 365 / Math.max(1, s.days)
  const best = plans[0]
  const bestSavingYear = best ? best.savings * yearFactor : 0
  const alwaysOnKwhYear = (s.baseLoadW / 1000) * 8760
  const T = t()

  const insights: { icon: string; color: string; title: string; body: string }[] = []
  if (s.baseLoadW > 0)
    insights.push({
      icon: '🔌', color: '#8b5cf6',
      title: T.alwaysOnTitle(Math.round(s.baseLoadW)),
      body: T.alwaysOnBody(fmtKwh(alwaysOnKwhYear), fmtIls(alwaysOnKwhYear * price), fmtIls(0.05 * 8760 * price)),
    })
  insights.push({
    icon: '⏰', color: '#f59e0b',
    title: T.peakTitle(fmtHour(s.peakHour)),
    body: T.peakBody(fmtKwh(s.peakHourAvg)),
  })
  if (s.workdayAvg && s.weekendAvg) {
    const diff = (s.weekendAvg - s.workdayAvg) / s.workdayAvg
    insights.push({
      icon: '📅', color: '#06b6d4',
      title: diff > 0 ? T.weekendMore(fmtPct(diff)) : T.weekdayMore(fmtPct(-diff)),
      body: T.weekBody(fmtKwh(s.workdayAvg), fmtKwh(s.weekendAvg)),
    })
  }
  if (s.maxDay)
    insights.push({
      icon: '🔥', color: '#f43f5e',
      title: T.heaviestTitle(fmtDay(s.maxDay.day, true)),
      body: T.heaviestBody(fmtKwh(s.maxDay.kwh), (s.maxDay.kwh / s.dailyAvg).toFixed(1)),
    })

  return (
    <div className="stack fade">
      <div className="hero">
        <div className="label">{T.consumption} · {rangeLabel}</div>
        <div className="big">{fmtKwh(s.total)}<small>{T.kwh}</small></div>
        <div className="row">
          <span className="pill">≈ {fmtIls(s.total * price)}</span>
          {change != null && (
            <span className="pill">{T.vsPrevious(change > 0 ? '↑' : '↓', fmtPct(Math.abs(change)))}</span>
          )}
          <span className="pill">{fmtDay(win.start)} – {fmtDay(win.end)}</span>
        </div>
        <div className="spark" dir="ltr">
          <ResponsiveContainer>
            <AreaChart data={series} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity={0.45} />
                  <stop offset="1" stopColor="#fff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Tooltip
                cursor={{ stroke: 'rgba(255,255,255,.5)' }}
                content={<Tip fmtLabel={(i) => fmtDay(series[+i]?.day ?? 0, true)} rows={(p) => `${fmtKwh(p.value)} ${T.kwh}`} />}
              />
              <Area type="monotone" dataKey="kwh" stroke="#fff" strokeWidth={2} fill="url(#sparkFill)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="tiles">
        <Tile icon={<Calendar width={17} height={17} />} color="#6d4aff" label={T.dailyAvg} value={fmtKwh(s.dailyAvg)} unit={T.kwh} sub={T.perDay(fmtIls(s.dailyAvg * price))} />
        <Tile icon={<Plug width={17} height={17} />} color="#8b5cf6" label={T.alwaysOn} value={String(Math.round(s.baseLoadW))} unit={T.watt} sub={T.perYear(fmtIls(alwaysOnKwhYear * price))} />
        <Tile icon={<Clock width={17} height={17} />} color="#f59e0b" label={T.peakHour} value={fmtHour(s.peakHour)} sub={T.kwhAvg(fmtKwh(s.peakHourAvg))} />
        <Tile icon={<Moon width={17} height={17} />} color="#06b6d4" label={T.nightShare} value={fmtPct(s.nightShare)} sub={ltr('23:00 – 07:00')} />
      </div>

      {best && best.savings > 0 && (
        <button className="card cta" onClick={onPlans}>
          <div className="insight-dot" style={{ fontSize: 26 }}>💡</div>
          <div>
            <div style={{ fontWeight: 650 }}>{T.fitsBest(planText(best.plan).name)}</div>
            <div style={{ color: 'var(--muted)', fontSize: 13.5, marginTop: 2 }}>
              {T.couldSave[0]}<b style={{ color: 'var(--good)' }}>{fmtIls(bestSavingYear)}</b>{T.couldSave[1]}
            </div>
          </div>
          <ArrowRight className="arrow" />
        </button>
      )}

      <Card title={T.insights}>
        {insights.map((i) => (
          <div className="insight" key={i.title}>
            <div className="dot" style={{ background: `color-mix(in srgb, ${i.color} 15%, transparent)` }}>{i.icon}</div>
            <div>
              <div className="i-title"><b>{i.title}</b></div>
              <p>{i.body}</p>
            </div>
          </div>
        ))}
      </Card>
    </div>
  )
}

import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { Hour, Summary, Window } from '../lib/analytics'
import { dailyTotals } from '../lib/analytics'
import { fmtDay } from '../lib/dates'
import { fmtHour, fmtIls, fmtKwh, fmtPct } from '../lib/format'
import type { PlanResult } from '../lib/plans'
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

  const insights: { icon: string; color: string; title: string; body: string }[] = []
  if (s.baseLoadW > 0)
    insights.push({
      icon: '🔌', color: '#8b5cf6',
      title: `Always-on load ≈ ${Math.round(s.baseLoadW)} W`,
      body: `Devices that never sleep (fridge, router, standby) use ~${fmtKwh(alwaysOnKwhYear)} kWh a year — about ${fmtIls(alwaysOnKwhYear * price)}. Every 50 W you cut saves ~${fmtIls(0.05 * 8760 * price)}/yr.`,
    })
  insights.push({
    icon: '⏰', color: '#f59e0b',
    title: `Your peak is around ${fmtHour(s.peakHour)}`,
    body: `On average you use ${fmtKwh(s.peakHourAvg)} kWh in that hour. Shifting laundry, dishwasher or EV charging away from it flattens your curve.`,
  })
  if (s.workdayAvg && s.weekendAvg) {
    const diff = (s.weekendAvg - s.workdayAvg) / s.workdayAvg
    insights.push({
      icon: '📅', color: '#06b6d4',
      title: diff > 0 ? `Weekends use ${fmtPct(diff)} more` : `Weekdays use ${fmtPct(-diff)} more`,
      body: `Sun–Thu average ${fmtKwh(s.workdayAvg)} kWh/day, Fri–Sat ${fmtKwh(s.weekendAvg)} kWh/day.`,
    })
  }
  if (s.maxDay)
    insights.push({
      icon: '🔥', color: '#f43f5e',
      title: `Heaviest day: ${fmtDay(s.maxDay.day, true)}`,
      body: `${fmtKwh(s.maxDay.kwh)} kWh — ${(s.maxDay.kwh / s.dailyAvg).toFixed(1)}× your daily average.`,
    })

  return (
    <div className="stack fade">
      <div className="hero">
        <div className="label">Consumption · {rangeLabel}</div>
        <div className="big">{fmtKwh(s.total)}<small>kWh</small></div>
        <div className="row">
          <span className="pill">≈ {fmtIls(s.total * price)}</span>
          {change != null && (
            <span className="pill">{change > 0 ? '↑' : '↓'} {fmtPct(Math.abs(change))} vs previous</span>
          )}
          <span className="pill">{fmtDay(win.start)} – {fmtDay(win.end)}</span>
        </div>
        <div className="spark">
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
                content={<Tip fmtLabel={(i) => fmtDay(series[+i]?.day ?? 0, true)} rows={(p) => `${fmtKwh(p.value)} kWh`} />}
              />
              <Area type="monotone" dataKey="kwh" stroke="#fff" strokeWidth={2} fill="url(#sparkFill)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="tiles">
        <Tile icon={<Calendar width={17} height={17} />} color="#6d4aff" label="Daily average" value={fmtKwh(s.dailyAvg)} unit="kWh" sub={`${fmtIls(s.dailyAvg * price)} per day`} />
        <Tile icon={<Plug width={17} height={17} />} color="#8b5cf6" label="Always-on" value={String(Math.round(s.baseLoadW))} unit="W" sub={`${fmtIls(alwaysOnKwhYear * price)} / year`} />
        <Tile icon={<Clock width={17} height={17} />} color="#f59e0b" label="Peak hour" value={fmtHour(s.peakHour)} sub={`${fmtKwh(s.peakHourAvg)} kWh avg`} />
        <Tile icon={<Moon width={17} height={17} />} color="#06b6d4" label="Night share" value={fmtPct(s.nightShare)} sub="23:00 – 07:00" />
      </div>

      {best && best.savings > 0 && (
        <button className="card cta" onClick={onPlans}>
          <div className="insight-dot" style={{ fontSize: 26 }}>💡</div>
          <div>
            <div style={{ fontWeight: 650 }}>“{best.plan.name}” fits you best</div>
            <div style={{ color: 'var(--muted)', fontSize: 13.5, marginTop: 2 }}>
              Could save about <b style={{ color: 'var(--good)' }}>{fmtIls(bestSavingYear)}</b> a year
            </div>
          </div>
          <ArrowRight className="arrow" />
        </button>
      )}

      <Card title="Insights">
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

import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { bucketize, type Grain, type Hour, type RangeKey } from '../lib/analytics'
import { fmtDay, fmtMonth, isoFromDay } from '../lib/dates'
import { fmtIls, fmtKwh } from '../lib/format'
import { Card, Segmented, Tip } from './ui'

const defaultGrain = (r: RangeKey): Grain => (r === '7d' || r === '30d' ? 'day' : r === '90d' ? 'week' : 'month')

export function Trends({ hours, range, price }: { hours: Hour[]; range: RangeKey; price: number }) {
  const [grain, setGrain] = useState<Grain | null>(null)
  const [unit, setUnit] = useState<'kwh' | 'ils'>('kwh')
  const g = grain ?? defaultGrain(range)
  const buckets = bucketize(hours, g)
  const mult = unit === 'ils' ? price : 1
  const data = buckets.map((b) => ({ ...b, v: b.kwh * mult, avg: (b.kwh / b.days) * mult }))
  const label = (b: (typeof data)[number], long = false) =>
    g === 'month' ? fmtMonth(b.key, true) : g === 'week' ? `${long ? 'Week of ' : ''}${fmtDay(b.start, long)}` : fmtDay(b.start, long)
  const fmt = (v: number) => (unit === 'ils' ? fmtIls(v) : `${fmtKwh(v)} kWh`)

  const vals = data.map((d) => d.v)
  const max = Math.max(...vals)
  const min = Math.min(...vals)
  const avg = vals.reduce((a, b) => a + b, 0) / (vals.length || 1)
  const maxIdx = vals.indexOf(max)

  // Month-over-month table (whole data set, latest first)
  const months = bucketize(hours, 'month').slice(-12).reverse()

  return (
    <div className="stack fade">
      <Card>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <div style={{ flex: 3 }}>
            <Segmented value={g} onChange={setGrain} options={[{ key: 'day', label: 'Day' }, { key: 'week', label: 'Week' }, { key: 'month', label: 'Month' }]} />
          </div>
          <div style={{ flex: 2 }}>
            <Segmented value={unit} onChange={setUnit} options={[{ key: 'kwh', label: 'kWh' }, { key: 'ils', label: '₪' }]} />
          </div>
        </div>
        <div className="chart tall">
          <ResponsiveContainer>
            <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#7c5cff" />
                  <stop offset="1" stopColor="#3b82f6" />
                </linearGradient>
                <linearGradient id="barPeak" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f59e0b" />
                  <stop offset="1" stopColor="#f43f5e" />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="key" tickLine={false} axisLine={false} minTickGap={18} tickFormatter={(k) => { const b = data.find((d) => d.key === k); return b ? label(b) : '' }} />
              <YAxis width={44} tickLine={false} axisLine={false} tickFormatter={(v) => (unit === 'ils' ? `₪${Math.round(v)}` : String(Math.round(v)))} />
              <Tooltip
                content={<Tip fmtLabel={(k) => { const b = data.find((d) => d.key === k); return b ? label(b, true) : '' }} rows={(p) => fmt(p.value)} />}
              />
              <Bar dataKey="v" radius={[6, 6, 2, 2]} maxBarSize={28}>
                {data.map((_, i) => <Cell key={i} fill={i === maxIdx ? 'url(#barPeak)' : 'url(#barFill)'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mini-stats">
          <div><span>Average</span><b>{fmt(avg)}</b></div>
          <div><span>Highest</span><b>{fmt(max)}</b></div>
          <div><span>Lowest</span><b>{fmt(min)}</b></div>
        </div>
      </Card>

      {months.length > 1 && (
        <Card title="Month by month" hint="Totals and daily average for each month in your data">
          {months.map((m, i) => {
            const prev = months[i + 1]
            const ch = prev ? (m.kwh / m.days - prev.kwh / prev.days) / (prev.kwh / prev.days) : null
            return (
              <div className="list-row" key={m.key}>
                <div>
                  <div style={{ fontWeight: 600 }}>{fmtMonth(m.key)}</div>
                  <div className="muted">{fmtKwh(m.kwh / m.days)} kWh/day · {m.days} days{isoFromDay(m.start).slice(0, 7) === m.key ? '' : ''}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 650 }}>{fmtKwh(m.kwh)} kWh</div>
                  <div className="muted">
                    {fmtIls(m.kwh * price)}
                    {ch != null && <span className={ch > 0 ? 'up' : 'down'}> · {ch > 0 ? '↑' : '↓'}{Math.abs(ch * 100).toFixed(0)}%</span>}
                  </div>
                </div>
              </div>
            )
          })}
        </Card>
      )}
    </div>
  )
}

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { heatmap, hourlyProfile, type Hour } from '../lib/analytics'
import { DOW_SHORT } from '../lib/dates'
import { fmtHour, fmtKwh } from '../lib/format'
import { Card, Tip } from './ui'

export function Patterns({ hours }: { hours: Hour[] }) {
  const profile = hourlyProfile(hours)
  const grid = heatmap(hours)
  const max = Math.max(...grid.flat(), 0.0001)

  return (
    <div className="stack fade">
      <Card title="Your typical day" hint="Average kWh for each hour of the day">
        <div className="chart">
          <ResponsiveContainer>
            <AreaChart data={profile} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="wdFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#7c5cff" stopOpacity={0.35} />
                  <stop offset="1" stopColor="#7c5cff" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="weFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#06b6d4" stopOpacity={0.3} />
                  <stop offset="1" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="hour" tickLine={false} axisLine={false} ticks={[0, 6, 12, 18, 23]} tickFormatter={fmtHour} />
              <YAxis width={40} tickLine={false} axisLine={false} tickFormatter={(v) => v.toFixed(1)} />
              <Tooltip content={<Tip fmtLabel={(h) => fmtHour(+h)} rows={(p) => `${p.dataKey === 'workday' ? 'Sun–Thu' : 'Fri–Sat'}: ${fmtKwh(p.value)} kWh`} />} />
              <Area type="monotone" dataKey="workday" stroke="#7c5cff" strokeWidth={2.5} fill="url(#wdFill)" />
              <Area type="monotone" dataKey="weekend" stroke="#06b6d4" strokeWidth={2.5} fill="url(#weFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="legend">
          <span><i style={{ background: '#7c5cff' }} />Sun–Thu</span>
          <span><i style={{ background: '#06b6d4' }} />Fri–Sat</span>
        </div>
      </Card>

      <Card title="Weekly heatmap" hint="When during the week you use the most power">
        <div className="heat">
          <span />
          {Array.from({ length: 24 }, (_, h) => <span key={h} className="cl">{h % 6 === 0 ? h : ''}</span>)}
          {grid.map((row, d) => (
            <Row key={d} label={DOW_SHORT[d]} row={row} max={max} />
          ))}
        </div>
        <div className="heat-scale">
          <span>Low</span>
          <span className="bar" style={{ background: 'linear-gradient(90deg, var(--heat-0), #7c5cff, #f59e0b, #f43f5e)' }} />
          <span>High</span>
        </div>
      </Card>
    </div>
  )
}

function Row({ label, row, max }: { label: string; row: number[]; max: number }) {
  return (
    <>
      <span className="rl">{label}</span>
      {row.map((v, h) => {
        const t = v / max
        return <span key={h} className="cell" title={`${label} ${fmtHour(h)} · ${fmtKwh(v)} kWh`} style={{ background: heatColor(t) }} />
      })}
    </>
  )
}

function heatColor(t: number): string {
  if (t < 0.5) return `color-mix(in srgb, #7c5cff ${Math.round(t * 2 * 100)}%, var(--heat-0))`
  if (t < 0.8) return `color-mix(in srgb, #f59e0b ${Math.round(((t - 0.5) / 0.3) * 100)}%, #7c5cff)`
  return `color-mix(in srgb, #f43f5e ${Math.round(((t - 0.8) / 0.2) * 100)}%, #f59e0b)`
}

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { heatmap, hourlyProfile, type Hour } from '../lib/analytics'
import { dowShort } from '../lib/dates'
import { t } from '../lib/i18n'
import { fmtHour, fmtKwh } from '../lib/format'
import { Card, Tip } from './ui'

export function Patterns({ hours }: { hours: Hour[] }) {
  const profile = hourlyProfile(hours)
  const grid = heatmap(hours)
  const max = Math.max(...grid.flat(), 0.0001)
  const T = t()
  const days = dowShort()

  return (
    <div className="stack fade">
      <Card title={T.typicalDay} hint={T.typicalDayHint}>
        <div className="chart" dir="ltr">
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
              <Tooltip content={<Tip fmtLabel={(h) => fmtHour(+h)} rows={(p) => `${p.dataKey === 'workday' ? T.sunThu : T.friSat}: ${fmtKwh(p.value)} ${T.kwh}`} />} />
              <Area type="monotone" dataKey="workday" stroke="#7c5cff" strokeWidth={2.5} fill="url(#wdFill)" />
              <Area type="monotone" dataKey="weekend" stroke="#06b6d4" strokeWidth={2.5} fill="url(#weFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="legend">
          <span><i style={{ background: '#7c5cff' }} />{T.sunThu}</span>
          <span><i style={{ background: '#06b6d4' }} />{T.friSat}</span>
        </div>
      </Card>

      <Card title={T.heatmap} hint={T.heatmapHint}>
        <div className="heat" dir="ltr">
          <span />
          {Array.from({ length: 24 }, (_, h) => <span key={h} className="cl">{h % 6 === 0 ? h : ''}</span>)}
          {grid.map((row, d) => (
            <Row key={d} label={days[d]} row={row} max={max} />
          ))}
        </div>
        <div className="heat-scale" dir="ltr">
          <span>{T.low}</span>
          <span className="bar" style={{ background: 'linear-gradient(90deg, var(--heat-0), #7c5cff, #f59e0b, #f43f5e)' }} />
          <span>{T.high}</span>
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
        const share = v / max
        return <span key={h} className="cell" title={`${label} ${fmtHour(h)} · ${fmtKwh(v)} ${t().kwh}`} style={{ background: heatColor(share) }} />
      })}
    </>
  )
}

function heatColor(t: number): string {
  if (t < 0.5) return `color-mix(in srgb, #7c5cff ${Math.round(t * 2 * 100)}%, var(--heat-0))`
  if (t < 0.8) return `color-mix(in srgb, #f59e0b ${Math.round(((t - 0.5) / 0.3) * 100)}%, #7c5cff)`
  return `color-mix(in srgb, #f43f5e ${Math.round(((t - 0.8) / 0.2) * 100)}%, #f59e0b)`
}

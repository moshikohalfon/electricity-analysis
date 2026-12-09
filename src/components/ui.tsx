import type { ReactNode } from 'react'

export function Segmented<T extends string>({ value, options, onChange }: {
  value: T
  options: { key: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o.key} role="tab" aria-selected={o.key === value} className={o.key === value ? 'on' : ''} onClick={() => onChange(o.key)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Card({ title, hint, children, className = '' }: { title?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && <h3>{title}</h3>}
      {hint && <p className="hint">{hint}</p>}
      {children}
    </section>
  )
}

export function Tile({ icon, color, label, value, unit, sub }: {
  icon: ReactNode; color: string; label: string; value: string; unit?: string; sub?: string
}) {
  return (
    <div className="card tile">
      <div className="t-icon" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}>{icon}</div>
      <div className="t-label">{label}</div>
      <div className="t-value">{value}{unit && <small>{unit}</small>}</div>
      {sub && <div className="t-sub">{sub}</div>}
    </div>
  )
}

/** Recharts custom tooltip */
export function Tip({ active, payload, label, fmtLabel, rows }: {
  active?: boolean
  payload?: { value: number; name: string; color?: string; dataKey?: string }[]
  label?: string | number
  fmtLabel?: (l: string | number) => string
  rows: (p: { value: number; name: string; dataKey?: string }) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="tip">
      <div className="tip-t">{fmtLabel && label != null ? fmtLabel(label) : label}</div>
      {payload.map((p, i) => (
        <div key={i}>{rows(p)}</div>
      ))}
    </div>
  )
}

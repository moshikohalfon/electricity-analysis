export const fmtKwh = (v: number) =>
  v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)

export const fmtIls = (v: number) =>
  '₪' + (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2))

export const fmtPct = (v: number, digits = 0) => `${(v * 100).toFixed(digits)}%`

export const fmtHour = (h: number) => `${String(h % 24).padStart(2, '0')}:00`

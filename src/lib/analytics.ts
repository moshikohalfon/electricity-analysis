import type { HourMap } from './parse'
import { dayFromIso, dow, isWorkday, monthKey } from './dates'

export interface Hour { day: number; hour: number; kwh: number }

export function toHourList(map: HourMap): Hour[] {
  const out: Hour[] = []
  for (const key in map) out.push({ day: dayFromIso(key), hour: +key.slice(11, 13), kwh: map[key] })
  out.sort((a, b) => a.day - b.day || a.hour - b.hour)
  return out
}

export type RangeKey = '7d' | '30d' | '90d' | '1y' | 'all'
export const RANGES: { key: RangeKey; label: string; days: number | null }[] = [
  { key: '7d', label: '7D', days: 7 },
  { key: '30d', label: '30D', days: 30 },
  { key: '90d', label: '3M', days: 90 },
  { key: '1y', label: '1Y', days: 365 },
  { key: 'all', label: 'All', days: null },
]

export interface Window { start: number; end: number; prevStart: number | null; prevEnd: number | null; days: number }

/** Ranges are anchored to the last day in the data, not today — imports are usually a few days old. */
export function rangeWindow(hours: Hour[], key: RangeKey): Window | null {
  if (!hours.length) return null
  const first = hours[0].day
  const end = hours[hours.length - 1].day
  const n = RANGES.find((r) => r.key === key)!.days
  const start = n == null ? first : Math.max(first, end - n + 1)
  const days = end - start + 1
  const prevEnd = start - 1
  const prevStart = prevEnd - days + 1
  const hasPrev = n != null && prevStart >= first
  return { start, end, days, prevStart: hasPrev ? prevStart : null, prevEnd: hasPrev ? prevEnd : null }
}

export function slice(hours: Hour[], start: number, end: number): Hour[] {
  return hours.filter((h) => h.day >= start && h.day <= end)
}

export function dailyTotals(hours: Hour[]): Map<number, number> {
  const m = new Map<number, number>()
  for (const h of hours) m.set(h.day, (m.get(h.day) ?? 0) + h.kwh)
  return m
}

const median = (xs: number[]) => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export interface Summary {
  total: number
  days: number
  dailyAvg: number
  peakHour: number
  peakHourAvg: number
  nightShare: number // 23:00–07:00
  baseLoadW: number // typical always-on power
  maxDay: { day: number; kwh: number } | null
  workdayAvg: number
  weekendAvg: number
}

export function summarize(hours: Hour[]): Summary {
  const daily = dailyTotals(hours)
  const total = hours.reduce((s, h) => s + h.kwh, 0)
  const days = daily.size || 1
  const byHour = Array.from({ length: 24 }, () => 0)
  let night = 0
  for (const h of hours) {
    byHour[h.hour] += h.kwh
    if (h.hour >= 23 || h.hour < 7) night += h.kwh
  }
  const peakHour = byHour.indexOf(Math.max(...byHour))

  // Always-on load: per day, the lowest hourly reading; median across days (kWh in 1h == average kW)
  const minPerDay = new Map<number, { min: number; n: number }>()
  for (const h of hours) {
    const cur = minPerDay.get(h.day)
    if (!cur) minPerDay.set(h.day, { min: h.kwh, n: 1 })
    else { cur.min = Math.min(cur.min, h.kwh); cur.n++ }
  }
  const mins = [...minPerDay.values()].filter((v) => v.n >= 20).map((v) => v.min)

  let maxDay: Summary['maxDay'] = null
  const wd: number[] = [], we: number[] = []
  for (const [day, kwh] of daily) {
    if (!maxDay || kwh > maxDay.kwh) maxDay = { day, kwh }
    ;(isWorkday(day) ? wd : we).push(kwh)
  }
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

  return {
    total,
    days: daily.size,
    dailyAvg: total / days,
    peakHour,
    peakHourAvg: byHour[peakHour] / days,
    nightShare: total ? night / total : 0,
    baseLoadW: median(mins) * 1000,
    maxDay,
    workdayAvg: avg(wd),
    weekendAvg: avg(we),
  }
}

export type Grain = 'day' | 'week' | 'month'

export interface Bucket { key: string; start: number; kwh: number; days: number }

export function bucketize(hours: Hour[], grain: Grain): Bucket[] {
  const m = new Map<string, Bucket>()
  const daily = dailyTotals(hours)
  for (const [day, kwh] of daily) {
    const start = grain === 'day' ? day : grain === 'week' ? day - dow(day) : -1
    const key = grain === 'month' ? monthKey(day) : String(start)
    const b = m.get(key)
    if (b) { b.kwh += kwh; b.days++ }
    else m.set(key, { key, start: grain === 'month' ? day : start, kwh, days: 1 })
  }
  return [...m.values()].sort((a, b) => a.start - b.start)
}

/** Average kWh for each hour of the day, split into Sun–Thu vs Fri–Sat. */
export function hourlyProfile(hours: Hour[]) {
  const acc = Array.from({ length: 24 }, () => ({ wd: 0, wdn: 0, we: 0, wen: 0 }))
  for (const h of hours) {
    const a = acc[h.hour]
    if (isWorkday(h.day)) { a.wd += h.kwh; a.wdn++ } else { a.we += h.kwh; a.wen++ }
  }
  return acc.map((a, hour) => ({
    hour,
    workday: a.wdn ? a.wd / a.wdn : 0,
    weekend: a.wen ? a.we / a.wen : 0,
  }))
}

/** 7×24 grid of average kWh (rows: Sun..Sat). */
export function heatmap(hours: Hour[]): number[][] {
  const sum = Array.from({ length: 7 }, () => Array(24).fill(0) as number[])
  const cnt = Array.from({ length: 7 }, () => Array(24).fill(0) as number[])
  for (const h of hours) {
    const d = dow(h.day)
    sum[d][h.hour] += h.kwh
    cnt[d][h.hour]++
  }
  return sum.map((row, d) => row.map((v, h) => (cnt[d][h] ? v / cnt[d][h] : 0)))
}

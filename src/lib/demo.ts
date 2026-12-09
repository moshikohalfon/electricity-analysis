// Realistic synthetic data (one year, hourly) so the app can be explored before importing a real file.
import type { HourMap } from './parse'
import { dayFromYmd, dow, isoFromDay } from './dates'

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

export function demoHours(endIso = new Date().toISOString().slice(0, 10)): HourMap {
  const r = rng(42)
  const end = dayFromYmd(+endIso.slice(0, 4), +endIso.slice(5, 7), +endIso.slice(8, 10)) - 2
  const out: HourMap = {}
  for (let day = end - 364; day <= end; day++) {
    const month = +isoFromDay(day).slice(5, 7)
    const weekend = dow(day) >= 5
    const summer = month >= 6 && month <= 9 ? (month === 7 || month === 8 ? 1 : 0.6) : 0
    const winter = month === 12 || month <= 2 ? 1 : month === 3 || month === 11 ? 0.4 : 0
    const dayMood = 0.85 + r() * 0.3
    for (let h = 0; h < 24; h++) {
      let kw = 0.16 + r() * 0.04 // fridge, router, standby
      if (h >= 6 && h <= 8) kw += 0.35 + (weekend ? -0.15 : 0.1) // morning: kettle, boiler
      if (h >= 9 && h <= 16) kw += weekend ? 0.45 : 0.12
      if (h >= 17 && h <= 22) kw += 0.55 + (h >= 19 && h <= 21 ? 0.35 : 0) // cooking, laundry, TV
      if (summer && h >= 13 && h <= 23) kw += summer * (0.8 + r() * 0.9) * (weekend || h >= 17 ? 1 : 0.5) // AC
      if (summer && (h >= 23 || h <= 5)) kw += summer * 0.45 // bedroom AC at night
      if (winter && (h >= 17 || h <= 7)) kw += winter * (0.5 + r() * 0.7) // heating
      if (r() < 0.04) kw += 1.2 + r() * 1.5 // oven / dryer spikes
      out[`${isoFromDay(day)}T${String(h).padStart(2, '0')}`] = +(kw * dayMood).toFixed(3)
    }
  }
  return out
}

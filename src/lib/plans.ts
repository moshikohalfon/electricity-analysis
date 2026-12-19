// Discount plans offered by private electricity suppliers in Israel.
// Discounts are off the IEC regulated kWh price. Typical market offers (2025–2026):
// a flat 6–7% discount, 15% on Sun–Thu 07:00–17:00 ("work from home"), 20% on Sun–Thu 23:00–07:00 ("night").
// Suppliers change these often, so every plan is editable in the app.
import type { Hour } from './analytics'
import { dow } from './dates'
import { ltr, t } from './i18n'

export interface Plan {
  id: string
  name: string
  note: string
  discount: number // 0..1
  startHour: number // inclusive, 0..23
  endHour: number // exclusive, 1..24; if end <= start the window wraps past midnight
  sunThuOnly: boolean
}

export const DEFAULT_PLANS: Plan[] = [
  { id: 'iec', name: 'IEC standard', note: 'Regulated price, no discount', discount: 0, startHour: 0, endHour: 24, sunThuOnly: false },
  { id: 'flat', name: 'Flat discount', note: 'Typical 6–7% supplier offer', discount: 0.07, startHour: 0, endHour: 24, sunThuOnly: false },
  { id: 'day', name: 'Daytime saver', note: 'For daytime use: work from home, home office', discount: 0.15, startHour: 7, endHour: 17, sunThuOnly: true },
  { id: 'night', name: 'Night saver', note: 'For night use: EV charging, night AC, timers', discount: 0.2, startHour: 23, endHour: 7, sunThuOnly: true },
]

export function inWindow(plan: Plan, day: number, hour: number): boolean {
  // For a night window that wraps (23→7), the early-morning hours belong to the night that started the day before
  const wraps = plan.endHour <= plan.startHour
  const inHours = wraps ? hour >= plan.startHour || hour < plan.endHour : hour >= plan.startHour && hour < plan.endHour
  if (!inHours) return false
  if (!plan.sunThuOnly) return true
  const anchorDay = wraps && hour < plan.endHour ? day - 1 : day
  return dow(anchorDay) <= 4
}

export interface PlanResult {
  plan: Plan
  cost: number
  savings: number // vs. no discount, same period
  coveredShare: number // share of kWh inside the discount window
}

export function evaluatePlans(hours: Hour[], price: number, plans: Plan[]): PlanResult[] {
  const total = hours.reduce((s, h) => s + h.kwh, 0)
  const base = total * price
  return plans
    .map((plan) => {
      let covered = 0
      for (const h of hours) if (plan.discount > 0 && inWindow(plan, h.day, h.hour)) covered += h.kwh
      const savings = covered * price * plan.discount
      return { plan, cost: base - savings, savings, coveredShare: total ? covered / total : 0 }
    })
    .sort((a, b) => a.cost - b.cost)
}

export function windowLabel(p: Plan): string {
  const w = t().win
  const hh = (h: number) => `${String(h % 24).padStart(2, '0')}:00`
  const hours = p.startHour === 0 && p.endHour === 24 ? '24/7' : ltr(`${hh(p.startHour)}–${hh(p.endHour)}`)
  return p.sunThuOnly ? w.sunThu(hours) : hours === '24/7' ? w.allHours : w.daily(hours)
}

/** Plan name and note in the current UI language (falls back to the plan's own text). */
export function planText(p: Plan): { name: string; note: string } {
  return t().plans[p.id] ?? { name: p.name, note: p.note }
}

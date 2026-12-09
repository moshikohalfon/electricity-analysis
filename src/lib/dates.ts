// Calendar math on "day numbers" (days since 1970-01-01, UTC-based) so DST never shifts anything.

export const dayFromYmd = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / 864e5)

export function dayFromIso(iso: string): number {
  return dayFromYmd(+iso.slice(0, 4), +iso.slice(5, 7), +iso.slice(8, 10))
}

export function isoFromDay(day: number): string {
  return new Date(day * 864e5).toISOString().slice(0, 10)
}

/** 0 = Sunday ... 6 = Saturday. 1970-01-01 was a Thursday. */
export const dow = (day: number) => (((day + 4) % 7) + 7) % 7

/** Israeli work week: Sunday–Thursday. */
export const isWorkday = (day: number) => dow(day) <= 4

export const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function monthKey(day: number): string {
  return isoFromDay(day).slice(0, 7)
}

export function fmtDay(day: number, withYear = false): string {
  const d = new Date(day * 864e5)
  const s = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
  return withYear ? `${s} ${d.getUTCFullYear()}` : s
}

export function fmtMonth(key: string, withYear = true): string {
  const m = MONTHS[+key.slice(5, 7) - 1]
  return withYear ? `${m} ${key.slice(2, 4)}'` : m
}

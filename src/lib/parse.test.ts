import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { decode, parseIecCsv, splitCsvLine, parseNumberCell } from './parse'
import { evaluatePlans, inWindow, DEFAULT_PLANS } from './plans'
import { toHourList, summarize } from './analytics'
import { dayFromYmd, dow } from './dates'

describe('IEC CSV parser', () => {
  const text = decode(readFileSync(new URL('../../tests/fixtures/iec-sample.csv', import.meta.url)))

  it('parses the new 7-column layout with preamble', () => {
    const r = parseIecCsv(text)
    expect(r.readings).toBe(7)
    expect(r.intervalMinutes).toBe(15)
    expect(r.first).toBe('2026-01-01')
    expect(r.last).toBe('2026-01-02')
    expect(r.meter).toBe('123456789')
    expect(r.hours['2026-01-01T00']).toBeCloseTo(0.805)
    expect(r.hours['2026-01-01T01']).toBeCloseTo(1.5)
    expect(r.hours['2026-01-02T23']).toBeCloseTo(0.3)
    expect(r.exportHours['2026-01-01T12']).toBeCloseTo(0.35)
  })

  it('parses the late-2026 layout (combined kWh column, export in הזרמה)', () => {
    const r = parseIecCsv(decode(readFileSync(new URL('../../tests/fixtures/iec-sample-2026h2.csv', import.meta.url))))
    expect(r.meter).toBe('11112222')
    expect(r.hours['2026-07-15T00']).toBeCloseTo(0.3)
    expect(r.hours['2026-07-15T12']).toBeCloseTo(0.1)
    expect(r.hours['2026-07-15T13']).toBeUndefined() // production-meter row is not consumption
    expect(r.exportHours['2026-07-15T00']).toBeUndefined() // consumption is not export
    expect(r.exportHours['2026-07-15T12']).toBeCloseTo(0.7)
    expect(r.exportHours['2026-07-15T13']).toBeCloseTo(0.6)
  })

  it('parses the old 3-column layout', () => {
    const r = parseIecCsv('תאריך,מועד תחילת הפעימה,"צריכה בקוט""ש"\n15/03/2025,10:00,.5\n15/03/2025,10:15,.25\n')
    expect(r.hours['2025-03-15T10']).toBeCloseTo(0.75)
  })

  it('falls back to heuristics without a header', () => {
    const r = parseIecCsv('2025-03-15 10:00:00;0,5\n2025-03-15 11:00:00;0,25\n')
    expect(r.hours['2025-03-15T10']).toBeCloseTo(0.5)
    expect(r.intervalMinutes).toBe(60)
  })

  it('decodes Windows-1255 Hebrew', () => {
    const bytes = new Uint8Array([0xfa, 0xe0, 0xf8, 0xe9, 0xea]) // "תאריך"
    expect(decode(bytes)).toBe('תאריך')
  })

  it('handles quoted cells and numbers', () => {
    expect(splitCsvLine('a,"b ""c""",d', ',')).toEqual(['a', 'b "c"', 'd'])
    expect(parseNumberCell('.212')).toBe(0.212)
    expect(parseNumberCell('1,234.5')).toBe(1234.5)
    expect(parseNumberCell('0,5')).toBe(0.5)
    expect(parseNumberCell('abc')).toBeNull()
  })

  it('throws on files without readings', () => {
    expect(() => parseIecCsv('hello,world\n')).toThrow()
  })
})

describe('plans', () => {
  const night = DEFAULT_PLANS.find((p) => p.id === 'night')!
  const thu = dayFromYmd(2026, 1, 1) // Thursday
  const fri = thu + 1

  it('weekday helper', () => expect(dow(thu)).toBe(4))

  it('night window belongs to the evening it started', () => {
    expect(inWindow(night, thu, 23)).toBe(true) // Thu night
    expect(inWindow(night, fri, 3)).toBe(true) // early Fri = still Thu night
    expect(inWindow(night, fri, 23)).toBe(false) // Fri night not covered
    expect(inWindow(night, thu, 12)).toBe(false)
  })

  it('computes savings', () => {
    const hours = toHourList({ '2026-01-01T23': 10, '2026-01-01T12': 10 })
    const res = evaluatePlans(hours, 0.5, DEFAULT_PLANS)
    const n = res.find((r) => r.plan.id === 'night')!
    expect(n.savings).toBeCloseTo(10 * 0.5 * 0.2)
    expect(summarize(hours).total).toBe(20)
  })
})

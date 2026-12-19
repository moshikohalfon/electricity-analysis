/**
 * Parser for the Israel Electric Corporation (IEC / חברת החשמל) smart-meter export.
 *
 * The file arrives by email from the IEC personal area (named like `meter_LP_....csv`).
 * Known layout (see CLAUDE.md for details):
 *   - a few preamble lines (customer name, address, meter number...)
 *   - a header row that contains "תאריך" (date), "מועד תחילת הפעימה" (interval start time)
 *     and "צריכה בקוט"ש" (consumption in kWh). Newer files also have meter code / meter
 *     number / meter type columns before the date, and "ייצור/השבה בקוט"ש" (export, solar) after.
 *     Late-2026 files label the kWh column "צריכה/ייצור בקוט"ש" and put export in "הזרמה בקוט"ש".
 *   - one row per 15-minute interval: `01/01/2025,00:15,.212`
 *
 * The parser prefers header-based column detection and falls back to a heuristic
 * (date cell -> time cell -> first number) so it also accepts variants of the format.
 */
import { isoFromDay, dayFromYmd } from './dates'

export type HourMap = Record<string, number> // key: "YYYY-MM-DDTHH" -> kWh

export interface ParseResult {
  hours: HourMap
  exportHours: HourMap // solar export (kWh), empty if the file has none
  readings: number
  skipped: number
  first: string | null // "YYYY-MM-DD"
  last: string | null
  intervalMinutes: number | null
  meter: string | null
}

export type ParseErrorCode = 'empty' | 'noReadings' | 'excel'

export class ParseError extends Error {
  constructor(message: string, readonly code?: ParseErrorCode) { super(message) }
}

/** Decode bytes as UTF-8, falling back to Windows-1255 (legacy Hebrew Excel exports). */
export function decode(buf: ArrayBuffer | Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, '')
  } catch {
    return new TextDecoder('windows-1255').decode(buf)
  }
}

export function splitCsvLine(line: string, delim: string): string[] {
  const out: string[] = []
  let cur = ''
  let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++ } else q = false
      } else cur += c
    } else if (c === '"') q = true
    else if (c === delim) { out.push(cur.trim()); cur = '' }
    else cur += c
  }
  out.push(cur.trim())
  return out
}

function detectDelimiter(lines: string[]): string {
  const sample = lines.slice(0, 60).join('\n')
  // On a tie prefer ';' / tab: commas may also be decimal separators
  const counts = [';', '\t', ','].map((d) => [d, sample.split(d).length] as const)
  counts.sort((a, b) => b[1] - a[1]) // stable sort keeps the preference order on ties
  return counts[0][0]
}

const DMY = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})(?:[ T]+(\d{1,2}):(\d{2})(?::\d{2})?)?$/
const YMD = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/
const TIME = /^(\d{1,2}):(\d{2})(?::\d{2})?$/

export function parseDateCell(cell: string): { day: number; minutes: number | null } | null {
  let y: number, mo: number, d: number, hh: string | undefined, mm: string | undefined
  let m = cell.match(DMY)
  if (m) {
    d = +m[1]; mo = +m[2]; y = +m[3]; hh = m[4]; mm = m[5]
    if (y < 100) y += 2000
  } else if ((m = cell.match(YMD))) {
    y = +m[1]; mo = +m[2]; d = +m[3]; hh = m[4]; mm = m[5]
  } else return null
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null
  return { day: dayFromYmd(y, mo, d), minutes: hh != null ? +hh * 60 + +mm! : null }
}

export function parseTimeCell(cell: string): number | null {
  const m = cell.match(TIME)
  if (!m) return null
  const h = +m[1], mi = +m[2]
  if (h > 24 || mi > 59) return null
  return h * 60 + mi
}

export function parseNumberCell(cell: string): number | null {
  let s = cell.replace(/["\s]/g, '')
  if (s === '' || s === '-') return null
  if (/^-?\d*,\d+$/.test(s)) s = s.replace(',', '.') // decimal comma
  else s = s.replace(/,/g, '') // thousands separators
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

interface Columns { date: number; time: number; kwh: number; exp: number; meter: number; type: number }

function findHeader(rows: string[][]): { index: number; cols: Columns } | null {
  for (let i = 0; i < Math.min(rows.length, 60); i++) {
    const r = rows[i]
    const date = r.findIndex((c) => c.includes('תאריך') || /^date$/i.test(c))
    if (date === -1) continue
    const time = r.findIndex((c) => c.includes('מועד') || c.includes('שעה') || /^(time|hour)/i.test(c))
    const kwh = r.findIndex((c) => c.includes('צריכה') || /consumption|kwh/i.test(c))
    // Export (solar) column: "הזרמה בקוט"ש" in late-2026 files, "ייצור/השבה בקוט"ש" in older ones.
    // Never the consumption column itself — newer files label it "צריכה/ייצור בקוט"ש".
    let exp = r.findIndex((c, j) => j !== kwh && c.includes('הזרמה'))
    if (exp === -1) {
      exp = r.findIndex((c, j) => j !== kwh && (c.includes('ייצור') || c.includes('השבה') || /export|production/i.test(c)))
    }
    const meter = r.findIndex((c) => c.includes('מספר מונה') || /meter.?(number|id)/i.test(c))
    const type = r.findIndex((c) => c.includes('סוג מונה'))
    if (kwh === -1) continue
    return { index: i, cols: { date, time, kwh, exp, meter, type } }
  }
  return null
}

export function parseIecCsv(text: string): ParseResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
  if (lines.length === 0) throw new ParseError('The file is empty.', 'empty')
  const delim = detectDelimiter(lines)
  const rows = lines.map((l) => splitCsvLine(l, delim))
  const header = findHeader(rows)

  // minute stamp -> kWh (Map de-duplicates repeated rows)
  const byMinute = new Map<number, number>()
  const exportByMinute = new Map<number, number>()
  let skipped = 0
  let meter: string | null = null

  // Pull meter number from the preamble ("מספר מונה,12345") if present
  // or as a label row with the values on a later row ("סוג מונה,קוד מונה,מספר מונה" / "צריכה,503,26084593")
  const preamble = rows.slice(0, header ? header.index : 15)
  for (let i = 0; i < preamble.length && !meter; i++) {
    const r = preamble[i]
    const idx = r.findIndex((c) => c.includes('מספר מונה') || c.includes('קוד מונה'))
    if (idx === -1) continue
    if (/\d/.test(r[idx + 1] ?? '')) { meter = r[idx + 1]; break }
    const col = r.findIndex((c) => c.includes('מספר מונה'))
    if (col === -1) continue
    const below = preamble.slice(i + 1).find((row) => /\d/.test(row[col] ?? ''))
    if (below) meter = below[col]
  }

  const start = header ? header.index + 1 : 0
  for (let i = start; i < rows.length; i++) {
    const r = rows[i]
    let day: number, minutes: number | null, kwh: number | null, exp: number | null = null

    if (header && header.cols.date !== -1) {
      const c = header.cols
      const dt = parseDateCell(r[c.date] ?? '')
      if (!dt) { skipped++; continue }
      day = dt.day
      minutes = dt.minutes ?? (c.time !== -1 ? parseTimeCell(r[c.time] ?? '') : null)
      kwh = parseNumberCell(r[c.kwh] ?? '')
      if (c.exp !== -1) exp = parseNumberCell(r[c.exp] ?? '')
      // Rows of a production meter ("סוג מונה" = ייצור) carry export in the shared kWh column
      if (c.type !== -1 && (r[c.type] ?? '').includes('ייצור')) {
        if (kwh != null && kwh > 0 && minutes != null) {
          const stamp = day * 1440 + minutes
          exportByMinute.set(stamp, (exportByMinute.get(stamp) ?? 0) + kwh)
        }
        continue
      }
      if (!meter && c.meter !== -1 && r[c.meter]) meter = r[c.meter]
    } else {
      // Heuristic: first date cell, then a time cell, then the first number after it
      const di = r.findIndex((c) => parseDateCell(c) !== null)
      if (di === -1) { skipped++; continue }
      const dt = parseDateCell(r[di])!
      day = dt.day
      minutes = dt.minutes
      let after = di
      if (minutes == null) {
        const ti = r.findIndex((c, j) => j > di && parseTimeCell(c) !== null)
        if (ti !== -1) { minutes = parseTimeCell(r[ti]); after = ti }
      }
      kwh = null
      for (let j = after + 1; j < r.length; j++) {
        const n = parseNumberCell(r[j])
        if (n !== null) { kwh = n; break }
      }
    }

    if (minutes == null || kwh == null || kwh < 0) { skipped++; continue }
    const stamp = day * 1440 + minutes
    byMinute.set(stamp, kwh)
    if (exp != null && exp > 0) exportByMinute.set(stamp, exp)
  }

  if (byMinute.size === 0) {
    throw new ParseError(
      'No consumption readings found. Make sure this is the smart-meter CSV from the IEC personal area (it has date, interval start time and kWh columns).',
      'noReadings',
    )
  }

  const stamps = [...byMinute.keys()].sort((a, b) => a - b)
  const diffs = new Map<number, number>()
  for (let i = 1; i < Math.min(stamps.length, 500); i++) {
    const d = stamps[i] - stamps[i - 1]
    diffs.set(d, (diffs.get(d) ?? 0) + 1)
  }
  const interval = [...diffs.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null

  return {
    hours: toHours(byMinute),
    exportHours: toHours(exportByMinute),
    readings: byMinute.size,
    skipped,
    first: isoFromDay(Math.floor(stamps[0] / 1440)),
    last: isoFromDay(Math.floor(stamps[stamps.length - 1] / 1440)),
    intervalMinutes: interval,
    meter,
  }
}

function toHours(byMinute: Map<number, number>): HourMap {
  const hours: HourMap = {}
  for (const [stamp, v] of byMinute) {
    const day = Math.floor(stamp / 1440)
    const h = Math.floor((stamp % 1440) / 60)
    const key = `${isoFromDay(day)}T${String(h).padStart(2, '0')}`
    hours[key] = (hours[key] ?? 0) + v
  }
  return hours
}

export async function parseFile(file: File): Promise<ParseResult> {
  if (/\.(xlsx?|xlsm)$/i.test(file.name)) {
    throw new ParseError('Excel files are not supported yet — open it and "Save as CSV", or use the CSV that IEC emails you.', 'excel')
  }
  return parseIecCsv(decode(await file.arrayBuffer()))
}

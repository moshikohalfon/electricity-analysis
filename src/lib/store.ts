// Everything stays on the device: hourly data in IndexedDB, settings in localStorage.
import { get, set, delMany } from 'idb-keyval'
import type { HourMap } from './parse'
import { DEFAULT_PLANS, type Plan } from './plans'
import { DEFAULT_LANG, type Lang } from './i18n'

export interface ImportInfo {
  id: string
  name: string
  at: number
  readings: number
  first: string
  last: string
  source: 'file' | 'demo'
  meter?: string | null
}

export interface DataState {
  hours: HourMap
  exportHours: HourMap
  imports: ImportInfo[]
}

export async function loadData(): Promise<DataState> {
  try {
    const [hours, exportHours, imports] = await Promise.all([get('hours'), get('exportHours'), get('imports')])
    return { hours: hours ?? {}, exportHours: exportHours ?? {}, imports: imports ?? [] }
  } catch {
    return { hours: {}, exportHours: {}, imports: [] }
  }
}

/** Merge new hourly values over the existing ones (newer import wins per hour). */
export async function mergeImport(cur: DataState, hours: HourMap, exportHours: HourMap, info: ImportInfo, replace = false): Promise<DataState> {
  const next: DataState = {
    hours: replace ? { ...hours } : { ...cur.hours, ...hours },
    exportHours: replace ? { ...exportHours } : { ...cur.exportHours, ...exportHours },
    imports: [info, ...(replace ? [] : cur.imports.filter((i) => i.source !== 'demo'))],
  }
  await Promise.all([set('hours', next.hours), set('exportHours', next.exportHours), set('imports', next.imports)])
  return next
}

export async function clearData(): Promise<DataState> {
  await delMany(['hours', 'exportHours', 'imports'])
  return { hours: {}, exportHours: {}, imports: [] }
}

export interface Settings {
  price: number // ILS per kWh incl. VAT
  plans: Plan[]
  lang: Lang
  langChosen?: boolean // true once the user picked a language; otherwise the default (Hebrew) applies
}

// IEC residential rate from 1 July 2026: 63.52 agorot/kWh incl. 18% VAT (Electricity Authority tariff book)
export const DEFAULT_PRICE = 0.6352

const SETTINGS_KEY = 'home-energy:settings'

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) {
      const s = JSON.parse(raw) as Partial<Settings>
      // Only the user's discount edits are kept; names/windows always come from DEFAULT_PLANS
      const plans = DEFAULT_PLANS.map((p) => ({ ...p, discount: s.plans?.find((x) => x.id === p.id)?.discount ?? p.discount }))
      return { price: s.price ?? DEFAULT_PRICE, plans, lang: s.langChosen && (s.lang === 'he' || s.lang === 'en') ? s.lang : DEFAULT_LANG, langChosen: s.langChosen }
    }
  } catch { /* ignore */ }
  return { price: DEFAULT_PRICE, plans: DEFAULT_PLANS, lang: DEFAULT_LANG }
}

export function saveSettings(s: Settings) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)) } catch { /* ignore */ }
}

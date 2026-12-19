// UI language: English (LTR) or Hebrew (RTL). Strings live here; components call t() during render.
// The current language is module state set by App on every render, so dates/format helpers can read it too.

export type Lang = 'en' | 'he'

let current: Lang = 'en'
export const getLang = (): Lang => current
export const setLang = (l: Lang) => { current = l }

export function detectLang(): Lang {
  try {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language]
    if (langs.some((l) => /^(he|iw)\b/i.test(l))) return 'he'
  } catch { /* ignore */ }
  return 'en'
}

/** Apply <html lang/dir> for the chosen language. */
export function applyDocumentLang(l: Lang) {
  document.documentElement.lang = l
  document.documentElement.dir = l === 'he' ? 'rtl' : 'ltr'
}

const en = {
  appTitle: 'Home Energy',
  tabs: { overview: 'Home', trends: 'Trends', patterns: 'Patterns', plans: 'Plans', data: 'Data' },
  ranges: { '7d': '7D', '30d': '30D', '90d': '3M', '1y': '1Y', all: 'All' },
  rangeLong: { '7d': 'last 7 days', '30d': 'last 30 days', '90d': 'last 3 months', '1y': 'last 12 months', all: 'all time' },
  allDays: (n: number) => `all ${n} days`,
  subtitleEmpty: 'Electricity insights for your home',
  sampleSuffix: ' · sample data',
  switchLang: 'עברית',
  switchLangAria: 'Switch to Hebrew',

  welcomeTitle: 'See where your power goes',
  welcomeBody: 'Import the smart-meter file from the Israel Electric Corporation to see trends, daily patterns and which supplier plan saves you the most.',
  exploreSample: 'Explore with sample data',
  howToTitle: 'How to get your file',
  imported: (n: string, first: string, last: string) => `Imported ${n} readings · ${first} → ${last}`,
  readError: 'Could not read this file.',
  sampleLoaded: 'Loaded sample data — import your own file any time',
  confirmClear: 'Delete all imported consumption data from this device?',
  cleared: 'All data deleted',
  errors: {
    empty: 'The file is empty.',
    noReadings: 'No consumption readings found. Make sure this is the smart-meter CSV from the IEC personal area (it has date, interval start time and kWh columns).',
    excel: 'Excel files are not supported yet — open it and "Save as CSV", or use the CSV that IEC emails you.',
  },

  // Import / data tab
  reading: 'Reading file…',
  importBtn: 'Import IEC file',
  importHint: 'The smart-meter CSV (meter_LP_….csv). Stays on this device.',
  howTo: [
    'Sign in to the personal area on iec.co.il (or the IEC app).',
    'Open the smart-meter consumption page and request the detailed data file (15-minute readings).',
    'IEC emails you a CSV named like meter_LP_….csv — open it on your phone and share / save it to Files.',
    'Tap “Import IEC file” and pick it. You can import newer files any time; they’re merged.',
  ],
  language: 'Language',
  importData: 'Import data',
  importDataHint: 'Add your latest smart-meter file',
  howToGet: 'How to get the file',
  tariff: 'Tariff',
  pricePerKwh: 'Price per kWh',
  priceNote: (ag: string) => `Incl. VAT. IEC rate from Jul 2026: ${ag} ag.`,
  agorot: 'ag.',
  yourData: 'Your data',
  period: 'Period',
  hoursOfData: 'Hours of data',
  importMeta: (date: string, n: string, meter?: string | null) => `${date} · ${n} readings${meter ? ` · meter ${meter}` : ''}`,
  tagSample: 'SAMPLE',
  sampleName: 'Sample household (1 year)',
  tagIec: 'IEC',
  reloadSample: 'Reload sample data',
  deleteAll: 'Delete all data from this device',
  loadSample: 'Load sample data',
  syncTitle: 'Automatic sync',
  syncHint: 'Coming next',
  syncBody: ['A future version will fetch readings directly from IEC using the open-source ', 'iec-api', ' project, so you won’t need to download files manually.'],
  privacy: 'Your data never leaves this device — it’s stored in the browser only.',

  // Units
  kwh: 'kWh',
  watt: 'W',

  // Overview
  consumption: 'Consumption',
  vsPrevious: (arrow: string, pct: string) => `${arrow} ${pct} vs previous`,
  dailyAvg: 'Daily average',
  perDay: (v: string) => `${v} per day`,
  alwaysOn: 'Always-on',
  perYear: (v: string) => `${v} / year`,
  peakHour: 'Peak hour',
  kwhAvg: (v: string) => `${v} kWh avg`,
  nightShare: 'Night share',
  fitsBest: (name: string) => `“${name}” fits you best`,
  couldSave: ['Could save about ', ' a year'],
  insights: 'Insights',
  alwaysOnTitle: (w: number) => `Always-on load ≈ ${w} W`,
  alwaysOnBody: (kwh: string, ils: string, per50: string) =>
    `Devices that never sleep (fridge, router, standby) use ~${kwh} kWh a year — about ${ils}. Every 50 W you cut saves ~${per50}/yr.`,
  peakTitle: (h: string) => `Your peak is around ${h}`,
  peakBody: (kwh: string) => `On average you use ${kwh} kWh in that hour. Shifting laundry, dishwasher or EV charging away from it flattens your curve.`,
  weekendMore: (p: string) => `Weekends use ${p} more`,
  weekdayMore: (p: string) => `Weekdays use ${p} more`,
  weekBody: (a: string, b: string) => `Sun–Thu average ${a} kWh/day, Fri–Sat ${b} kWh/day.`,
  heaviestTitle: (d: string) => `Heaviest day: ${d}`,
  heaviestBody: (kwh: string, x: string) => `${kwh} kWh — ${x}× your daily average.`,

  // Trends
  grain: { day: 'Day', week: 'Week', month: 'Month' },
  weekOf: (d: string) => `Week of ${d}`,
  average: 'Average',
  highest: 'Highest',
  lowest: 'Lowest',
  monthByMonth: 'Month by month',
  monthByMonthHint: 'Totals and daily average for each month in your data',
  monthRow: (perDay: string, days: number) => `${perDay} kWh/day · ${days} days`,

  // Patterns
  typicalDay: 'Your typical day',
  typicalDayHint: 'Average kWh for each hour of the day',
  sunThu: 'Sun–Thu',
  friSat: 'Fri–Sat',
  heatmap: 'Weekly heatmap',
  heatmapHint: 'When during the week you use the most power',
  low: 'Low',
  high: 'High',

  // Plans
  bestPlan: 'Best plan for your usage',
  savesYear: (v: string) => `Saves ≈ ${v} / year`,
  allPlans: 'All plans · estimated for this period',
  best: 'BEST',
  perYr: (v: string) => `−${v}/yr`,
  covered: (p: string) => `${p} of your usage is in the discount window`,
  discount: 'Discount',
  plansFoot: (price: string) =>
    `Based on ${price}/kWh. Discounts apply to the kWh charge only; fixed monthly fees are the same with every supplier. Supplier offers change often — tap − / + to match the exact discount you were offered.`,
  plans: {
    iec: { name: 'IEC standard', note: 'Regulated price, no discount' },
    flat: { name: 'Flat discount', note: 'Typical 6–7% supplier offer' },
    day: { name: 'Daytime saver', note: 'For daytime use: work from home, home office' },
    night: { name: 'Night saver', note: 'For night use: EV charging, night AC, timers' },
  } as Record<string, { name: string; note: string }>,
  win: { sunThu: (h: string) => `Sun–Thu ${h}`, allHours: 'All hours', daily: (h: string) => `Daily ${h}` },

  // Dates
  dowShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}

export type Strings = typeof en

const he: Strings = {
  appTitle: 'החשמל בבית',
  tabs: { overview: 'בית', trends: 'מגמות', patterns: 'דפוסים', plans: 'מסלולים', data: 'נתונים' },
  ranges: { '7d': '7 ימים', '30d': '30 יום', '90d': '3 חודשים', '1y': 'שנה', all: 'הכול' },
  rangeLong: { '7d': '7 הימים האחרונים', '30d': '30 הימים האחרונים', '90d': '3 החודשים האחרונים', '1y': '12 החודשים האחרונים', all: 'כל התקופה' },
  allDays: (n: number) => `כל ${n} הימים`,
  subtitleEmpty: 'תובנות על צריכת החשמל בבית',
  sampleSuffix: ' · נתוני דוגמה',
  switchLang: 'English',
  switchLangAria: 'מעבר לאנגלית',

  welcomeTitle: 'לאן הולך החשמל שלך',
  welcomeBody: 'ייבאו את קובץ המונה החכם מחברת החשמל כדי לראות מגמות, דפוסי צריכה יומיים ואיזה מסלול של ספק פרטי חוסך לכם הכי הרבה.',
  exploreSample: 'לנסות עם נתוני דוגמה',
  howToTitle: 'איך משיגים את הקובץ',
  imported: (n, first, last) => `יובאו ${n} קריאות · ${first} ← ${last}`,
  readError: 'לא ניתן לקרוא את הקובץ.',
  sampleLoaded: 'נטענו נתוני דוגמה — אפשר לייבא קובץ משלכם בכל עת',
  confirmClear: 'למחוק את כל נתוני הצריכה מהמכשיר הזה?',
  cleared: 'כל הנתונים נמחקו',
  errors: {
    empty: 'הקובץ ריק.',
    noReadings: 'לא נמצאו קריאות צריכה. ודאו שזה קובץ ה-CSV של המונה החכם מהאזור האישי בחברת החשמל (עם עמודות תאריך, מועד תחילת הפעימה וצריכה בקוט״ש).',
    excel: 'עדיין אין תמיכה בקובצי אקסל — פתחו אותו ושמרו בשם כ-CSV, או השתמשו בקובץ ה-CSV שחברת החשמל שולחת במייל.',
  },

  reading: 'קורא את הקובץ…',
  importBtn: 'ייבוא קובץ מחברת החשמל',
  importHint: 'קובץ ה-CSV של המונה החכם (meter_LP_….csv). נשאר במכשיר הזה בלבד.',
  howTo: [
    'היכנסו לאזור האישי באתר חברת החשמל (iec.co.il) או באפליקציה.',
    'בעמוד ״מצב צריכה עדכני במונה קריאה מרחוק״ ← ״לפי תקופה״, הקישו על ״שליחת קובץ אקסל עם נתוני צריכה״ (קריאות כל 15 דקות).',
    'חברת החשמל שולחת במייל קובץ בשם meter_LP_….csv — פתחו אותו בטלפון ושמרו אותו ב״קבצים״.',
    'הקישו על ״ייבוא קובץ מחברת החשמל״ ובחרו בו. אפשר לייבא קבצים חדשים יותר בכל עת — הם מתמזגים עם הקיימים.',
  ],
  language: 'שפה',
  importData: 'ייבוא נתונים',
  importDataHint: 'הוסיפו את קובץ המונה העדכני',
  howToGet: 'איך משיגים את הקובץ',
  tariff: 'תעריף',
  pricePerKwh: 'מחיר לקוט״ש',
  priceNote: (ag) => `כולל מע״מ. תעריף חברת החשמל מיולי 2026: ${ag} אג׳`,
  agorot: 'אג׳',
  yourData: 'הנתונים שלך',
  period: 'תקופה',
  hoursOfData: 'שעות נתונים',
  importMeta: (date, n, meter) => `${date} · ${n} קריאות${meter ? ` · מונה ${meter}` : ''}`,
  tagSample: 'דוגמה',
  sampleName: 'משק בית לדוגמה (שנה)',
  tagIec: 'חח״י',
  reloadSample: 'טעינה מחדש של נתוני הדוגמה',
  deleteAll: 'מחיקת כל הנתונים מהמכשיר',
  loadSample: 'טעינת נתוני דוגמה',
  syncTitle: 'סנכרון אוטומטי',
  syncHint: 'בקרוב',
  syncBody: ['גרסה עתידית תמשוך את הקריאות ישירות מחברת החשמל בעזרת פרויקט הקוד הפתוח ', 'iec-api', ', כך שלא תצטרכו להוריד קבצים ידנית.'],
  privacy: 'הנתונים שלכם לא יוצאים מהמכשיר — הם נשמרים בדפדפן בלבד.',

  kwh: 'קוט״ש',
  watt: 'וואט',

  consumption: 'צריכה',
  vsPrevious: (arrow, pct) => `${arrow} ${pct} לעומת התקופה הקודמת`,
  dailyAvg: 'ממוצע יומי',
  perDay: (v) => `${v} ליום`,
  alwaysOn: 'צריכה קבועה',
  perYear: (v) => `${v} לשנה`,
  peakHour: 'שעת שיא',
  kwhAvg: (v) => `ממוצע ${v} קוט״ש`,
  nightShare: 'חלק הלילה',
  fitsBest: (name) => `המסלול ״${name}״ הכי משתלם לך`,
  couldSave: ['חיסכון אפשרי של כ-', ' בשנה'],
  insights: 'תובנות',
  alwaysOnTitle: (w) => `צריכה קבועה ≈ ${w} וואט`,
  alwaysOnBody: (kwh, ils, per50) =>
    `מכשירים שאף פעם לא נכבים (מקרר, ראוטר, מצב המתנה) צורכים כ-${kwh} קוט״ש בשנה — בערך ${ils}. כל 50 וואט שתורידו חוסכים כ-${per50} בשנה.`,
  peakTitle: (h) => `שעת השיא שלך היא בסביבות ${h}`,
  peakBody: (kwh) => `בממוצע אתם צורכים ${kwh} קוט״ש בשעה הזו. העברת כביסה, מדיח כלים או טעינת רכב חשמלי לשעות אחרות תשטח את העקומה.`,
  weekendMore: (p) => `בסוף השבוע הצריכה גבוהה ב-${p}`,
  weekdayMore: (p) => `באמצע השבוע הצריכה גבוהה ב-${p}`,
  weekBody: (a, b) => `ממוצע א׳–ה׳: ${a} קוט״ש ליום, ו׳–ש׳: ${b} קוט״ש ליום.`,
  heaviestTitle: (d) => `היום העמוס ביותר: ${d}`,
  heaviestBody: (kwh, x) => `${kwh} קוט״ש — פי ${x} מהממוצע היומי שלך.`,

  grain: { day: 'יום', week: 'שבוע', month: 'חודש' },
  weekOf: (d) => `שבוע שמתחיל ב-${d}`,
  average: 'ממוצע',
  highest: 'הגבוה ביותר',
  lowest: 'הנמוך ביותר',
  monthByMonth: 'חודש אחר חודש',
  monthByMonthHint: 'סך הכול וממוצע יומי לכל חודש בנתונים',
  monthRow: (perDay, days) => `${perDay} קוט״ש ליום · ${days} ימים`,

  typicalDay: 'היום הטיפוסי שלך',
  typicalDayHint: 'צריכה ממוצעת בקוט״ש לכל שעה ביום',
  sunThu: 'א׳–ה׳',
  friSat: 'ו׳–ש׳',
  heatmap: 'מפת חום שבועית',
  heatmapHint: 'מתי במהלך השבוע אתם צורכים הכי הרבה חשמל',
  low: 'נמוך',
  high: 'גבוה',

  bestPlan: 'המסלול המשתלם ביותר עבורך',
  savesYear: (v) => `חיסכון של כ-${v} בשנה`,
  allPlans: 'כל המסלולים · הערכה לתקופה הזו',
  best: 'הכי משתלם',
  perYr: (v) => `−${v} לשנה`,
  covered: (p) => `${p} מהצריכה שלך בחלון ההנחה`,
  discount: 'הנחה',
  plansFoot: (price) =>
    `לפי ${price} לקוט״ש. ההנחות חלות רק על רכיב הקוט״ש; התשלומים הקבועים זהים אצל כל הספקים. הצעות הספקים משתנות לעיתים קרובות — הקישו − / + כדי להתאים להנחה שהוצעה לכם.`,
  plans: {
    iec: { name: 'תעריף חברת החשמל', note: 'מחיר מפוקח, ללא הנחה' },
    flat: { name: 'הנחה קבועה', note: 'הצעה טיפוסית של 6–7% מספק פרטי' },
    day: { name: 'חיסכון ביום', note: 'לצריכה ביום: עבודה מהבית, משרד ביתי' },
    night: { name: 'חיסכון בלילה', note: 'לצריכה בלילה: טעינת רכב חשמלי, מזגן בלילה, טיימרים' },
  },
  win: { sunThu: (h) => `א׳–ה׳ ${h}`, allHours: 'כל השעות', daily: (h) => `כל יום ${h}` },

  dowShort: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'],
  months: ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'],
}

const STRINGS: Record<Lang, Strings> = { en, he }

/** Keep a left-to-right run (e.g. "23:00–07:00") in order inside RTL text. */
export const ltr = (s: string) => `\u2066${s}\u2069`

/** Strings for the current language. Call during render. */
export const t = (): Strings => STRINGS[current]

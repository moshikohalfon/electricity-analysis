import { useRef, useState } from 'react'
import type { ImportInfo } from '../lib/store'
import { DEFAULT_PRICE } from '../lib/store'
import { fmtDay } from '../lib/dates'
import { dayFromIso } from '../lib/dates'
import { Upload } from './Icons'
import { Card, Segmented } from './ui'
import { t, type Lang } from '../lib/i18n'

interface Props {
  imports: ImportInfo[]
  hourCount: number
  price: number
  busy: boolean
  onFile: (f: File) => void
  onDemo: () => void
  onPrice: (p: number) => void
  onClear: () => void
  lang: Lang
  onLang: (l: Lang) => void
}

export function ImportBox({ busy, onFile }: { busy: boolean; onFile: (f: File) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const T = t()
  return (
    <div
      className={`drop ${over ? 'over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f) }}
    >
      <button className="btn primary block" disabled={busy} onClick={() => input.current?.click()}>
        <Upload width={18} height={18} /> {busy ? T.reading : T.importBtn}
      </button>
      <p>{T.importHint}</p>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv,text/plain,.txt"
        hidden
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }}
      />
    </div>
  )
}

export function HowTo() {
  return (
    <ol className="steps">
      {t().howTo.map((s) => <li key={s}>{s}</li>)}
    </ol>
  )
}

export function DataTab({ imports, hourCount, price, busy, onFile, onDemo, onPrice, onClear, lang, onLang }: Props) {
  const T = t()
  const [priceText, setPriceText] = useState(String(Math.round(price * 10000) / 100))
  const real = imports.filter((i) => i.source === 'file')
  const first = imports.map((i) => i.first).sort()[0]
  const last = imports.map((i) => i.last).sort().at(-1)

  return (
    <div className="stack fade">
      <Card title={T.language}>
        <Segmented value={lang} onChange={onLang} options={[{ key: 'he', label: 'עברית' }, { key: 'en', label: 'English' }]} />
      </Card>

      <Card title={T.importData} hint={T.importDataHint}>
        <ImportBox busy={busy} onFile={onFile} />
      </Card>

      <Card title={T.howToGet}>
        <HowTo />
      </Card>

      <Card title={T.tariff}>
        <div className="field">
          <div>
            {T.pricePerKwh}
            <div className="muted">{T.priceNote((DEFAULT_PRICE * 100).toFixed(2))}</div>
          </div>
          <div className="input-wrap">
            <input
              inputMode="decimal"
              value={priceText}
              onChange={(e) => setPriceText(e.target.value)}
              onBlur={() => {
                const v = parseFloat(priceText)
                if (v > 0 && v < 500) onPrice(v / 100)
                else setPriceText(String(Math.round(price * 10000) / 100))
              }}
            />
            <span className="muted">{T.agorot}</span>
          </div>
        </div>
      </Card>

      <Card title={T.yourData}>
        {hourCount > 0 ? (
          <>
            <div className="list-row">
              <span>{T.period}</span>
              <span>{first && last ? `${fmtDay(dayFromIso(first), true)} – ${fmtDay(dayFromIso(last), true)}` : '—'}</span>
            </div>
            <div className="list-row"><span>{T.hoursOfData}</span><span>{hourCount.toLocaleString('en-US')}</span></div>
            {imports.map((i) => (
              <div className="list-row" key={i.id}>
                <div>
                  <div style={{ fontWeight: 600, wordBreak: 'break-all' }}>{i.source === 'demo' ? T.sampleName : i.name}</div>
                  <div className="muted">{T.importMeta(new Date(i.at).toLocaleDateString('en-GB'), i.readings.toLocaleString('en-US'), i.meter)}</div>
                </div>
                <span className="tag">{i.source === 'demo' ? T.tagSample : T.tagIec}</span>
              </div>
            ))}
            <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              {real.length === 0 && <button className="btn ghost block" onClick={onDemo}>{T.reloadSample}</button>}
              <button className="btn danger block" onClick={onClear}>{T.deleteAll}</button>
            </div>
          </>
        ) : (
          <button className="btn ghost block" onClick={onDemo}>{T.loadSample}</button>
        )}
      </Card>

      <Card title={T.syncTitle} hint={T.syncHint}>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)', lineHeight: 1.45 }}>
          {T.syncBody[0]}<b dir="ltr">{T.syncBody[1]}</b>{T.syncBody[2]}
        </p>
      </Card>

      <p className="foot">{T.privacy}</p>
    </div>
  )
}

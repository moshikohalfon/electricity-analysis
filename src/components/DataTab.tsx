import { useRef, useState } from 'react'
import type { ImportInfo } from '../lib/store'
import { DEFAULT_PRICE } from '../lib/store'
import { fmtDay } from '../lib/dates'
import { dayFromIso } from '../lib/dates'
import { Card } from './ui'
import { Upload } from './Icons'

interface Props {
  imports: ImportInfo[]
  hourCount: number
  price: number
  busy: boolean
  onFile: (f: File) => void
  onDemo: () => void
  onPrice: (p: number) => void
  onClear: () => void
}

export function ImportBox({ busy, onFile }: { busy: boolean; onFile: (f: File) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  return (
    <div
      className={`drop ${over ? 'over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f) }}
    >
      <button className="btn primary block" disabled={busy} onClick={() => input.current?.click()}>
        <Upload width={18} height={18} /> {busy ? 'Reading file…' : 'Import IEC file'}
      </button>
      <p>The smart-meter CSV (meter_LP_….csv). Stays on this device.</p>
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
      <li>Sign in to the personal area on iec.co.il (or the IEC app).</li>
      <li>Open the smart-meter consumption page and request the detailed data file (15-minute readings).</li>
      <li>IEC emails you a CSV named like meter_LP_….csv — open it on your phone and share / save it to Files.</li>
      <li>Tap “Import IEC file” and pick it. You can import newer files any time; they’re merged.</li>
    </ol>
  )
}

export function DataTab({ imports, hourCount, price, busy, onFile, onDemo, onPrice, onClear }: Props) {
  const [priceText, setPriceText] = useState(String(Math.round(price * 10000) / 100))
  const real = imports.filter((i) => i.source === 'file')
  const first = imports.map((i) => i.first).sort()[0]
  const last = imports.map((i) => i.last).sort().at(-1)

  return (
    <div className="stack fade">
      <Card title="Import data" hint="Add your latest smart-meter file">
        <ImportBox busy={busy} onFile={onFile} />
      </Card>

      <Card title="How to get the file">
        <HowTo />
      </Card>

      <Card title="Tariff">
        <div className="field">
          <div>
            Price per kWh
            <div className="muted">Incl. VAT. IEC rate from Jul 2026: {(DEFAULT_PRICE * 100).toFixed(2)} ag.</div>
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
            <span className="muted">ag.</span>
          </div>
        </div>
      </Card>

      <Card title="Your data">
        {hourCount > 0 ? (
          <>
            <div className="list-row">
              <span>Period</span>
              <span>{first && last ? `${fmtDay(dayFromIso(first), true)} – ${fmtDay(dayFromIso(last), true)}` : '—'}</span>
            </div>
            <div className="list-row"><span>Hours of data</span><span>{hourCount.toLocaleString('en-US')}</span></div>
            {imports.map((i) => (
              <div className="list-row" key={i.id}>
                <div>
                  <div style={{ fontWeight: 600, wordBreak: 'break-all' }}>{i.name}</div>
                  <div className="muted">{new Date(i.at).toLocaleDateString('en-GB')} · {i.readings.toLocaleString('en-US')} readings{i.meter ? ` · meter ${i.meter}` : ''}</div>
                </div>
                <span className="tag">{i.source === 'demo' ? 'SAMPLE' : 'IEC'}</span>
              </div>
            ))}
            <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              {real.length === 0 && <button className="btn ghost block" onClick={onDemo}>Reload sample data</button>}
              <button className="btn danger block" onClick={onClear}>Delete all data from this device</button>
            </div>
          </>
        ) : (
          <button className="btn ghost block" onClick={onDemo}>Load sample data</button>
        )}
      </Card>

      <Card title="Automatic sync" hint="Coming next">
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)', lineHeight: 1.45 }}>
          A future version will fetch readings directly from IEC using the open-source <b>iec-api</b> project, so you won’t need to download files manually.
        </p>
      </Card>

      <p className="foot">Your data never leaves this device — it’s stored in the browser only.</p>
    </div>
  )
}

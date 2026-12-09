import type { Plan, PlanResult } from '../lib/plans'
import { windowLabel } from '../lib/plans'
import { fmtIls, fmtPct } from '../lib/format'
import { Card } from './ui'

interface Props {
  results: PlanResult[]
  days: number
  price: number
  onChange: (p: Plan) => void
}

export function Plans({ results, days, price, onChange }: Props) {
  const yearFactor = 365 / Math.max(1, days)
  const best = results[0]
  return (
    <div className="stack fade">
      <div className="hero" style={{ paddingBottom: 20, background: 'linear-gradient(135deg, #059669, #0ea5a4 55%, #0284c7)' }}>
        <div className="label">Best plan for your usage</div>
        <div className="big" style={{ fontSize: 34 }}>{best.plan.name}</div>
        <div className="row">
          <span className="pill">Saves ≈ {fmtIls(best.savings * yearFactor)} / year</span>
          <span className="pill">{windowLabel(best.plan)}</span>
        </div>
      </div>

      <p className="section-title">All plans · estimated for this period</p>
      {results.map((r, i) => (
        <Card key={r.plan.id} className="plan">
          <div className="plan-head">
            <div>
              <div className="plan-name">{r.plan.name}{i === 0 && r.savings > 0 && <span className="badge">BEST</span>}</div>
              <div className="plan-note">{windowLabel(r.plan)} · {r.plan.note}</div>
            </div>
            <div className="plan-cost">
              <b>{fmtIls(r.cost)}</b>
              {r.savings > 0 && <div>−{fmtIls(r.savings * yearFactor)}/yr</div>}
            </div>
          </div>
          {r.plan.discount > 0 && (
            <>
              <div className="meter"><i style={{ width: fmtPct(r.coveredShare) }} /></div>
              <div className="plan-foot">
                <span>{fmtPct(r.coveredShare)} of your usage is in the discount window</span>
                <span className="stepper" aria-label="Discount">
                  <button onClick={() => onChange({ ...r.plan, discount: Math.max(0.01, +(r.plan.discount - 0.01).toFixed(2)) })}>−</button>
                  <span>{fmtPct(r.plan.discount)}</span>
                  <button onClick={() => onChange({ ...r.plan, discount: Math.min(0.5, +(r.plan.discount + 0.01).toFixed(2)) })}>+</button>
                </span>
              </div>
            </>
          )}
        </Card>
      ))}
      <p className="foot">
        Based on {fmtIls(price)}/kWh. Discounts apply to the kWh charge only; fixed monthly fees are the same with every supplier.
        Supplier offers change often — tap − / + to match the exact discount you were offered.
      </p>
    </div>
  )
}

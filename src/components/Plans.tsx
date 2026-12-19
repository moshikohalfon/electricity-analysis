import type { Plan, PlanResult } from '../lib/plans'
import { planText, windowLabel } from '../lib/plans'
import { t } from '../lib/i18n'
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
  const T = t()
  return (
    <div className="stack fade">
      <div className="hero" style={{ paddingBottom: 20, background: 'linear-gradient(135deg, #059669, #0ea5a4 55%, #0284c7)' }}>
        <div className="label">{T.bestPlan}</div>
        <div className="big" style={{ fontSize: 34 }}>{planText(best.plan).name}</div>
        <div className="row">
          <span className="pill">{T.savesYear(fmtIls(best.savings * yearFactor))}</span>
          <span className="pill">{windowLabel(best.plan)}</span>
        </div>
      </div>

      <p className="section-title">{T.allPlans}</p>
      {results.map((r, i) => (
        <Card key={r.plan.id} className="plan">
          <div className="plan-head">
            <div>
              <div className="plan-name">{planText(r.plan).name}{i === 0 && r.savings > 0 && <span className="badge">{T.best}</span>}</div>
              <div className="plan-note">{windowLabel(r.plan)} · {planText(r.plan).note}</div>
            </div>
            <div className="plan-cost">
              <b>{fmtIls(r.cost)}</b>
              {r.savings > 0 && <div>{T.perYr(fmtIls(r.savings * yearFactor))}</div>}
            </div>
          </div>
          {r.plan.discount > 0 && (
            <>
              <div className="meter"><i style={{ width: fmtPct(r.coveredShare) }} /></div>
              <div className="plan-foot">
                <span>{T.covered(fmtPct(r.coveredShare))}</span>
                <span className="stepper" aria-label={T.discount}>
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
        {T.plansFoot(fmtIls(price))}
      </p>
    </div>
  )
}

import React from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import type { AppState } from '../data/defaultState';
import {
  calculateAvailableSpending,
  calculateNpsProjection,
  calculateVpfProjection,
  formatCompactINR,
  formatINR,
} from '../engine/calculations';

export const RetirementEmergencyView: React.FC<{
  state: AppState;
  onUpdateEmergency: (patch: Partial<AppState['emergencyFund']>) => void;
}> = ({ state, onUpdateEmergency }) => {
  const cashFlow = calculateAvailableSpending({
    monthlyTakeHome: state.profile.monthlyTakeHome,
    incomes: state.incomes,
    expenses: state.expenses,
    loans: state.loans,
    emergencyFund: state.emergencyFund,
    investments: state.investments,
    otherCommitments: state.otherCommitments,
  });

  const essentialMonthly = cashFlow.essentialExpenses + cashFlow.emiObligations;
  const targetAmount = essentialMonthly * state.emergencyFund.targetMonths;
  const shortfall = Math.max(0, targetAmount - state.emergencyFund.currentSavings);
  const monthsToTarget =
    shortfall > 0 && state.emergencyFund.monthlyContribution > 0
      ? Math.ceil(shortfall / state.emergencyFund.monthlyContribution)
      : 0;

  const vpfProj = calculateVpfProjection({
    vpf: state.vpf,
    currentAge: state.profile.age,
    retirementAge: state.profile.retirementAge,
  });

  const npsProj = calculateNpsProjection({
    nps: state.nps,
    currentAge: state.profile.age,
    retirementAge: state.profile.retirementAge,
    inflationRatePct: state.profile.inflationRatePct,
  });

  const yearsToRetire = Math.max(1, state.profile.retirementAge - state.profile.age);
  const futureMonthlyExpense =
    essentialMonthly * Math.pow(1 + state.profile.inflationRatePct / 100, yearsToRetire);
  const totalRetirementCorpus = vpfProj.combinedPfCorpus + npsProj.projectedCorpus;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Emergency Fund Management</h3>
            <div className="card-sub">Distinguished from long-term retirement investments</div>
          </div>
          <span className="badge badge-blue">EMG-01</span>
        </div>

        {shortfall > 0 && (
          <div className="alert alert-amber" style={{ marginBottom: 14 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <div>
              <strong>Emergency Fund Shortfall: {formatINR(shortfall)}</strong> — At{' '}
              {formatINR(state.emergencyFund.monthlyContribution)}/month, you will reach your{' '}
              {state.emergencyFund.targetMonths}-month target in ~{monthsToTarget} months.
            </div>
          </div>
        )}

        <div className="form-grid" style={{ marginBottom: 16 }}>
          <div className="field">
            <label>Target Coverage (Months of Essential + EMI)</label>
            <input type="number" className="input" min={1} max={24} value={state.emergencyFund.targetMonths} onChange={(e) => onUpdateEmergency({ targetMonths: Math.max(1, Number(e.target.value) || 1) })} />
          </div>
          <div className="field">
            <label>Current Emergency Savings (₹)</label>
            <input type="number" className="input" min={0} step={5000} value={state.emergencyFund.currentSavings} onChange={(e) => onUpdateEmergency({ currentSavings: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Monthly Contribution (₹)</label>
            <input type="number" className="input" min={0} step={500} value={state.emergencyFund.monthlyContribution} onChange={(e) => onUpdateEmergency({ monthlyContribution: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
        </div>

        <div className="grid-3">
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Essential Monthly Baseline</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{formatINR(essentialMonthly)}</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Target Emergency Fund</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(targetAmount)}</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Status</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: shortfall === 0 ? 'var(--emerald)' : 'var(--amber)' }}>
              {shortfall === 0 ? 'Fully Funded' : `${formatCompactINR(shortfall)} Shortfall`}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Retirement Readiness (Age {state.profile.retirementAge})</h3>
            <div className="card-sub">{yearsToRetire} years remaining · Inflation {state.profile.inflationRatePct}% p.a.</div>
          </div>
          <ShieldCheck size={18} color="var(--emerald)" />
        </div>
        <div className="grid-3">
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Combined PF + NPS Corpus</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--emerald)' }}>{formatCompactINR(totalRetirementCorpus)}</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Projected Monthly Expense at {state.profile.retirementAge}</div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{formatINR(futureMonthlyExpense)}/mo</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Illustrative NPS Pension</div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{formatINR(npsProj.illustrativeMonthlyPension)}/mo</div>
          </div>
        </div>
      </div>
    </div>
  );
};

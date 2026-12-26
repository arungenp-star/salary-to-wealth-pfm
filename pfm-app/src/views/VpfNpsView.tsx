import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { AppState } from '../data/defaultState';
import {
  calculateNpsProjection,
  calculateVpfProjection,
  formatCompactINR,
  formatINR,
} from '../engine/calculations';

export const VpfNpsView: React.FC<{
  state: AppState;
  onUpdateVpf: (patch: Partial<AppState['vpf']>) => void;
  onUpdateNps: (patch: Partial<AppState['nps']>) => void;
}> = ({ state, onUpdateVpf, onUpdateNps }) => {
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

  const npsAllocSum = state.nps.equityPct + state.nps.corporateDebtPct + state.nps.govtSecPct;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* VPF Section */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">EPF & VPF – Voluntary Provident Fund</h3>
            <div className="card-sub">Consolidated PF corpus (VPF treated as additional employee contribution)</div>
          </div>
          <span className="badge badge-blue">RET-01</span>
        </div>

        {vpfProj.interestTaxableWarning && (
          <div className="alert alert-amber" style={{ marginBottom: 14 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <div>
              <strong>Interest Taxability Warning:</strong> Your annual employee EPF + VPF contribution (
              {formatINR((state.vpf.employeeEpfMonthly + state.vpf.additionalVpfMonthly) * 12)}) exceeds{' '}
              {formatINR(state.vpf.taxableThresholdAnnual)}. Interest on the excess contribution may be taxable.
            </div>
          </div>
        )}

        <div className="form-grid" style={{ marginBottom: 16 }}>
          <div className="field">
            <label>Current EPF Balance (₹)</label>
            <input type="number" className="input" value={state.vpf.currentEpfBalance} onChange={(e) => onUpdateVpf({ currentEpfBalance: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Employee EPF / mo (₹)</label>
            <input type="number" className="input" value={state.vpf.employeeEpfMonthly} onChange={(e) => onUpdateVpf({ employeeEpfMonthly: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Employer EPF / mo (₹)</label>
            <input type="number" className="input" value={state.vpf.employerEpfMonthly} onChange={(e) => onUpdateVpf({ employerEpfMonthly: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Additional VPF / mo (₹)</label>
            <input type="number" className="input" value={state.vpf.additionalVpfMonthly} onChange={(e) => onUpdateVpf({ additionalVpfMonthly: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>PF Interest Rate (% p.a.)</label>
            <input type="number" className="input" step={0.05} value={state.vpf.pfInterestRatePct} onChange={(e) => onUpdateVpf({ pfInterestRatePct: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Annual Step-up (%)</label>
            <input type="number" className="input" value={state.vpf.annualStepUpPct} onChange={(e) => onUpdateVpf({ annualStepUpPct: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
        </div>

        <div className="grid-4">
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Projected EPF</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(vpfProj.projectedEpfBalance)}</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Projected VPF</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(vpfProj.projectedVpfAccumulation)}</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Combined PF Corpus</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--emerald)' }}>{formatCompactINR(vpfProj.combinedPfCorpus)}</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Estimated Interest</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(vpfProj.estimatedInterest)}</div>
          </div>
        </div>
      </div>

      {/* NPS Section */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">NPS – National Pension System (Tier I)</h3>
            <div className="card-sub">Market-linked, scenario-based projection (not guaranteed)</div>
          </div>
          <span className={`badge ${npsProj.isValidAllocation ? 'badge-green' : 'badge-rose'}`}>
            {npsProj.isValidAllocation ? (
              <>
                <CheckCircle2 size={13} /> Allocation: 100% (Weighted {npsProj.weightedReturnPct}%)
              </>
            ) : (
              <>
                <AlertTriangle size={13} /> Allocation sums to {npsAllocSum}% (must be 100%)
              </>
            )}
          </span>
        </div>

        <div className="form-grid" style={{ marginBottom: 16 }}>
          <div className="field">
            <label>Existing Tier I Corpus (₹)</label>
            <input type="number" className="input" value={state.nps.existingTier1Corpus} onChange={(e) => onUpdateNps({ existingTier1Corpus: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Monthly Contribution (₹)</label>
            <input type="number" className="input" value={state.nps.monthlyContribution} onChange={(e) => onUpdateNps({ monthlyContribution: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Equity Allocation (%)</label>
            <input type="number" className="input" value={state.nps.equityPct} onChange={(e) => onUpdateNps({ equityPct: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Corporate Debt (%)</label>
            <input type="number" className="input" value={state.nps.corporateDebtPct} onChange={(e) => onUpdateNps({ corporateDebtPct: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Govt Securities (%)</label>
            <input type="number" className="input" value={state.nps.govtSecPct} onChange={(e) => onUpdateNps({ govtSecPct: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Exit Annuity (%)</label>
            <input type="number" className="input" min={40} max={100} value={state.nps.exitAnnuityPct} onChange={(e) => onUpdateNps({ exitAnnuityPct: Math.max(40, Math.min(100, Number(e.target.value) || 40)) })} />
          </div>
        </div>

        <div className="grid-4">
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Projected NPS Corpus</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--emerald)' }}>{formatCompactINR(npsProj.projectedCorpus)}</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Lump-sum at Exit</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(npsProj.lumpSumWithdrawal)}</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Annuity Allocation</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(npsProj.annuityAllocation)}</div>
          </div>
          <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
            <div className="kpi-label">Illustrative Monthly Pension</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{formatINR(npsProj.illustrativeMonthlyPension)}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

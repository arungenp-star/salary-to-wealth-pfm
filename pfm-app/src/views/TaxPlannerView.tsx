import React, { useState } from 'react';
import type { AppState } from '../data/defaultState';
import type { FinancialYear } from '../engine/types';
import { calculateTaxComparison, formatINR } from '../engine/calculations';

export const TaxPlannerView: React.FC<{
  state: AppState;
  onUpdateFinancialYear: (fy: FinancialYear) => void;
}> = ({ state, onUpdateFinancialYear }) => {
  const [existing80C, setExisting80C] = useState(80000);
  const [otherDeductions, setOtherDeductions] = useState(50000);
  const [employerNps, setEmployerNps] = useState(0);

  const employeeEpfVpfAnnual =
    (state.vpf.employeeEpfMonthly + state.vpf.additionalVpfMonthly) * 12;
  const employeeNpsAnnual = state.nps.monthlyContribution * 12;

  const result = calculateTaxComparison(
    {
      financialYear: state.financialYear,
      regime: state.profile.taxRegime,
      annualTaxableSalary: state.profile.annualFixedSalary + state.profile.variableCompensation,
      otherTaxableIncome: 0,
      existing80C,
      employeeEpfVpfAnnual,
      employeeNps80CCD1B: employeeNpsAnnual,
      employerNps80CCD2: employerNps,
      otherDeductionsOldRegime: otherDeductions,
    },
    state.allocation.additionalVpf * 12,
    state.allocation.additionalNps * 12
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Indian Tax Regime Comparison</h3>
            <div className="card-sub">
              Versioned tax ruleset v{result.ruleVersion} · Validate with a qualified tax professional before filing
            </div>
          </div>
          <span className="badge badge-blue">TAX-01</span>
        </div>

        <div className="form-grid" style={{ marginBottom: 18 }}>
          <div className="field">
            <label>Financial Year</label>
            <select className="select" value={state.financialYear} onChange={(e) => onUpdateFinancialYear(e.target.value as FinancialYear)}>
              <option value="FY 2025-26">FY 2025-26</option>
              <option value="FY 2026-27">FY 2026-27</option>
            </select>
          </div>
          <div className="field">
            <label>Existing 80C Investments (₹/yr)</label>
            <input type="number" className="input" value={existing80C} onChange={(e) => setExisting80C(Math.max(0, Number(e.target.value) || 0))} />
          </div>
          <div className="field">
            <label>Employer NPS 80CCD(2) (₹/yr)</label>
            <input type="number" className="input" value={employerNps} onChange={(e) => setEmployerNps(Math.max(0, Number(e.target.value) || 0))} />
          </div>
          <div className="field">
            <label>HRA / 80D / Other Old Regime Deductions (₹/yr)</label>
            <input type="number" className="input" value={otherDeductions} onChange={(e) => setOtherDeductions(Math.max(0, Number(e.target.value) || 0))} />
          </div>
        </div>

        <div className="grid-3">
          <div className="card" style={{ borderColor: result.recommendedRegime === 'new' ? 'var(--emerald)' : 'var(--border)' }}>
            <div className="kpi-label">New Tax Regime</div>
            <div className="kpi-value">{formatINR(result.newRegimeTotalTax)}</div>
            <div className="kpi-meta">Taxable: {formatINR(result.newRegimeTaxableIncome)}</div>
            {result.recommendedRegime === 'new' && (
              <span className="badge badge-green" style={{ marginTop: 8 }}>Lower Tax by {formatINR(result.taxSavingsDifference)}</span>
            )}
          </div>
          <div className="card" style={{ borderColor: result.recommendedRegime === 'old' ? 'var(--emerald)' : 'var(--border)' }}>
            <div className="kpi-label">Old Tax Regime</div>
            <div className="kpi-value">{formatINR(result.oldRegimeTotalTax)}</div>
            <div className="kpi-meta">Taxable: {formatINR(result.oldRegimeTaxableIncome)}</div>
            {result.recommendedRegime === 'old' && (
              <span className="badge badge-green" style={{ marginTop: 8 }}>Lower Tax by {formatINR(result.taxSavingsDifference)}</span>
            )}
          </div>
          <div className="card">
            <div className="kpi-label">Incremental Allocation Tax Impact</div>
            <div style={{ marginTop: 8, fontSize: 13.5 }}>
              <div>Additional VPF ({formatINR(state.allocation.additionalVpf * 12)}/yr): <strong>{formatINR(result.incrementalVpfTaxSaved)} saved</strong></div>
              <div style={{ marginTop: 6 }}>Additional NPS ({formatINR(state.allocation.additionalNps * 12)}/yr): <strong>{formatINR(result.incrementalNpsTaxSaved)} saved</strong></div>
            </div>
            <div className="kpi-meta" style={{ marginTop: 8 }}>
              Under {state.profile.taxRegime.toUpperCase()} regime
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

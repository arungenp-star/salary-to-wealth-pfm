import React, { useState } from 'react';
import type { AppState } from '../data/defaultState';
import { calculateInvestmentProjection, formatCompactINR } from '../engine/calculations';
import { WealthBarChart } from '../components/WealthBarChart';

const PERIODS = [1, 3, 5, 10, 15, 20, 25, 30];

export const WealthSimulatorView: React.FC<{ state: AppState }> = ({ state }) => {
  const [years, setYears] = useState(10);
  const [customReturn, setCustomReturn] = useState(11);

  const existingCorpus =
    state.investments.reduce((s, i) => s + i.existingValue, 0) +
    state.vpf.currentEpfBalance +
    state.nps.existingTier1Corpus;

  const monthlyContribution =
    state.investments.reduce((s, i) => s + i.monthlyContribution, 0) +
    state.allocation.generalInvestment +
    state.allocation.additionalVpf +
    state.allocation.additionalNps;

  const scenarios = [
    { name: 'Conservative', rate: 7.5, color: '#64748b' },
    { name: 'Moderate', rate: 10.5, color: '#2563eb' },
    { name: 'Optimistic', rate: 13.5, color: '#059669' },
    { name: 'Custom', rate: customReturn, color: '#7c3aed' },
  ].map((s) => ({
    ...s,
    result: calculateInvestmentProjection({
      existingCorpus,
      monthlyContribution,
      annualReturnPct: s.rate,
      years,
      annualStepUpPct: state.profile.annualIncrementPct,
      inflationRatePct: state.profile.inflationRatePct,
    }),
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Integrated Wealth Scenario Simulator</h3>
            <div className="card-sub">
              Same contribution schedule ({formatCompactINR(monthlyContribution)}/mo) across all return scenarios.
              No strategy is universally best — outcomes depend on returns, risk, liquidity, and priorities.
            </div>
          </div>
          <span className="badge badge-blue">SIM-01</span>
        </div>

        <div className="form-grid" style={{ marginBottom: 16 }}>
          <div className="field">
            <label>Comparison Horizon (Years)</label>
            <select className="select" value={years} onChange={(e) => setYears(Number(e.target.value))}>
              {PERIODS.map((p) => (
                <option key={p} value={p}>{p} {p === 1 ? 'Year' : 'Years'}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Custom Return Assumption (% p.a.)</label>
            <input type="number" className="input" step={0.5} value={customReturn} onChange={(e) => setCustomReturn(Number(e.target.value) || 0)} />
          </div>
        </div>

        <WealthBarChart
          items={scenarios.map((s) => ({
            label: `${s.name} (${s.rate}%)`,
            value: s.result.projectedCorpus,
            secondaryValue: s.result.inflationAdjustedCorpus,
            color: s.color,
          }))}
          primaryLabel="Projected Nominal Wealth"
          secondaryLabel="Inflation-Adjusted (Today's ₹)"
        />
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Side-by-Side Scenario Comparison ({years} Years)</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Return p.a.</th>
                <th>Total Invested</th>
                <th>Est. Growth</th>
                <th>Projected Corpus</th>
                <th>Today's Purchasing Power</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s) => (
                <tr key={s.name}>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.rate}%</td>
                  <td>{formatCompactINR(s.result.totalContributions)}</td>
                  <td style={{ color: 'var(--emerald)', fontWeight: 600 }}>{formatCompactINR(s.result.estimatedGrowth)}</td>
                  <td style={{ fontWeight: 800 }}>{formatCompactINR(s.result.projectedCorpus)}</td>
                  <td>{formatCompactINR(s.result.inflationAdjustedCorpus)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

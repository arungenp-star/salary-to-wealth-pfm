import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { AppState } from '../data/defaultState';
import type { InvestmentCategory } from '../engine/types';
import { calculateInvestmentProjection, formatCompactINR, formatINR } from '../engine/calculations';
import { WealthBarChart } from '../components/WealthBarChart';

export const InvestmentsView: React.FC<{
  state: AppState;
  onAddInvestment: (item: AppState['investments'][number]) => void;
  onDeleteInvestment: (id: string) => void;
}> = ({ state, onAddInvestment, onDeleteInvestment }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InvestmentCategory>('Mutual funds');
  const [existingValue, setExistingValue] = useState(100000);
  const [monthlyContribution, setMonthlyContribution] = useState(5000);
  const [expectedReturnPct, setExpectedReturnPct] = useState(12);
  const [durationYears, setDurationYears] = useState(10);
  const [annualStepUpPct, setAnnualStepUpPct] = useState(5);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddInvestment({
      id: `inv-${Date.now()}`,
      name: name.trim(),
      category,
      existingValue,
      monthlyContribution,
      frequency: 'monthly',
      expectedReturnPct,
      durationYears,
      annualStepUpPct,
      feePct: 0.2,
    });
    setName('');
  };

  const projections = state.investments.map((inv) => ({
    inv,
    proj: calculateInvestmentProjection({
      existingCorpus: inv.existingValue,
      monthlyContribution: inv.monthlyContribution,
      annualReturnPct: inv.expectedReturnPct,
      years: inv.durationYears,
      annualStepUpPct: inv.annualStepUpPct,
      inflationRatePct: state.profile.inflationRatePct,
      feePct: inv.feePct,
    }),
  }));

  const chartItems = projections.map((p) => ({
    label: p.inv.name.slice(0, 12),
    value: p.proj.projectedCorpus,
    secondaryValue: p.proj.inflationAdjustedCorpus,
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="grid-2">
        <form className="card" onSubmit={handleAdd}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Add Investment</h3>
              <div className="card-sub">Hypothetical projections — assumptions are editable</div>
            </div>
            <span className="badge badge-blue">INV-01</span>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Investment Name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Flexi Cap Fund" required />
            </div>
            <div className="field">
              <label>Category</label>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value as InvestmentCategory)}>
                <option value="Mutual funds">Mutual funds</option>
                <option value="Equity investments">Equity investments</option>
                <option value="Fixed deposits">Fixed deposits</option>
                <option value="Recurring deposits">Recurring deposits</option>
                <option value="Bonds">Bonds</option>
                <option value="Other investments">Other investments</option>
              </select>
            </div>
            <div className="field">
              <label>Existing Value (₹)</label>
              <input type="number" className="input" min={0} value={existingValue} onChange={(e) => setExistingValue(Number(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Monthly SIP / Contribution (₹)</label>
              <input type="number" className="input" min={0} value={monthlyContribution} onChange={(e) => setMonthlyContribution(Number(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Expected Return (% p.a.)</label>
              <input type="number" className="input" step={0.5} value={expectedReturnPct} onChange={(e) => setExpectedReturnPct(Number(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Duration (Years)</label>
              <input type="number" className="input" min={1} max={40} value={durationYears} onChange={(e) => setDurationYears(Math.max(1, Number(e.target.value) || 1))} />
            </div>
            <div className="field">
              <label>Annual Step-up (%)</label>
              <input type="number" className="input" min={0} max={50} value={annualStepUpPct} onChange={(e) => setAnnualStepUpPct(Number(e.target.value) || 0)} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
            <Plus size={15} /> Add Investment
          </button>
        </form>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Projected vs Inflation-Adjusted Corpus</h3>
              <div className="card-sub">Assumed inflation: {state.profile.inflationRatePct}% p.a.</div>
            </div>
          </div>
          {chartItems.length > 0 ? (
            <WealthBarChart
              items={chartItems}
              primaryLabel="Nominal Corpus"
              secondaryLabel="Today's Purchasing Power"
            />
          ) : (
            <p className="card-sub">No investments added yet.</p>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Investment Portfolio & Projections</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Investment</th>
                <th>Existing</th>
                <th>Monthly</th>
                <th>Return / Step-up</th>
                <th>Projected Corpus</th>
                <th>Inflation-Adjusted</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {projections.map(({ inv, proj }) => (
                <tr key={inv.id}>
                  <td>
                    <strong>{inv.name}</strong>
                    <div className="card-sub">{inv.category} · {inv.durationYears} yrs</div>
                  </td>
                  <td>{formatINR(inv.existingValue)}</td>
                  <td>{formatINR(inv.monthlyContribution)}</td>
                  <td>{inv.expectedReturnPct}% / {inv.annualStepUpPct}%</td>
                  <td style={{ fontWeight: 700, color: 'var(--emerald)' }}>{formatCompactINR(proj.projectedCorpus)}</td>
                  <td>{formatCompactINR(proj.inflationAdjustedCorpus)}</td>
                  <td>
                    <button type="button" className="btn btn-sm" onClick={() => onDeleteInvestment(inv.id)}>
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

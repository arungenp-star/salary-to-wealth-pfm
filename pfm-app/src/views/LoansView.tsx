import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { AppState } from '../data/defaultState';
import type { LoanType, ReleasedEmiTarget } from '../engine/types';
import { formatCompactINR, formatINR, simulateLoanPrepayment } from '../engine/calculations';

export const LoansView: React.FC<{
  state: AppState;
  onAddLoan: (loan: AppState['loans'][number]) => void;
  onDeleteLoan: (id: string) => void;
}> = ({ state, onAddLoan, onDeleteLoan }) => {
  const [selectedLoanId, setSelectedLoanId] = useState(state.loans[0]?.id ?? '');
  const [extraMonthly, setExtraMonthly] = useState(state.allocation.extraEmiPrepayment);
  const [lumpSum, setLumpSum] = useState(100000);
  const [mode, setMode] = useState<'tenure_reduction' | 'emi_reduction'>('tenure_reduction');
  const [releasedTarget, setReleasedTarget] = useState<ReleasedEmiTarget>('general_investment');

  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<LoanType>('Personal loan');
  const [newPrincipal, setNewPrincipal] = useState(300000);
  const [newRate, setNewRate] = useState(11.5);
  const [newEmi, setNewEmi] = useState(8500);

  const activeLoan = state.loans.find((l) => l.id === selectedLoanId) ?? state.loans[0];
  const sim = activeLoan
    ? simulateLoanPrepayment({
        loan: activeLoan,
        extraMonthlyPrepayment: extraMonthly,
        oneTimeLumpSum: lumpSum,
        lumpSumMonth: 1,
        mode,
      })
    : null;

  const handleAddLoan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || newPrincipal <= 0 || newEmi <= 0) return;
    onAddLoan({
      id: `loan-${Date.now()}`,
      name: newName.trim(),
      type: newType,
      originalPrincipal: newPrincipal,
      currentPrincipal: newPrincipal,
      annualRatePct: newRate,
      emiAmount: newEmi,
      remainingTenureMonths: Math.ceil(newPrincipal / newEmi),
      interestType: 'fixed',
      debitDate: 5,
      prepaymentChargePct: 2,
      repaymentMethod: 'NACH',
    });
    setNewName('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">EMI Prepayment Simulator</h3>
            <div className="card-sub">Simulate extra monthly or lump-sum prepayments without initiating actual transactions</div>
          </div>
          <span className="badge badge-blue">DEBT-01</span>
        </div>

        {activeLoan && sim ? (
          <>
            <div className="form-grid" style={{ marginBottom: 16 }}>
              <div className="field">
                <label>Select Loan</label>
                <select className="select" value={activeLoan.id} onChange={(e) => setSelectedLoanId(e.target.value)}>
                  {state.loans.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({formatCompactINR(l.currentPrincipal)} @ {l.annualRatePct}%)
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Extra Monthly Prepayment (₹)</label>
                <input type="number" className="input" min={0} step={500} value={extraMonthly} onChange={(e) => setExtraMonthly(Math.max(0, Number(e.target.value) || 0))} />
              </div>
              <div className="field">
                <label>One-time Lump Sum (₹)</label>
                <input type="number" className="input" min={0} step={10000} value={lumpSum} onChange={(e) => setLumpSum(Math.max(0, Number(e.target.value) || 0))} />
              </div>
              <div className="field">
                <label>Prepayment Mode</label>
                <select className="select" value={mode} onChange={(e) => setMode(e.target.value as 'tenure_reduction' | 'emi_reduction')}>
                  <option value="tenure_reduction">Tenure Reduction</option>
                  <option value="emi_reduction">EMI Reduction</option>
                </select>
              </div>
            </div>

            <div className="grid-4">
              <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
                <div className="kpi-label">Interest Saved</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--emerald)' }}>{formatCompactINR(sim.interestSaved)}</div>
              </div>
              <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
                <div className="kpi-label">Tenure Reduced</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{sim.monthsSaved} months</div>
                <div className="kpi-meta">{sim.originalTenureMonths} → {sim.newTenureMonths} mos</div>
              </div>
              <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
                <div className="kpi-label">Prepayment Fees</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{formatINR(sim.prepaymentFeesPaid)}</div>
              </div>
              <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
                <div className="kpi-label">Released EMI Target</div>
                <select className="select" style={{ marginTop: 4 }} value={releasedTarget} onChange={(e) => setReleasedTarget(e.target.value as ReleasedEmiTarget)}>
                  <option value="general_investment">General Investments</option>
                  <option value="vpf">VPF</option>
                  <option value="nps">NPS</option>
                  <option value="emergency_fund">Emergency Savings</option>
                  <option value="another_loan">Another Loan</option>
                  <option value="discretionary_spending">Discretionary Spending</option>
                </select>
              </div>
            </div>
          </>
        ) : (
          <p className="card-sub">Add a loan below to run prepayment simulations.</p>
        )}
      </div>

      <div className="grid-2">
        <form className="card" onSubmit={handleAddLoan}>
          <div className="card-header">
            <h3 className="card-title">Add Loan</h3>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Loan Name</label>
              <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g., Car Loan" required />
            </div>
            <div className="field">
              <label>Loan Type</label>
              <select className="select" value={newType} onChange={(e) => setNewType(e.target.value as LoanType)}>
                <option value="Home loan">Home loan</option>
                <option value="Personal loan">Personal loan</option>
                <option value="Vehicle loan">Vehicle loan</option>
                <option value="Education loan">Education loan</option>
                <option value="Consumer durable loan">Consumer durable loan</option>
                <option value="Credit card instalment loan">Credit card instalment loan</option>
              </select>
            </div>
            <div className="field">
              <label>Outstanding Principal (₹)</label>
              <input type="number" className="input" min={1000} value={newPrincipal} onChange={(e) => setNewPrincipal(Number(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Annual Interest Rate (%)</label>
              <input type="number" className="input" step={0.1} value={newRate} onChange={(e) => setNewRate(Number(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Monthly EMI (₹)</label>
              <input type="number" className="input" min={500} value={newEmi} onChange={(e) => setNewEmi(Number(e.target.value) || 0)} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
            <Plus size={15} /> Add Loan
          </button>
        </form>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Active Loans</h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Loan</th>
                  <th>Outstanding</th>
                  <th>Rate</th>
                  <th>EMI</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {state.loans.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <strong>{l.name}</strong>
                      <div className="card-sub">{l.type}</div>
                    </td>
                    <td>{formatCompactINR(l.currentPrincipal)}</td>
                    <td>{l.annualRatePct}%</td>
                    <td>{formatINR(l.emiAmount)}</td>
                    <td>
                      <button type="button" className="btn btn-sm" onClick={() => onDeleteLoan(l.id)}>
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
    </div>
  );
};

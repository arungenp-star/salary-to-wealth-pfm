import React from 'react';
import { AlertTriangle, CheckCircle2, TrendingUp, Wallet } from 'lucide-react';
import type { AppState } from '../data/defaultState';
import {
  CALCULATION_VERSION,
  calculateAvailableSpending,
  calculateInvestmentProjection,
  calculateNpsProjection,
  calculateVpfProjection,
  formatCompactINR,
  formatINR,
  validateAllocation,
} from '../engine/calculations';
import { WealthBarChart } from '../components/WealthBarChart';

export const DashboardView: React.FC<{
  state: AppState;
  onUpdateAllocation: (key: keyof AppState['allocation'], value: number) => void;
}> = ({ state, onUpdateAllocation }) => {
  const cashFlow = calculateAvailableSpending({
    monthlyTakeHome: state.profile.monthlyTakeHome,
    incomes: state.incomes,
    expenses: state.expenses,
    loans: state.loans,
    emergencyFund: state.emergencyFund,
    investments: state.investments,
    otherCommitments: state.otherCommitments,
  });

  const allocStatus = validateAllocation(state.allocation, cashFlow.availableSpending);

  const totalDebt = state.loans.reduce((s, l) => s + l.currentPrincipal, 0);
  const currentInvCorpus = state.investments.reduce((s, i) => s + i.existingValue, 0);
  const currentRetCorpus = state.vpf.currentEpfBalance + state.nps.existingTier1Corpus;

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

  const inv5Yr = state.investments.reduce(
    (s, inv) =>
      s +
      calculateInvestmentProjection({
        existingCorpus: inv.existingValue,
        monthlyContribution: inv.monthlyContribution,
        annualReturnPct: inv.expectedReturnPct,
        years: 5,
        annualStepUpPct: inv.annualStepUpPct,
        inflationRatePct: state.profile.inflationRatePct,
        feePct: inv.feePct,
      }).projectedCorpus,
    0
  );

  const inv10Yr = state.investments.reduce(
    (s, inv) =>
      s +
      calculateInvestmentProjection({
        existingCorpus: inv.existingValue,
        monthlyContribution: inv.monthlyContribution,
        annualReturnPct: inv.expectedReturnPct,
        years: 10,
        annualStepUpPct: inv.annualStepUpPct,
        inflationRatePct: state.profile.inflationRatePct,
        feePct: inv.feePct,
      }).projectedCorpus,
    0
  );

  // Category-wise expense chart data
  const categoryTotals = new Map<string, number>();
  for (const exp of state.expenses) {
    if (exp.category === 'EMI payments') continue;
    categoryTotals.set(exp.category, (categoryTotals.get(exp.category) ?? 0) + exp.amount);
  }
  const expenseChartItems = Array.from(categoryTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, value]) => ({ label: label.split(' ')[0], value, color: '#3b82f6' }));

  const emergencyTarget =
    Math.max(1, cashFlow.essentialExpenses + cashFlow.emiObligations) *
    state.emergencyFund.targetMonths;
  const emergencyPct = Math.min(
    100,
    Math.round((state.emergencyFund.currentSavings / emergencyTarget) * 100)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {cashFlow.hasShortfall && (
        <div className="alert alert-rose">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Available Spending Shortfall: {formatINR(cashFlow.shortfallAmount)}</strong> — Your
            committed expenses, EMIs, and planned savings exceed your usable monthly income.
          </div>
        </div>
      )}

      {/* Section A: Monthly Money Position */}
      <div className="grid-4">
        <div className="card">
          <div className="kpi-label">Usable Monthly Income</div>
          <div className="kpi-value">{formatINR(cashFlow.totalUsableIncome)}</div>
          <div className="kpi-meta">
            Take-home {formatINR(cashFlow.monthlyTakeHome)} + Other {formatINR(cashFlow.otherUsableIncome)}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Essential & EMI Outflows</div>
          <div className="kpi-value">
            {formatINR(cashFlow.essentialExpenses + cashFlow.emiObligations + cashFlow.otherCommitments)}
          </div>
          <div className="kpi-meta">
            Expenses {formatINR(cashFlow.essentialExpenses)} · EMIs {formatINR(cashFlow.emiObligations)}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Available Spending</div>
          <div
            className="kpi-value"
            style={{ color: cashFlow.hasShortfall ? 'var(--rose)' : 'var(--emerald)' }}
          >
            {formatINR(cashFlow.availableSpending)}
          </div>
          <div className="kpi-meta">
            After {formatINR(cashFlow.existingInvestmentCommitments + cashFlow.plannedEmergencyContribution)} planned savings
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Emergency Fund Status</div>
          <div className="kpi-value">{emergencyPct}%</div>
          <div className="progress-track" style={{ marginTop: 6 }}>
            <div
              className="progress-fill"
              style={{
                width: `${emergencyPct}%`,
                background: emergencyPct >= 100 ? 'var(--emerald)' : 'var(--amber)',
              }}
            />
          </div>
          <div className="kpi-meta" style={{ marginTop: 4 }}>
            {formatCompactINR(state.emergencyFund.currentSavings)} / {formatCompactINR(emergencyTarget)}
          </div>
        </div>
      </div>

      {/* Section B & C: Where Money Goes + Financial Allocation Engine */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Where Your Money Goes</h3>
              <div className="card-sub">Top expense categories this month</div>
            </div>
            <span className="badge badge-blue">Tracked: {formatINR(cashFlow.totalTrackedExpenses)}</span>
          </div>
          {expenseChartItems.length > 0 ? (
            <WealthBarChart items={expenseChartItems} height={190} />
          ) : (
            <p className="card-sub">No expenses recorded yet.</p>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Financial Allocation Engine</h3>
              <div className="card-sub">Allocate your {formatINR(cashFlow.availableSpending)} available money</div>
            </div>
            <span className={`badge ${allocStatus.isValid ? 'badge-green' : 'badge-rose'}`}>
              {allocStatus.isValid ? (
                <>
                  <CheckCircle2 size={13} /> Unallocated: {formatINR(allocStatus.remaining)}
                </>
              ) : (
                <>
                  <AlertTriangle size={13} /> Exceeds by {formatINR(Math.abs(allocStatus.remaining))}
                </>
              )}
            </span>
          </div>
          <div className="form-grid">
            {(
              [
                ['discretionarySpending', 'Discretionary Spending'],
                ['generalInvestment', 'General Investments'],
                ['additionalVpf', 'Additional VPF'],
                ['additionalNps', 'Additional NPS'],
                ['extraEmiPrepayment', 'Extra EMI Prepayment'],
                ['emergencyFund', 'Emergency Fund'],
              ] as const
            ).map(([key, label]) => (
              <div className="field" key={key}>
                <label>{label} (₹)</label>
                <input
                  type="number"
                  className="input"
                  min={0}
                  step={500}
                  value={state.allocation[key]}
                  onChange={(e) => onUpdateAllocation(key, Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section D & E: Wealth & Debt + Future Financial Position */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Wealth & Debt Snapshot</h3>
              <div className="card-sub">Accessible vs Restricted Retirement Wealth</div>
            </div>
            <Wallet size={18} color="var(--primary)" />
          </div>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr>
                  <td>Accessible Investment Corpus</td>
                  <td style={{ fontWeight: 700, textAlign: 'right' }}>{formatINR(currentInvCorpus + state.emergencyFund.currentSavings)}</td>
                </tr>
                <tr>
                  <td>Restricted Retirement Corpus (EPF + NPS)</td>
                  <td style={{ fontWeight: 700, textAlign: 'right' }}>{formatINR(currentRetCorpus)}</td>
                </tr>
                <tr>
                  <td>Outstanding Loans</td>
                  <td style={{ fontWeight: 700, textAlign: 'right', color: 'var(--rose)' }}>-{formatINR(totalDebt)}</td>
                </tr>
                <tr>
                  <td><strong>Current Net Wealth</strong></td>
                  <td style={{ fontWeight: 800, textAlign: 'right', color: 'var(--emerald)' }}>
                    {formatINR(currentInvCorpus + state.emergencyFund.currentSavings + currentRetCorpus - totalDebt)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Future Financial Position (Estimates)</h3>
              <div className="card-sub">Engine v{CALCULATION_VERSION} · Not guaranteed returns</div>
            </div>
            <TrendingUp size={18} color="var(--emerald)" />
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
              <div className="kpi-label">5-Year Investment</div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(inv5Yr)}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
              <div className="kpi-label">10-Year Investment</div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(inv10Yr)}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
              <div className="kpi-label">Retirement PF (Age {state.profile.retirementAge})</div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(vpfProj.combinedPfCorpus)}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8 }}>
              <div className="kpi-label">Retirement NPS</div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{formatCompactINR(npsProj.projectedCorpus)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

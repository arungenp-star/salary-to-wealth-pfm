import React, { useState } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import type { AppState } from '../data/defaultState';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '../engine/types';
import { formatINR } from '../engine/calculations';

export const BudgetsView: React.FC<{
  state: AppState;
  onAddBudget: (item: AppState['budgets'][number]) => void;
  onUpdateBudgetAmount: (id: string, plannedAmount: number) => void;
}> = ({ state, onAddBudget, onUpdateBudgetAmount }) => {
  const [category, setCategory] = useState<ExpenseCategory>('Shopping');
  const [plannedAmount, setPlannedAmount] = useState(5000);
  const [carryForward, setCarryForward] = useState(false);

  const actualByCat = new Map<string, number>();
  for (const exp of state.expenses) {
    actualByCat.set(exp.category, (actualByCat.get(exp.category) ?? 0) + exp.amount);
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (plannedAmount <= 0) return;
    onAddBudget({
      id: `bud-${Date.now()}`,
      category,
      plannedAmount,
      mode: 'fixed',
      carryForward,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <form className="card" onSubmit={handleAdd}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Create Category Budget</h3>
            <div className="card-sub">Budget allocations are not treated as actual expenses until spent</div>
          </div>
          <span className="badge badge-blue">BUD-01</span>
        </div>
        <div className="form-grid">
          <div className="field">
            <label>Category</label>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Monthly Planned Budget (₹)</label>
            <input type="number" className="input" min={100} step={500} value={plannedAmount} onChange={(e) => setPlannedAmount(Number(e.target.value) || 0)} />
          </div>
          <div className="field" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <input type="checkbox" checked={carryForward} onChange={(e) => setCarryForward(e.target.checked)} />
              Carry forward unused budget
            </label>
          </div>
        </div>
        <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
          <Plus size={15} /> Save Budget
        </button>
      </form>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Monthly Budget Utilisation</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {state.budgets.map((b) => {
            const actual = actualByCat.get(b.category) ?? 0;
            const pct = Math.min(100, Math.round((actual / Math.max(1, b.plannedAmount)) * 100));
            const isOver = actual > b.plannedAmount;
            return (
              <div key={b.id} style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <strong>{b.category}</strong>{' '}
                    {b.carryForward && <span className="badge badge-blue">Carry-forward</span>}
                    {isOver && (
                      <span className="badge badge-rose" style={{ marginLeft: 6 }}>
                        <AlertTriangle size={12} /> Overrun by {formatINR(actual - b.plannedAmount)}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="card-sub">
                      Spent: <strong>{formatINR(actual)}</strong> /
                    </span>
                    <input
                      type="number"
                      className="input"
                      style={{ width: 120 }}
                      value={b.plannedAmount}
                      onChange={(e) => onUpdateBudgetAmount(b.id, Math.max(1, Number(e.target.value) || 1))}
                    />
                  </div>
                </div>
                <div className="progress-track" style={{ marginTop: 10 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${pct}%`,
                      background: isOver ? 'var(--rose)' : pct > 80 ? 'var(--amber)' : 'var(--emerald)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

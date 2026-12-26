import React, { useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import type { AppState } from '../data/defaultState';
import { EXPENSE_CATEGORIES, type ExpenseCategory, type IncomeCategory } from '../engine/types';
import { formatINR } from '../engine/calculations';

export const IncomeExpenseView: React.FC<{
  state: AppState;
  onAddIncome: (item: AppState['incomes'][number]) => void;
  onDeleteIncome: (id: string) => void;
  onAddExpense: (item: AppState['expenses'][number]) => void;
  onDeleteExpense: (id: string) => void;
}> = ({ state, onAddIncome, onDeleteIncome, onAddExpense, onDeleteExpense }) => {
  const [incSource, setIncSource] = useState('');
  const [incAmount, setIncAmount] = useState(5000);
  const [incCategory, setIncCategory] = useState<IncomeCategory>('freelance');
  const [incFreq, setIncFreq] = useState<'monthly' | 'annual' | 'onetime'>('monthly');
  const [incRestricted, setIncRestricted] = useState(false);

  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState(1500);
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Groceries');
  const [expEssential, setExpEssential] = useState(true);

  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incSource.trim() || incAmount <= 0) return;
    onAddIncome({
      id: `inc-${Date.now()}`,
      source: incSource.trim(),
      category: incCategory,
      amount: incAmount,
      frequency: incFreq,
      date: new Date().toISOString().slice(0, 10),
      isRestrictedReimbursement: incCategory === 'reimbursement' ? incRestricted : false,
    });
    setIncSource('');
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expDesc.trim() || expAmount <= 0) return;
    onAddExpense({
      id: `exp-${Date.now()}`,
      category: expCategory,
      amount: expAmount,
      date: new Date().toISOString().slice(0, 10),
      description: expDesc.trim(),
      isRecurring: false,
      isEssential: expEssential,
    });
    setExpDesc('');
  };

  const exportCsv = () => {
    const rows = [
      ['Type', 'Category', 'Description', 'Amount (INR)', 'Date'],
      ...state.incomes.map((i) => ['Income', i.category, i.source, String(i.amount), i.date]),
      ...state.expenses.map((e) => ['Expense', e.category, e.description, String(e.amount), e.date]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pfm-transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="grid-2">
        <form className="card" onSubmit={handleAddIncome}>
          <div className="card-header">
            <h3 className="card-title">Add Income</h3>
            <span className="badge badge-green">INC-01</span>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Source</label>
              <input className="input" value={incSource} onChange={(e) => setIncSource(e.target.value)} placeholder="e.g., Freelance Project" required />
            </div>
            <div className="field">
              <label>Category</label>
              <select className="select" value={incCategory} onChange={(e) => setIncCategory(e.target.value as IncomeCategory)}>
                <option value="salary">Salary</option>
                <option value="bonus">Bonus / Incentives</option>
                <option value="rental">Rental Income</option>
                <option value="interest">Interest Income</option>
                <option value="freelance">Freelance / Other</option>
                <option value="reimbursement">Reimbursement</option>
                <option value="onetime">One-time Receipt</option>
              </select>
            </div>
            <div className="field">
              <label>Amount (₹)</label>
              <input type="number" className="input" min={1} value={incAmount} onChange={(e) => setIncAmount(Number(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Frequency</label>
              <select className="select" value={incFreq} onChange={(e) => setIncFreq(e.target.value as 'monthly' | 'annual' | 'onetime')}>
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
                <option value="onetime">One-time</option>
              </select>
            </div>
          </div>
          {incCategory === 'reimbursement' && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 13 }}>
              <input type="checkbox" checked={incRestricted} onChange={(e) => setIncRestricted(e.target.checked)} />
              Restricted expense reimbursement (exclude from usable income)
            </label>
          )}
          <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
            <Plus size={15} /> Add Income
          </button>
        </form>

        <form className="card" onSubmit={handleAddExpense}>
          <div className="card-header">
            <h3 className="card-title">Add Expense</h3>
            <span className="badge badge-blue">EXP-01</span>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Description</label>
              <input className="input" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="e.g., BigBasket Groceries" required />
            </div>
            <div className="field">
              <label>Category</label>
              <select className="select" value={expCategory} onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Amount (₹)</label>
              <input type="number" className="input" min={1} value={expAmount} onChange={(e) => setExpAmount(Number(e.target.value) || 0)} />
            </div>
            <div className="field" style={{ display: 'flex', alignItems: 'flex-end' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <input type="checkbox" checked={expEssential} onChange={(e) => setExpEssential(e.target.checked)} />
                Essential expense
              </label>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
            <Plus size={15} /> Add Expense
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Recorded Income & Expenses</h3>
            <div className="card-sub">EMI payments in Expenses are excluded from Available Spending if tracked under Loans & EMIs</div>
          </div>
          <button type="button" className="btn btn-sm" onClick={exportCsv}>
            <Download size={14} /> Export CSV
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Category</th>
                <th>Description / Source</th>
                <th>Amount</th>
                <th>Tag</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {state.incomes.map((inc) => (
                <tr key={inc.id}>
                  <td><span className="badge badge-green">Income</span></td>
                  <td>{inc.category}</td>
                  <td>{inc.source}</td>
                  <td style={{ fontWeight: 700 }}>{formatINR(inc.amount)}</td>
                  <td>{inc.isRestrictedReimbursement ? <span className="badge badge-amber">Restricted Reimb.</span> : inc.frequency}</td>
                  <td>
                    <button type="button" className="btn btn-sm" onClick={() => onDeleteIncome(inc.id)} aria-label="Delete income">
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {state.expenses.map((exp) => (
                <tr key={exp.id}>
                  <td><span className="badge badge-rose">Expense</span></td>
                  <td>{exp.category}</td>
                  <td>{exp.description}</td>
                  <td style={{ fontWeight: 700 }}>{formatINR(exp.amount)}</td>
                  <td>{exp.isEssential ? <span className="badge badge-blue">Essential</span> : <span className="badge">Discretionary</span>}</td>
                  <td>
                    <button type="button" className="btn btn-sm" onClick={() => onDeleteExpense(exp.id)} aria-label="Delete expense">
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

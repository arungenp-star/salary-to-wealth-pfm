import React from 'react';
import { Download, RotateCcw } from 'lucide-react';
import type { AppState } from '../data/defaultState';
import type { TaxRegime } from '../engine/types';

export const ReportsSettingsView: React.FC<{
  state: AppState;
  onUpdateProfile: (patch: Partial<AppState['profile']>) => void;
  onReset: () => void;
}> = ({ state, onUpdateProfile, onReset }) => {
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'salary-to-wealth-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">User Profile & Financial Assumptions</h3>
            <div className="card-sub">All assumptions are editable and immediately reflected across the calculation engine</div>
          </div>
          <span className="badge badge-blue">USR-01</span>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Full Name</label>
            <input className="input" value={state.profile.name} onChange={(e) => onUpdateProfile({ name: e.target.value })} />
          </div>
          <div className="field">
            <label>Email / Mobile</label>
            <input className="input" value={state.profile.contact} onChange={(e) => onUpdateProfile({ contact: e.target.value })} />
          </div>
          <div className="field">
            <label>Current Age</label>
            <input type="number" className="input" min={18} max={75} value={state.profile.age} onChange={(e) => onUpdateProfile({ age: Math.max(18, Number(e.target.value) || 18) })} />
          </div>
          <div className="field">
            <label>Retirement Age</label>
            <input type="number" className="input" min={40} max={80} value={state.profile.retirementAge} onChange={(e) => onUpdateProfile({ retirementAge: Math.max(40, Number(e.target.value) || 60) })} />
          </div>
          <div className="field">
            <label>Monthly Take-Home Salary (₹)</label>
            <input type="number" className="input" min={0} step={1000} value={state.profile.monthlyTakeHome} onChange={(e) => onUpdateProfile({ monthlyTakeHome: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Annual Fixed Salary (₹)</label>
            <input type="number" className="input" min={0} step={10000} value={state.profile.annualFixedSalary} onChange={(e) => onUpdateProfile({ annualFixedSalary: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
          <div className="field">
            <label>Tax Regime</label>
            <select className="select" value={state.profile.taxRegime} onChange={(e) => onUpdateProfile({ taxRegime: e.target.value as TaxRegime })}>
              <option value="new">New Tax Regime</option>
              <option value="old">Old Tax Regime</option>
            </select>
          </div>
          <div className="field">
            <label>Inflation Assumption (% p.a.)</label>
            <input type="number" className="input" step={0.5} value={state.profile.inflationRatePct} onChange={(e) => onUpdateProfile({ inflationRatePct: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Data Export & Reset</h3>
            <div className="card-sub">Your data is stored locally in your browser</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={exportJson}>
            <Download size={15} /> Export Full Financial Data (JSON)
          </button>
          <button type="button" className="btn" onClick={onReset}>
            <RotateCcw size={15} /> Reset to PRD Sample Data
          </button>
        </div>
      </div>
    </div>
  );
};

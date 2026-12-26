import { useEffect, useState } from 'react';
import {
  Calculator,
  CreditCard,
  FileText,
  Landmark,
  LayoutDashboard,
  Link2,
  PieChart,
  Receipt,
  Settings,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { DEFAULT_APP_STATE, type AppState } from './data/defaultState';
import { CALCULATION_VERSION } from './engine/calculations';
import { DashboardView } from './views/DashboardView';
import { IncomeExpenseView } from './views/IncomeExpenseView';
import { BudgetsView } from './views/BudgetsView';
import { LoansView } from './views/LoansView';
import { InvestmentsView } from './views/InvestmentsView';
import { VpfNpsView } from './views/VpfNpsView';
import { WealthSimulatorView } from './views/WealthSimulatorView';
import { TaxPlannerView } from './views/TaxPlannerView';
import { RetirementEmergencyView } from './views/RetirementEmergencyView';
import { ReportsSettingsView } from './views/ReportsSettingsView';
import { DataConnectionsView } from './views/DataConnectionsView';

const STORAGE_KEY = 'pfm_salary_to_wealth_v1';

type NavTab =
  | 'dashboard'
  | 'income_expenses'
  | 'budgets'
  | 'loans'
  | 'investments'
  | 'vpf_nps'
  | 'simulator'
  | 'tax'
  | 'retirement'
  | 'connections'
  | 'settings';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Home Dashboard', icon: LayoutDashboard },
  { id: 'connections', label: 'Data & Accounts', icon: Link2 },
  { id: 'income_expenses', label: 'Income & Expenses', icon: Receipt },
  { id: 'budgets', label: 'Budgets', icon: PieChart },
  { id: 'loans', label: 'Loans & EMIs', icon: CreditCard },
  { id: 'investments', label: 'Investments', icon: TrendingUp },
  { id: 'vpf_nps', label: 'VPF & NPS', icon: Landmark },
  { id: 'simulator', label: 'Wealth Simulator', icon: Calculator },
  { id: 'tax', label: 'Tax Planner', icon: FileText },
  { id: 'retirement', label: 'Retirement & Emergency', icon: ShieldAlert },
  { id: 'settings', label: 'Reports & Settings', icon: Settings },
];

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [state, setState] = useState<AppState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as AppState;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_APP_STATE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab)!;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">₹</div>
          <div>
            <div className="brand-title">Salary-to-Wealth</div>
            <div className="brand-sub">Personal Finance Manager</div>
          </div>
        </div>
        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <h1>{activeNav.label}</h1>
            <p>
              {state.profile.name} · {state.profile.taxRegime.toUpperCase()} Tax Regime · Engine v{CALCULATION_VERSION}
            </p>
          </div>
          <div className="topbar-actions">
            <span className="badge badge-blue">INR (₹)</span>
          </div>
        </header>

        <main className="content">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              onUpdateAllocation={(key, value) =>
                setState((s) => ({ ...s, allocation: { ...s.allocation, [key]: value } }))
              }
            />
          )}
          {activeTab === 'income_expenses' && (
            <IncomeExpenseView
              state={state}
              onAddIncome={(item) => setState((s) => ({ ...s, incomes: [item, ...s.incomes] }))}
              onDeleteIncome={(id) =>
                setState((s) => ({ ...s, incomes: s.incomes.filter((i) => i.id !== id) }))
              }
              onAddExpense={(item) => setState((s) => ({ ...s, expenses: [item, ...s.expenses] }))}
              onDeleteExpense={(id) =>
                setState((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) }))
              }
            />
          )}
          {activeTab === 'budgets' && (
            <BudgetsView
              state={state}
              onAddBudget={(item) => setState((s) => ({ ...s, budgets: [...s.budgets, item] }))}
              onUpdateBudgetAmount={(id, plannedAmount) =>
                setState((s) => ({
                  ...s,
                  budgets: s.budgets.map((b) => (b.id === id ? { ...b, plannedAmount } : b)),
                }))
              }
            />
          )}
          {activeTab === 'loans' && (
            <LoansView
              state={state}
              onAddLoan={(loan) => setState((s) => ({ ...s, loans: [...s.loans, loan] }))}
              onDeleteLoan={(id) =>
                setState((s) => ({ ...s, loans: s.loans.filter((l) => l.id !== id) }))
              }
            />
          )}
          {activeTab === 'investments' && (
            <InvestmentsView
              state={state}
              onAddInvestment={(item) =>
                setState((s) => ({ ...s, investments: [...s.investments, item] }))
              }
              onDeleteInvestment={(id) =>
                setState((s) => ({ ...s, investments: s.investments.filter((i) => i.id !== id) }))
              }
            />
          )}
          {activeTab === 'vpf_nps' && (
            <VpfNpsView
              state={state}
              onUpdateVpf={(patch) => setState((s) => ({ ...s, vpf: { ...s.vpf, ...patch } }))}
              onUpdateNps={(patch) => setState((s) => ({ ...s, nps: { ...s.nps, ...patch } }))}
            />
          )}
          {activeTab === 'simulator' && <WealthSimulatorView state={state} />}
          {activeTab === 'tax' && (
            <TaxPlannerView
              state={state}
              onUpdateFinancialYear={(financialYear) => setState((s) => ({ ...s, financialYear }))}
            />
          )}
          {activeTab === 'retirement' && (
            <RetirementEmergencyView
              state={state}
              onUpdateEmergency={(patch) =>
                setState((s) => ({ ...s, emergencyFund: { ...s.emergencyFund, ...patch } }))
              }
            />
          )}
          {activeTab === 'connections' && (
            <DataConnectionsView
              state={state}
              onUpdateProfile={(patch) =>
                setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
              }
              onUpdateIdCard={(patch) =>
                setState((s) => ({ ...s, idCard: { ...s.idCard, ...patch } }))
              }
              onAddAccount={(acc) =>
                setState((s) => ({ ...s, linkedAccounts: [...s.linkedAccounts, acc] }))
              }
              onDeleteAccount={(id) =>
                setState((s) => ({
                  ...s,
                  linkedAccounts: s.linkedAccounts.filter((a) => a.id !== id),
                }))
              }
              onSyncAccount={(acc) => {
                const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
                setState((s) => {
                  const updatedAccounts = s.linkedAccounts.map((a) =>
                    a.id === acc.id ? { ...a, lastSyncedAt: now } : a
                  );
                  if (acc.accountType === 'Credit Card') {
                    const newExpId = `exp-sync-${acc.id}`;
                    const exists = s.expenses.some((e) => e.id === newExpId);
                    return {
                      ...s,
                      linkedAccounts: updatedAccounts,
                      expenses: exists
                        ? s.expenses
                        : [
                            {
                              id: newExpId,
                              category: 'Dining and entertainment',
                              amount: 2250,
                              date: new Date().toISOString().slice(0, 10),
                              description: `${acc.institutionName} (${acc.maskedNumber}) Live Sync`,
                              isRecurring: false,
                              isEssential: false,
                            },
                            ...s.expenses,
                          ],
                    };
                  }
                  if (acc.accountType === 'Savings Account') {
                    return {
                      ...s,
                      linkedAccounts: updatedAccounts,
                      emergencyFund: {
                        ...s.emergencyFund,
                        currentSavings: s.emergencyFund.currentSavings + 10000,
                      },
                    };
                  }
                  return { ...s, linkedAccounts: updatedAccounts };
                });
                return `Synced ${acc.institutionName} (${acc.accountType})`;
              }}
            />
          )}
          {activeTab === 'settings' && (
            <ReportsSettingsView
              state={state}
              onUpdateProfile={(patch) =>
                setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
              }
              onReset={() => setState(DEFAULT_APP_STATE)}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;

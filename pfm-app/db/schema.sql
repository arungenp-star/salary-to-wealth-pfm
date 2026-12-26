-- Salary-to-Wealth Personal Finance Manager (PRD Section 20 Data Model)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  age INTEGER NOT NULL,
  dob TEXT NOT NULL,
  employment_status TEXT NOT NULL,
  employer_name TEXT,
  monthly_take_home REAL NOT NULL,
  annual_fixed_salary REAL NOT NULL,
  variable_compensation REAL NOT NULL,
  salary_credit_date INTEGER NOT NULL,
  tax_regime TEXT NOT NULL,
  retirement_age INTEGER NOT NULL,
  annual_increment_pct REAL NOT NULL,
  inflation_rate_pct REAL NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS incomes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  source TEXT NOT NULL,
  category TEXT NOT NULL,
  amount REAL NOT NULL,
  frequency TEXT NOT NULL,
  date TEXT NOT NULL,
  is_restricted_reimbursement INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  category TEXT NOT NULL,
  amount REAL NOT NULL,
  date TEXT NOT NULL,
  description TEXT NOT NULL,
  is_recurring INTEGER DEFAULT 0,
  is_essential INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  category TEXT NOT NULL,
  planned_amount REAL NOT NULL,
  mode TEXT NOT NULL,
  carry_forward INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS loans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  original_principal REAL NOT NULL,
  current_principal REAL NOT NULL,
  annual_rate_pct REAL NOT NULL,
  emi_amount REAL NOT NULL,
  remaining_tenure_months INTEGER NOT NULL,
  interest_type TEXT NOT NULL,
  debit_date INTEGER NOT NULL,
  prepayment_charge_pct REAL DEFAULT 0,
  repayment_method TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS investments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  existing_value REAL NOT NULL,
  monthly_contribution REAL NOT NULL,
  frequency TEXT NOT NULL,
  expected_return_pct REAL NOT NULL,
  duration_years INTEGER NOT NULL,
  annual_step_up_pct REAL DEFAULT 0,
  fee_pct REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS vpf_configs (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  current_epf_balance REAL NOT NULL,
  employee_epf_monthly REAL NOT NULL,
  employer_epf_monthly REAL NOT NULL,
  additional_vpf_monthly REAL NOT NULL,
  pf_interest_rate_pct REAL NOT NULL,
  annual_step_up_pct REAL NOT NULL,
  taxable_threshold_annual REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS nps_configs (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  existing_tier1_corpus REAL NOT NULL,
  monthly_contribution REAL NOT NULL,
  annual_step_up_pct REAL NOT NULL,
  equity_pct REAL NOT NULL,
  corporate_debt_pct REAL NOT NULL,
  govt_sec_pct REAL NOT NULL,
  equity_return_pct REAL NOT NULL,
  debt_return_pct REAL NOT NULL,
  govt_sec_return_pct REAL NOT NULL,
  exit_annuity_pct REAL NOT NULL,
  annuity_rate_pct REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS allocation_plans (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  discretionary_spending REAL NOT NULL,
  general_investment REAL NOT NULL,
  additional_vpf REAL NOT NULL,
  additional_nps REAL NOT NULL,
  extra_emi_prepayment REAL NOT NULL,
  emergency_fund REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS emergency_funds (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  target_months INTEGER NOT NULL,
  current_savings REAL NOT NULL,
  monthly_contribution REAL NOT NULL
);

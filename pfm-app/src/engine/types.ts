export type TaxRegime = 'new' | 'old';
export type FinancialYear = 'FY 2025-26' | 'FY 2026-27';

export interface UserProfile {
  name: string;
  contact: string;
  age: number;
  dob: string;
  employmentStatus: 'salaried' | 'variable_pay' | 'self_employed';
  employerName?: string;
  monthlyTakeHome: number;
  annualFixedSalary: number;
  variableCompensation: number;
  salaryCreditDate: number;
  taxRegime: TaxRegime;
  retirementAge: number;
  familyResponsibilities?: string;
  financialGoals?: string;
  annualIncrementPct: number;
  inflationRatePct: number;
}

export type IncomeCategory =
  | 'salary'
  | 'bonus'
  | 'rental'
  | 'interest'
  | 'freelance'
  | 'reimbursement'
  | 'onetime';

export interface IncomeItem {
  id: string;
  source: string;
  category: IncomeCategory;
  amount: number;
  frequency: 'monthly' | 'annual' | 'onetime';
  date: string;
  isRestrictedReimbursement?: boolean;
}

export const EXPENSE_CATEGORIES = [
  'Housing and rent',
  'Groceries',
  'Utilities',
  'Transport',
  'Education',
  'Healthcare',
  'Insurance',
  'Dining and entertainment',
  'Shopping',
  'Travel',
  'EMI payments',
  'Family support',
  'Subscriptions',
  'Other expenses',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface ExpenseItem {
  id: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  description: string;
  isRecurring: boolean;
  isEssential: boolean;
}

export interface BudgetItem {
  id: string;
  category: ExpenseCategory;
  plannedAmount: number;
  mode: 'fixed' | 'percentage';
  percentage?: number;
  carryForward: boolean;
}

export type LoanType =
  | 'Home loan'
  | 'Personal loan'
  | 'Vehicle loan'
  | 'Education loan'
  | 'Consumer durable loan'
  | 'Credit card instalment loan'
  | 'Other EMI-based borrowing';

export type ReleasedEmiTarget =
  | 'general_investment'
  | 'vpf'
  | 'nps'
  | 'emergency_fund'
  | 'another_loan'
  | 'discretionary_spending';

export interface LoanItem {
  id: string;
  name: string;
  type: LoanType;
  originalPrincipal: number;
  currentPrincipal: number;
  annualRatePct: number;
  emiAmount: number;
  remainingTenureMonths: number;
  interestType: 'fixed' | 'floating';
  debitDate: number;
  prepaymentChargePct: number;
  lenderRestrictions?: string;
  repaymentMethod: 'NACH' | 'Auto-debit' | 'Manual';
}

export type InvestmentCategory =
  | 'Mutual funds'
  | 'Equity investments'
  | 'Fixed deposits'
  | 'Recurring deposits'
  | 'Bonds'
  | 'Other investments';

export interface InvestmentItem {
  id: string;
  name: string;
  category: InvestmentCategory;
  existingValue: number;
  monthlyContribution: number;
  frequency: 'monthly' | 'annual' | 'onetime';
  expectedReturnPct: number;
  durationYears: number;
  annualStepUpPct: number;
  feePct: number;
}

export interface VpfConfig {
  currentEpfBalance: number;
  employeeEpfMonthly: number;
  employerEpfMonthly: number;
  additionalVpfMonthly: number;
  pfInterestRatePct: number;
  annualStepUpPct: number;
  taxableThresholdAnnual: number;
}

export interface NpsConfig {
  existingTier1Corpus: number;
  monthlyContribution: number;
  annualStepUpPct: number;
  equityPct: number;
  corporateDebtPct: number;
  govtSecPct: number;
  equityReturnPct: number;
  debtReturnPct: number;
  govtSecReturnPct: number;
  exitAnnuityPct: number;
  annuityRatePct: number;
}

export interface AllocationPlan {
  discretionarySpending: number;
  generalInvestment: number;
  additionalVpf: number;
  additionalNps: number;
  extraEmiPrepayment: number;
  emergencyFund: number;
}

export interface EmergencyFundConfig {
  targetMonths: number;
  currentSavings: number;
  monthlyContribution: number;
}

export interface TaxInputs {
  financialYear: FinancialYear;
  regime: TaxRegime;
  annualTaxableSalary: number;
  otherTaxableIncome: number;
  existing80C: number;
  employeeEpfVpfAnnual: number;
  employeeNps80CCD1B: number;
  employerNps80CCD2: number;
  otherDeductionsOldRegime: number;
}

export type LinkedAccountType =
  | 'Salary Bank Account'
  | 'Savings Account'
  | 'Credit Card'
  | 'Demat / Investment';

export interface LinkedAccount {
  id: string;
  institutionName: string;
  accountType: LinkedAccountType;
  maskedNumber: string;
  ifscOrNetwork: string;
  phone: string;
  email: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  lastSyncedAt: string | null;
  status: 'Verified' | 'Pending';
}

export interface IdCardProfile {
  idType: 'PAN' | 'Aadhaar' | 'Passport' | 'Driving License';
  idNumber: string;
  verified: boolean;
  lastExtractedAt: string | null;
}

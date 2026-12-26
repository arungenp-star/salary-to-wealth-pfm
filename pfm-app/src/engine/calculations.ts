import type {
  AllocationPlan,
  EmergencyFundConfig,
  ExpenseItem,
  FinancialYear,
  IncomeItem,
  InvestmentItem,
  LoanItem,
  NpsConfig,
  TaxInputs,
  VpfConfig,
} from './types';

export const CALCULATION_VERSION = '1.0.0';

/**
 * Format number in Indian Rupee (INR) using en-IN locale (e.g., ₹1,05,000).
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.abs(rounded));
  return rounded < 0 ? `-${absFormatted}` : absFormatted;
}

export function formatCompactINR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  return formatINR(amount);
}

/**
 * Section 5 & 13.2: Cash-flow and Available Spending Calculation
 * Enforces double-counting controls:
 * - Take-home salary is counted once (no re-deduction of payroll EPF/tax).
 * - Restricted reimbursements are excluded from usable income.
 * - Existing EMIs are deducted once.
 */
export interface CashFlowSummary {
  monthlyTakeHome: number;
  otherUsableIncome: number;
  totalUsableIncome: number;
  essentialExpenses: number;
  discretionaryExpenses: number;
  totalTrackedExpenses: number;
  emiObligations: number;
  otherCommitments: number;
  plannedEmergencyContribution: number;
  existingInvestmentCommitments: number;
  availableSpending: number;
  hasShortfall: boolean;
  shortfallAmount: number;
}

export function calculateAvailableSpending(params: {
  monthlyTakeHome: number;
  incomes: IncomeItem[];
  expenses: ExpenseItem[];
  loans: LoanItem[];
  emergencyFund: EmergencyFundConfig;
  investments: InvestmentItem[];
  otherCommitments?: number;
}): CashFlowSummary {
  const {
    monthlyTakeHome,
    incomes,
    expenses,
    loans,
    emergencyFund,
    investments,
    otherCommitments = 0,
  } = params;

  const otherUsableIncome = incomes.reduce((sum, inc) => {
    if (inc.category === 'salary') return sum;
    if (inc.category === 'reimbursement' && inc.isRestrictedReimbursement) return sum;
    const monthlyEq =
      inc.frequency === 'monthly'
        ? inc.amount
        : inc.frequency === 'annual'
          ? inc.amount / 12
          : 0;
    return sum + monthlyEq;
  }, 0);

  const totalUsableIncome = monthlyTakeHome + otherUsableIncome;

  // Exclude 'EMI payments' category from expenses if loans are tracked separately to prevent double counting
  let essentialExpenses = 0;
  let discretionaryExpenses = 0;
  for (const exp of expenses) {
    if (exp.category === 'EMI payments') continue;
    if (exp.isEssential) {
      essentialExpenses += exp.amount;
    } else {
      discretionaryExpenses += exp.amount;
    }
  }

  const emiObligations = loans.reduce((sum, l) => sum + (l.currentPrincipal > 0 ? l.emiAmount : 0), 0);
  const existingInvestmentCommitments = investments.reduce(
    (sum, inv) => sum + (inv.frequency === 'monthly' ? inv.monthlyContribution : inv.monthlyContribution / 12),
    0
  );
  const plannedEmergencyContribution = emergencyFund.monthlyContribution;

  const availableSpending =
    totalUsableIncome -
    essentialExpenses -
    emiObligations -
    otherCommitments -
    plannedEmergencyContribution -
    existingInvestmentCommitments;

  return {
    monthlyTakeHome,
    otherUsableIncome,
    totalUsableIncome,
    essentialExpenses,
    discretionaryExpenses,
    totalTrackedExpenses: essentialExpenses + discretionaryExpenses,
    emiObligations,
    otherCommitments,
    plannedEmergencyContribution,
    existingInvestmentCommitments,
    availableSpending,
    hasShortfall: availableSpending < 0,
    shortfallAmount: availableSpending < 0 ? Math.abs(availableSpending) : 0,
  };
}

export function validateAllocation(
  allocation: AllocationPlan,
  availableAmount: number
): { totalAllocated: number; remaining: number; isValid: boolean } {
  const totalAllocated =
    allocation.discretionarySpending +
    allocation.generalInvestment +
    allocation.additionalVpf +
    allocation.additionalNps +
    allocation.extraEmiPrepayment +
    allocation.emergencyFund;

  const remaining = availableAmount - totalAllocated;
  return {
    totalAllocated,
    remaining,
    isValid: availableAmount >= 0 && totalAllocated <= availableAmount + 0.01,
  };
}

/**
 * Section 13.3 & 13.4: Investment Projection Engine
 * Monthly effective return: (1 + AnnualReturn)^(1/12) - 1
 */
export interface YearlyProjectionPoint {
  year: number;
  invested: number;
  growth: number;
  corpus: number;
  inflationAdjustedCorpus: number;
}

export interface InvestmentProjectionResult {
  projectedCorpus: number;
  totalContributions: number;
  estimatedGrowth: number;
  inflationAdjustedCorpus: number;
  yearlySeries: YearlyProjectionPoint[];
}

export function calculateInvestmentProjection(params: {
  existingCorpus: number;
  monthlyContribution: number;
  annualReturnPct: number;
  years: number;
  annualStepUpPct?: number;
  inflationRatePct?: number;
  feePct?: number;
}): InvestmentProjectionResult {
  const {
    existingCorpus,
    monthlyContribution,
    annualReturnPct,
    years,
    annualStepUpPct = 0,
    inflationRatePct = 6,
    feePct = 0,
  } = params;

  const netAnnualReturn = Math.max(-0.99, (annualReturnPct - feePct) / 100);
  const monthlyRate =
    netAnnualReturn === 0 ? 0 : Math.pow(1 + netAnnualReturn, 1 / 12) - 1;
  const inflationRate = inflationRatePct / 100;

  let balance = existingCorpus;
  let totalContributions = existingCorpus;
  let currentMonthly = monthlyContribution;
  const yearlySeries: YearlyProjectionPoint[] = [];

  for (let y = 1; y <= years; y++) {
    for (let m = 1; m <= 12; m++) {
      const growth = balance * monthlyRate;
      balance = balance + growth + currentMonthly;
      totalContributions += currentMonthly;
    }
    const inflationAdjustedCorpus = balance / Math.pow(1 + inflationRate, y);
    yearlySeries.push({
      year: y,
      invested: Math.round(totalContributions),
      growth: Math.round(balance - totalContributions),
      corpus: Math.round(balance),
      inflationAdjustedCorpus: Math.round(inflationAdjustedCorpus),
    });
    currentMonthly = currentMonthly * (1 + annualStepUpPct / 100);
  }

  const finalInflationAdjusted =
    years > 0 ? balance / Math.pow(1 + inflationRate, years) : balance;

  return {
    projectedCorpus: Math.round(balance),
    totalContributions: Math.round(totalContributions),
    estimatedGrowth: Math.round(balance - totalContributions),
    inflationAdjustedCorpus: Math.round(finalInflationAdjusted),
    yearlySeries,
  };
}

/**
 * Section 7 & 13.5: Loan Amortisation and Prepayment Simulator
 */
export interface LoanSimulationResult {
  originalTenureMonths: number;
  newTenureMonths: number;
  monthsSaved: number;
  originalTotalInterest: number;
  newTotalInterest: number;
  interestSaved: number;
  prepaymentFeesPaid: number;
  newEmi: number;
  totalLoanCost: number;
  schedule: Array<{
    month: number;
    openingPrincipal: number;
    interest: number;
    principalPaid: number;
    extraPrepayment: number;
    closingPrincipal: number;
  }>;
}

function runAmortisation(params: {
  principal: number;
  annualRatePct: number;
  emi: number;
  extraMonthly: number;
  lumpSum: number;
  lumpSumMonth: number;
  prepaymentChargePct: number;
  mode: 'tenure_reduction' | 'emi_reduction';
}): {
  months: number;
  totalInterest: number;
  feesPaid: number;
  finalEmi: number;
  schedule: LoanSimulationResult['schedule'];
} {
  const {
    principal,
    annualRatePct,
    emi,
    extraMonthly,
    lumpSum,
    lumpSumMonth,
    prepaymentChargePct,
    mode,
  } = params;

  const monthlyRate = annualRatePct / 100 / 12;
  let balance = principal;
  let totalInterest = 0;
  let feesPaid = 0;
  let currentEmi = emi;
  let month = 0;
  const maxMonths = 600;
  const schedule: LoanSimulationResult['schedule'] = [];

  while (balance > 0.5 && month < maxMonths) {
    month++;
    const openingPrincipal = balance;
    const interest = openingPrincipal * monthlyRate;
    const scheduledPayment = Math.min(currentEmi, openingPrincipal + interest);
    const principalPaid = Math.max(0, scheduledPayment - interest);
    const remainingAfterScheduled = Math.max(0, openingPrincipal - principalPaid);

    const plannedExtra = extraMonthly + (month === lumpSumMonth ? lumpSum : 0);
    const extraPrincipal = Math.min(plannedExtra, remainingAfterScheduled);

    if (extraPrincipal > 0 && prepaymentChargePct > 0) {
      feesPaid += extraPrincipal * (prepaymentChargePct / 100);
    }

    const closingPrincipal = Math.max(0, remainingAfterScheduled - extraPrincipal);
    totalInterest += interest;

    schedule.push({
      month,
      openingPrincipal: Math.round(openingPrincipal),
      interest: Math.round(interest),
      principalPaid: Math.round(principalPaid),
      extraPrepayment: Math.round(extraPrincipal),
      closingPrincipal: Math.round(closingPrincipal),
    });

    balance = closingPrincipal;

    // If EMI reduction mode and lump sum applied, recalculate EMI for remaining tenure
    if (mode === 'emi_reduction' && month === lumpSumMonth && balance > 0 && monthlyRate > 0) {
      const approxRemaining = Math.max(1, Math.ceil(principal / emi) - month);
      const factor = Math.pow(1 + monthlyRate, approxRemaining);
      currentEmi = (balance * monthlyRate * factor) / (factor - 1);
    }
  }

  return {
    months: month,
    totalInterest: Math.round(totalInterest),
    feesPaid: Math.round(feesPaid),
    finalEmi: Math.round(currentEmi),
    schedule,
  };
}

export function simulateLoanPrepayment(params: {
  loan: LoanItem;
  extraMonthlyPrepayment?: number;
  oneTimeLumpSum?: number;
  lumpSumMonth?: number;
  mode?: 'tenure_reduction' | 'emi_reduction';
}): LoanSimulationResult {
  const {
    loan,
    extraMonthlyPrepayment = 0,
    oneTimeLumpSum = 0,
    lumpSumMonth = 1,
    mode = 'tenure_reduction',
  } = params;

  const baseline = runAmortisation({
    principal: loan.currentPrincipal,
    annualRatePct: loan.annualRatePct,
    emi: loan.emiAmount,
    extraMonthly: 0,
    lumpSum: 0,
    lumpSumMonth: 1,
    prepaymentChargePct: 0,
    mode: 'tenure_reduction',
  });

  const simulated = runAmortisation({
    principal: loan.currentPrincipal,
    annualRatePct: loan.annualRatePct,
    emi: loan.emiAmount,
    extraMonthly: extraMonthlyPrepayment,
    lumpSum: oneTimeLumpSum,
    lumpSumMonth,
    prepaymentChargePct: loan.prepaymentChargePct,
    mode,
  });

  return {
    originalTenureMonths: baseline.months,
    newTenureMonths: simulated.months,
    monthsSaved: Math.max(0, baseline.months - simulated.months),
    originalTotalInterest: baseline.totalInterest,
    newTotalInterest: simulated.totalInterest,
    interestSaved: Math.max(0, baseline.totalInterest - simulated.totalInterest),
    prepaymentFeesPaid: simulated.feesPaid,
    newEmi: simulated.finalEmi,
    totalLoanCost: loan.currentPrincipal + simulated.totalInterest + simulated.feesPaid,
    schedule: simulated.schedule,
  };
}

/**
 * Section 9 & 13.8: VPF & EPF Consolidated Projection
 */
export interface VpfProjectionResult {
  projectedEpfBalance: number;
  projectedVpfAccumulation: number;
  combinedPfCorpus: number;
  totalEmployeeContributions: number;
  totalEmployerContributions: number;
  estimatedInterest: number;
  interestTaxableWarning: boolean;
}

export function calculateVpfProjection(params: {
  vpf: VpfConfig;
  currentAge: number;
  retirementAge: number;
}): VpfProjectionResult {
  const { vpf, currentAge, retirementAge } = params;
  const years = Math.max(1, retirementAge - currentAge);
  const monthlyRate = Math.pow(1 + vpf.pfInterestRatePct / 100, 1 / 12) - 1;

  let epfBalance = vpf.currentEpfBalance;
  let vpfBalance = 0;
  let totalEmployee = 0;
  let totalEmployer = 0;

  let empEpf = vpf.employeeEpfMonthly;
  let erEpf = vpf.employerEpfMonthly;
  let addVpf = vpf.additionalVpfMonthly;

  for (let y = 1; y <= years; y++) {
    for (let m = 1; m <= 12; m++) {
      epfBalance = epfBalance * (1 + monthlyRate) + empEpf + erEpf;
      vpfBalance = vpfBalance * (1 + monthlyRate) + addVpf;
      totalEmployee += empEpf + addVpf;
      totalEmployer += erEpf;
    }
    const step = 1 + vpf.annualStepUpPct / 100;
    empEpf *= step;
    erEpf *= step;
    addVpf *= step;
  }

  const projectedEpfBalance = Math.round(epfBalance);
  const projectedVpfAccumulation = Math.round(vpfBalance);
  const combinedPfCorpus = projectedEpfBalance + projectedVpfAccumulation;
  const annualEmployeePf = (vpf.employeeEpfMonthly + vpf.additionalVpfMonthly) * 12;

  return {
    projectedEpfBalance,
    projectedVpfAccumulation,
    combinedPfCorpus,
    totalEmployeeContributions: Math.round(totalEmployee),
    totalEmployerContributions: Math.round(totalEmployer),
    estimatedInterest: Math.round(
      combinedPfCorpus - vpf.currentEpfBalance - totalEmployee - totalEmployer
    ),
    interestTaxableWarning: annualEmployeePf > vpf.taxableThresholdAnnual,
  };
}

/**
 * Section 10 & 13.9: NPS Projection
 */
export interface NpsProjectionResult {
  isValidAllocation: boolean;
  weightedReturnPct: number;
  projectedCorpus: number;
  totalContributions: number;
  estimatedGrowth: number;
  inflationAdjustedCorpus: number;
  lumpSumWithdrawal: number;
  annuityAllocation: number;
  illustrativeMonthlyPension: number;
}

export function calculateNpsProjection(params: {
  nps: NpsConfig;
  currentAge: number;
  retirementAge: number;
  inflationRatePct: number;
}): NpsProjectionResult {
  const { nps, currentAge, retirementAge, inflationRatePct } = params;
  const totalAlloc = nps.equityPct + nps.corporateDebtPct + nps.govtSecPct;
  const isValidAllocation = Math.abs(totalAlloc - 100) < 0.01;

  const weightedReturnPct =
    (nps.equityPct * nps.equityReturnPct +
      nps.corporateDebtPct * nps.debtReturnPct +
      nps.govtSecPct * nps.govtSecReturnPct) /
    100;

  const years = Math.max(1, retirementAge - currentAge);
  const proj = calculateInvestmentProjection({
    existingCorpus: nps.existingTier1Corpus,
    monthlyContribution: nps.monthlyContribution,
    annualReturnPct: weightedReturnPct,
    years,
    annualStepUpPct: nps.annualStepUpPct,
    inflationRatePct,
  });

  const annuityAllocation = Math.round(proj.projectedCorpus * (nps.exitAnnuityPct / 100));
  const lumpSumWithdrawal = proj.projectedCorpus - annuityAllocation;
  const illustrativeMonthlyPension = Math.round(
    (annuityAllocation * (nps.annuityRatePct / 100)) / 12
  );

  return {
    isValidAllocation,
    weightedReturnPct: Number(weightedReturnPct.toFixed(2)),
    projectedCorpus: proj.projectedCorpus,
    totalContributions: proj.totalContributions,
    estimatedGrowth: proj.estimatedGrowth,
    inflationAdjustedCorpus: proj.inflationAdjustedCorpus,
    lumpSumWithdrawal,
    annuityAllocation,
    illustrativeMonthlyPension,
  };
}

/**
 * Section 11 & 13.10: Versioned Indian Tax Calculation Engine
 */
interface TaxRuleset {
  version: string;
  standardDeductionNew: number;
  standardDeductionOld: number;
  section80CCap: number;
  section80CCD1BCap: number;
  cessPct: number;
  newSlabs: Array<{ upTo: number; rate: number }>;
  oldSlabs: Array<{ upTo: number; rate: number }>;
}

const TAX_RULES_BY_FY: Record<FinancialYear, TaxRuleset> = {
  'FY 2025-26': {
    version: '2025.1',
    standardDeductionNew: 75000,
    standardDeductionOld: 50000,
    section80CCap: 150000,
    section80CCD1BCap: 50000,
    cessPct: 4,
    newSlabs: [
      { upTo: 400000, rate: 0 },
      { upTo: 800000, rate: 0.05 },
      { upTo: 1200000, rate: 0.1 },
      { upTo: 1600000, rate: 0.15 },
      { upTo: 2000000, rate: 0.2 },
      { upTo: 2400000, rate: 0.25 },
      { upTo: Infinity, rate: 0.3 },
    ],
    oldSlabs: [
      { upTo: 250000, rate: 0 },
      { upTo: 500000, rate: 0.05 },
      { upTo: 1000000, rate: 0.2 },
      { upTo: Infinity, rate: 0.3 },
    ],
  },
  'FY 2026-27': {
    version: '2026.1',
    standardDeductionNew: 75000,
    standardDeductionOld: 50000,
    section80CCap: 150000,
    section80CCD1BCap: 50000,
    cessPct: 4,
    newSlabs: [
      { upTo: 400000, rate: 0 },
      { upTo: 800000, rate: 0.05 },
      { upTo: 1200000, rate: 0.1 },
      { upTo: 1600000, rate: 0.15 },
      { upTo: 2000000, rate: 0.2 },
      { upTo: 2400000, rate: 0.25 },
      { upTo: Infinity, rate: 0.3 },
    ],
    oldSlabs: [
      { upTo: 250000, rate: 0 },
      { upTo: 500000, rate: 0.05 },
      { upTo: 1000000, rate: 0.2 },
      { upTo: Infinity, rate: 0.3 },
    ],
  },
};

function computeSlabTax(taxableIncome: number, slabs: Array<{ upTo: number; rate: number }>): number {
  let remaining = Math.max(0, taxableIncome);
  let prevLimit = 0;
  let tax = 0;
  for (const slab of slabs) {
    if (remaining <= 0) break;
    const width = slab.upTo === Infinity ? remaining : Math.min(remaining, slab.upTo - prevLimit);
    tax += width * slab.rate;
    remaining -= width;
    prevLimit = slab.upTo;
  }
  return tax;
}

export interface TaxComparisonResult {
  ruleVersion: string;
  oldRegimeTaxableIncome: number;
  oldRegimeTotalTax: number;
  newRegimeTaxableIncome: number;
  newRegimeTotalTax: number;
  recommendedRegime: 'new' | 'old';
  taxSavingsDifference: number;
  incrementalVpfTaxSaved: number;
  incrementalNpsTaxSaved: number;
}

export function calculateTaxComparison(
  inputs: TaxInputs,
  additionalVpfAnnual = 0,
  additionalNpsAnnual = 0
): TaxComparisonResult {
  const rules = TAX_RULES_BY_FY[inputs.financialYear];
  const grossIncome = inputs.annualTaxableSalary + inputs.otherTaxableIncome;

  // New Regime: Standard deduction + Employer NPS 80CCD(2)
  const newTaxable = Math.max(
    0,
    grossIncome - rules.standardDeductionNew - inputs.employerNps80CCD2
  );
  const newBaseTax = computeSlabTax(newTaxable, rules.newSlabs);
  const newTotalTax = Math.round(newBaseTax * (1 + rules.cessPct / 100));

  // Old Regime: Standard deduction + 80C (capped) + 80CCD(1B) (capped) + 80CCD(2) + other
  const eligible80C = Math.min(
    rules.section80CCap,
    inputs.existing80C + inputs.employeeEpfVpfAnnual
  );
  const eligible80CCD1B = Math.min(rules.section80CCD1BCap, inputs.employeeNps80CCD1B);
  const oldTaxable = Math.max(
    0,
    grossIncome -
      rules.standardDeductionOld -
      eligible80C -
      eligible80CCD1B -
      inputs.employerNps80CCD2 -
      inputs.otherDeductionsOldRegime
  );
  const oldBaseTax = computeSlabTax(oldTaxable, rules.oldSlabs);
  const oldTotalTax = Math.round(oldBaseTax * (1 + rules.cessPct / 100));

  // Incremental VPF impact (only in Old Regime if 80C headroom remains)
  const eligible80CWithAddVpf = Math.min(
    rules.section80CCap,
    inputs.existing80C + inputs.employeeEpfVpfAnnual + additionalVpfAnnual
  );
  const oldTaxableWithVpf = Math.max(
    0,
    oldTaxable - (eligible80CWithAddVpf - eligible80C)
  );
  const oldTaxWithVpf = Math.round(
    computeSlabTax(oldTaxableWithVpf, rules.oldSlabs) * (1 + rules.cessPct / 100)
  );
  const incrementalVpfTaxSaved = inputs.regime === 'old' ? Math.max(0, oldTotalTax - oldTaxWithVpf) : 0;

  // Incremental NPS impact (80CCD(1B) in Old Regime)
  const eligible80CCD1BWithAdd = Math.min(
    rules.section80CCD1BCap,
    inputs.employeeNps80CCD1B + additionalNpsAnnual
  );
  const oldTaxableWithNps = Math.max(
    0,
    oldTaxable - (eligible80CCD1BWithAdd - eligible80CCD1B)
  );
  const oldTaxWithNps = Math.round(
    computeSlabTax(oldTaxableWithNps, rules.oldSlabs) * (1 + rules.cessPct / 100)
  );
  const incrementalNpsTaxSaved = inputs.regime === 'old' ? Math.max(0, oldTotalTax - oldTaxWithNps) : 0;

  return {
    ruleVersion: rules.version,
    oldRegimeTaxableIncome: Math.round(oldTaxable),
    oldRegimeTotalTax: oldTotalTax,
    newRegimeTaxableIncome: Math.round(newTaxable),
    newRegimeTotalTax: newTotalTax,
    recommendedRegime: newTotalTax <= oldTotalTax ? 'new' : 'old',
    taxSavingsDifference: Math.abs(newTotalTax - oldTotalTax),
    incrementalVpfTaxSaved,
    incrementalNpsTaxSaved,
  };
}

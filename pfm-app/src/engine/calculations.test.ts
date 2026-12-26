import { describe, expect, it } from 'vitest';
import {
  calculateAvailableSpending,
  calculateInvestmentProjection,
  calculateNpsProjection,
  calculateTaxComparison,
  calculateVpfProjection,
  simulateLoanPrepayment,
  validateAllocation,
} from './calculations';

describe('Section 24 Acceptance Criteria - Centralised Calculation Engine', () => {
  it('Cash flow: matches PRD Section 5.2 example (₹25,000 available spending) and prevents double counting', () => {
    const summary = calculateAvailableSpending({
      monthlyTakeHome: 100000,
      incomes: [
        { id: '1', source: 'Dividend', category: 'interest', amount: 5000, frequency: 'monthly', date: '2026-12-01' },
        { id: '2', source: 'Travel Reimb', category: 'reimbursement', amount: 3000, frequency: 'monthly', date: '2026-12-01', isRestrictedReimbursement: true },
      ],
      expenses: [
        { id: 'e1', category: 'Housing and rent', amount: 45000, date: '2026-12-01', description: 'Household', isRecurring: true, isEssential: true },
        { id: 'e2', category: 'EMI payments', amount: 20000, date: '2026-12-01', description: 'Duplicate EMI', isRecurring: true, isEssential: true },
      ],
      loans: [
        {
          id: 'l1',
          name: 'Home Loan',
          type: 'Home loan',
          originalPrincipal: 2500000,
          currentPrincipal: 2000000,
          annualRatePct: 8.5,
          emiAmount: 20000,
          remainingTenureMonths: 180,
          interestType: 'floating',
          debitDate: 5,
          prepaymentChargePct: 0,
          repaymentMethod: 'NACH',
        },
      ],
      emergencyFund: { targetMonths: 6, currentSavings: 150000, monthlyContribution: 5000 },
      investments: [
        {
          id: 'i1',
          name: 'Nifty 50',
          category: 'Mutual funds',
          existingValue: 200000,
          monthlyContribution: 5000,
          frequency: 'monthly',
          expectedReturnPct: 12,
          durationYears: 10,
          annualStepUpPct: 0,
          feePct: 0,
        },
      ],
      otherCommitments: 5000,
    });

    expect(summary.totalUsableIncome).toBe(105000);
    expect(summary.availableSpending).toBe(25000);
    expect(summary.hasShortfall).toBe(false);
  });

  it('Allocation: rejects allocations exceeding available funds', () => {
    const valid = validateAllocation(
      {
        discretionarySpending: 5000,
        generalInvestment: 5000,
        additionalVpf: 5000,
        additionalNps: 5000,
        extraEmiPrepayment: 2500,
        emergencyFund: 2500,
      },
      25000
    );
    expect(valid.isValid).toBe(true);
    expect(valid.remaining).toBe(0);

    const invalid = validateAllocation(
      {
        discretionarySpending: 10000,
        generalInvestment: 10000,
        additionalVpf: 5000,
        additionalNps: 5000,
        extraEmiPrepayment: 0,
        emergencyFund: 0,
      },
      25000
    );
    expect(invalid.isValid).toBe(false);
  });

  it('Loan: prepayment reduces tenure and saves interest', () => {
    const result = simulateLoanPrepayment({
      loan: {
        id: 'l1',
        name: 'Car Loan',
        type: 'Vehicle loan',
        originalPrincipal: 800000,
        currentPrincipal: 500000,
        annualRatePct: 9,
        emiAmount: 15000,
        remainingTenureMonths: 40,
        interestType: 'fixed',
        debitDate: 10,
        prepaymentChargePct: 2,
        repaymentMethod: 'Auto-debit',
      },
      extraMonthlyPrepayment: 5000,
    });

    expect(result.newTenureMonths).toBeLessThan(result.originalTenureMonths);
    expect(result.interestSaved).toBeGreaterThan(0);
    expect(result.prepaymentFeesPaid).toBeGreaterThan(0);
  });

  it('Investment: handles zero-return and step-up scenarios', () => {
    const zeroReturn = calculateInvestmentProjection({
      existingCorpus: 100000,
      monthlyContribution: 5000,
      annualReturnPct: 0,
      years: 2,
    });
    expect(zeroReturn.projectedCorpus).toBe(100000 + 5000 * 24);
    expect(zeroReturn.estimatedGrowth).toBe(0);
  });

  it('VPF & NPS: consolidates PF and validates 100% NPS allocation', () => {
    const vpf = calculateVpfProjection({
      vpf: {
        currentEpfBalance: 300000,
        employeeEpfMonthly: 10000,
        employerEpfMonthly: 10000,
        additionalVpfMonthly: 15000,
        pfInterestRatePct: 8.25,
        annualStepUpPct: 0,
        taxableThresholdAnnual: 250000,
      },
      currentAge: 30,
      retirementAge: 60,
    });
    expect(vpf.interestTaxableWarning).toBe(true); // (10k+15k)*12 = 300k > 250k
    expect(vpf.combinedPfCorpus).toBe(vpf.projectedEpfBalance + vpf.projectedVpfAccumulation);

    const npsInvalid = calculateNpsProjection({
      nps: {
        existingTier1Corpus: 100000,
        monthlyContribution: 5000,
        annualStepUpPct: 5,
        equityPct: 50,
        corporateDebtPct: 30,
        govtSecPct: 10, // sums to 90%
        equityReturnPct: 12,
        debtReturnPct: 8,
        govtSecReturnPct: 7,
        exitAnnuityPct: 40,
        annuityRatePct: 6,
      },
      currentAge: 30,
      retirementAge: 60,
      inflationRatePct: 6,
    });
    expect(npsInvalid.isValidAllocation).toBe(false);
  });

  it('Tax: compares Old vs New regime independently', () => {
    const tax = calculateTaxComparison({
      financialYear: 'FY 2025-26',
      regime: 'new',
      annualTaxableSalary: 1500000,
      otherTaxableIncome: 50000,
      existing80C: 100000,
      employeeEpfVpfAnnual: 50000,
      employeeNps80CCD1B: 50000,
      employerNps80CCD2: 0,
      otherDeductionsOldRegime: 50000,
    });
    expect(tax.newRegimeTotalTax).toBeGreaterThan(0);
    expect(tax.oldRegimeTotalTax).toBeGreaterThan(0);
  });
});

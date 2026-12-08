export interface DepositInput {
  deposit: number;
  lateFee: number;
  fuelDifference: number;
  disputedAmount: number;
}

export interface DepositBreakdown {
  deposit: number;
  agreedCharges: number;
  availableAfterAgreed: number;
  heldAmount: number;
  immediateRefund: number;
  /** Shown as "مبلغ مستحق على المستأجر"; never deducted automatically. */
  receivableFromRenter: number;
}

export type ReviewOutcome =
  | { kind: 'reject' }
  | { kind: 'acceptFull' }
  | { kind: 'acceptPartial'; acceptedAmount: number; reason: string };

export type ReviewResult =
  | { ok: true; acceptedAmount: number; refundedAfterReview: number; totalRefund: number }
  | { ok: false; error: string };

function assertAmount(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative finite number`);
  }
}

export function computeBreakdown(input: DepositInput): DepositBreakdown {
  assertAmount('deposit', input.deposit);
  assertAmount('lateFee', input.lateFee);
  assertAmount('fuelDifference', input.fuelDifference);
  assertAmount('disputedAmount', input.disputedAmount);

  const agreedCharges = input.lateFee + input.fuelDifference;
  const availableAfterAgreed = Math.max(0, input.deposit - agreedCharges);
  const heldAmount = Math.min(input.disputedAmount, availableAfterAgreed);
  const immediateRefund = availableAfterAgreed - heldAmount;
  const receivableFromRenter = Math.max(0, agreedCharges - input.deposit);

  return {
    deposit: input.deposit,
    agreedCharges,
    availableAfterAgreed,
    heldAmount,
    immediateRefund,
    receivableFromRenter,
  };
}

export const REVIEW_ERRORS = {
  partialOutOfRange: 'المبلغ المقبول يجب أن يكون بين صفر والمبلغ قيد المراجعة.',
  partialReasonRequired: 'يجب كتابة سبب القبول الجزئي.',
} as const;

export function resolveReview(breakdown: DepositBreakdown, outcome: ReviewOutcome): ReviewResult {
  const { heldAmount, immediateRefund } = breakdown;

  let acceptedAmount: number;
  switch (outcome.kind) {
    case 'reject':
      acceptedAmount = 0;
      break;
    case 'acceptFull':
      acceptedAmount = heldAmount;
      break;
    case 'acceptPartial': {
      const amount = outcome.acceptedAmount;
      if (!Number.isFinite(amount) || amount < 0 || amount > heldAmount) {
        return { ok: false, error: REVIEW_ERRORS.partialOutOfRange };
      }
      if (outcome.reason.trim().length === 0) {
        return { ok: false, error: REVIEW_ERRORS.partialReasonRequired };
      }
      acceptedAmount = amount;
      break;
    }
  }

  const refundedAfterReview = heldAmount - acceptedAmount;
  return {
    ok: true,
    acceptedAmount,
    refundedAfterReview,
    totalRefund: immediateRefund + refundedAfterReview,
  };
}

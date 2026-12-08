import { describe, expect, it } from 'vitest';
import { REVIEW_ERRORS, computeBreakdown, resolveReview } from './deposit';

const scenario = { deposit: 300, lateFee: 30, fuelDifference: 20, disputedAmount: 120 };

describe('deposit breakdown - main scenario', () => {
  const breakdown = computeBreakdown(scenario);

  it('computes agreed, available, held and immediate refund', () => {
    expect(breakdown.agreedCharges).toBe(50);
    expect(breakdown.availableAfterAgreed).toBe(250);
    expect(breakdown.heldAmount).toBe(120);
    expect(breakdown.immediateRefund).toBe(130);
    expect(breakdown.receivableFromRenter).toBe(0);
  });

  it('reject returns the held amount: total refund 250', () => {
    const result = resolveReview(breakdown, { kind: 'reject' });
    expect(result).toEqual({ ok: true, acceptedAmount: 0, refundedAfterReview: 120, totalRefund: 250 });
  });

  it('acceptFull returns nothing after review: total refund 130', () => {
    const result = resolveReview(breakdown, { kind: 'acceptFull' });
    expect(result).toEqual({ ok: true, acceptedAmount: 120, refundedAfterReview: 0, totalRefund: 130 });
  });

  it('acceptPartial(80) refunds 40 after review: total refund 170', () => {
    const result = resolveReview(breakdown, { kind: 'acceptPartial', acceptedAmount: 80, reason: 'ضرر جزئي موثق' });
    expect(result).toEqual({ ok: true, acceptedAmount: 80, refundedAfterReview: 40, totalRefund: 170 });
  });
});

describe('deposit breakdown - boundaries', () => {
  it('caps the held amount when the claim is larger than what is available', () => {
    const b = computeBreakdown({ deposit: 300, lateFee: 30, fuelDifference: 20, disputedAmount: 400 });
    expect(b.availableAfterAgreed).toBe(250);
    expect(b.heldAmount).toBe(250);
    expect(b.immediateRefund).toBe(0);
    expect(b.receivableFromRenter).toBe(0);
  });

  it('shows a receivable when charges exceed the deposit and deducts nothing else', () => {
    const b = computeBreakdown({ deposit: 300, lateFee: 270, fuelDifference: 80, disputedAmount: 120 });
    expect(b.agreedCharges).toBe(350);
    expect(b.availableAfterAgreed).toBe(0);
    expect(b.heldAmount).toBe(0);
    expect(b.immediateRefund).toBe(0);
    expect(b.receivableFromRenter).toBe(50);
  });

  it('holds nothing when there is no claim', () => {
    const b = computeBreakdown({ ...scenario, disputedAmount: 0 });
    expect(b.heldAmount).toBe(0);
    expect(b.immediateRefund).toBe(250);
  });

  it('accepts partial amounts at the exact boundaries 0 and heldAmount', () => {
    const b = computeBreakdown(scenario);
    const zero = resolveReview(b, { kind: 'acceptPartial', acceptedAmount: 0, reason: 'سبب' });
    const full = resolveReview(b, { kind: 'acceptPartial', acceptedAmount: 120, reason: 'سبب' });
    expect(zero.ok && zero.totalRefund).toBe(250);
    expect(full.ok && full.totalRefund).toBe(130);
  });

  it('rejects negative inputs', () => {
    expect(() => computeBreakdown({ ...scenario, deposit: -1 })).toThrow(RangeError);
  });
});

describe('review validation', () => {
  const b = computeBreakdown(scenario);

  it('rejects acceptPartial above the held amount', () => {
    const result = resolveReview(b, { kind: 'acceptPartial', acceptedAmount: 121, reason: 'سبب' });
    expect(result).toEqual({ ok: false, error: REVIEW_ERRORS.partialOutOfRange });
  });

  it('rejects acceptPartial below zero', () => {
    const result = resolveReview(b, { kind: 'acceptPartial', acceptedAmount: -5, reason: 'سبب' });
    expect(result).toEqual({ ok: false, error: REVIEW_ERRORS.partialOutOfRange });
  });

  it('rejects acceptPartial with a non-numeric amount', () => {
    const result = resolveReview(b, { kind: 'acceptPartial', acceptedAmount: Number.NaN, reason: 'سبب' });
    expect(result.ok).toBe(false);
  });

  it('rejects acceptPartial without a reason', () => {
    expect(resolveReview(b, { kind: 'acceptPartial', acceptedAmount: 80, reason: '' })).toEqual({
      ok: false,
      error: REVIEW_ERRORS.partialReasonRequired,
    });
    expect(resolveReview(b, { kind: 'acceptPartial', acceptedAmount: 80, reason: '   ' }).ok).toBe(false);
  });
});

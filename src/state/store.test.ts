import { describe, expect, it } from 'vitest';
import { createSeedState, DEMO_SCENARIO } from '../data/seed';
import { breakdownOf, isLate, statusLabel } from '../domain/status';
import type { AppState, RentalFile } from '../domain/types';
import { loadState, reducer, STORAGE_KEY, type Action } from './store';

const run = (state: AppState, actions: Action[]) => actions.reduce(reducer, state);
const rental = (state: AppState, id = 'RF-1001') => state.rentals.find((r) => r.id === id) as RentalFile;

const returnAndClaim: Action[] = [
  { type: 'RECORD_RETURN_STEP', rentalId: 'RF-1001', patch: { videoCaptured: true } },
  { type: 'RECORD_RETURN_STEP', rentalId: 'RF-1001', patch: { renterInFrame: true } },
  { type: 'RECORD_RETURN_STEP', rentalId: 'RF-1001', patch: { odometer: DEMO_SCENARIO.returnOdometer } },
  { type: 'RECORD_RETURN_STEP', rentalId: 'RF-1001', patch: { fuel: 'half' } },
  { type: 'SET_RETURN_CHARGES', rentalId: 'RF-1001', lateDays: DEMO_SCENARIO.lateDays, fuelDifference: DEMO_SCENARIO.fuelDifference },
  { type: 'COMPLETE_RETURN', rentalId: 'RF-1001' },
  { type: 'OPEN_CLAIM', rentalId: 'RF-1001', amount: DEMO_SCENARIO.disputedDamageClaim, description: 'خدش جديد في الباب', expertNote: 'تقرير خبير - محاكاة' },
  { type: 'SUBMIT_TO_REVIEWER', rentalId: 'RF-1001' },
  { type: 'RENTER_RESPOND', rentalId: 'RF-1001', text: 'الخدش كان موجودًا' },
  { type: 'OFFICE_RESPOND', rentalId: 'RF-1001', text: 'الخدش غير موجود في محضر الاستلام' },
];

describe('seed data', () => {
  it('starts RF-1001 at the return stage with an approved pickup and seeded audit', () => {
    const s = createSeedState();
    const r = rental(s);
    expect(r.status).toBe('in_progress');
    expect(r.pickup.approved).toBe(true);
    expect(r.pickup.odometer).toBe(45000);
    expect(r.terms.deposit).toBe(300);
    expect(s.audit.map((e) => e.action)).toEqual(['ACCEPT_CONTRACT', 'APPROVE_PICKUP']);
    expect(isLate(r)).toBe(true);
    expect(rental(s, 'RF-1002').status).toBe('new');
  });
});

describe('reducer - end-to-end scenario', () => {
  it('computes the settlement breakdown 50 / 120 / 130 after return and claim', () => {
    const s = run(createSeedState(), returnAndClaim);
    const r = rental(s);
    expect(r.status).toBe('under_review');
    expect(isLate(r)).toBe(false);
    const b = breakdownOf(r);
    expect([b.agreedCharges, b.heldAmount, b.immediateRefund]).toEqual([50, 120, 130]);
  });

  it('a reject decision sets status "مكتمل" and writes an audit entry', () => {
    const before = run(createSeedState(), returnAndClaim);
    const after = reducer(before, { type: 'REVIEWER_DECIDE', rentalId: 'RF-1001', outcome: { kind: 'reject' } });
    const r = rental(after);
    expect(r.status).toBe('completed');
    expect(statusLabel(r.status)).toBe('مكتمل');
    expect(r.decision?.totalRefund).toBe(250);
    expect(after.audit).toHaveLength(before.audit.length + 1);
    const entry = after.audit[after.audit.length - 1];
    expect(entry.actor).toBe('reviewer');
    expect(entry.action).toBe('REVIEWER_DECIDE');
    expect(Number.isNaN(Date.parse(entry.at))).toBe(false);
    expect(entry.description.length).toBeGreaterThan(0);
  });

  it('records partial acceptance with total refund 170 and ignores invalid partials', () => {
    const before = run(createSeedState(), returnAndClaim);
    const invalid = reducer(before, {
      type: 'REVIEWER_DECIDE',
      rentalId: 'RF-1001',
      outcome: { kind: 'acceptPartial', acceptedAmount: 80, reason: '' },
    });
    expect(invalid).toBe(before);
    const after = reducer(before, {
      type: 'REVIEWER_DECIDE',
      rentalId: 'RF-1001',
      outcome: { kind: 'acceptPartial', acceptedAmount: 80, reason: 'ضرر جزئي' },
    });
    expect(rental(after).decision).toMatchObject({ refundedAfterReview: 40, totalRefund: 170, reason: 'ضرر جزئي' });
  });

  it('decisions are final until an explicit audited reopen', () => {
    const decided = run(createSeedState(), [
      ...returnAndClaim,
      { type: 'REVIEWER_DECIDE', rentalId: 'RF-1001', outcome: { kind: 'acceptFull' } },
    ]);
    const again = reducer(decided, { type: 'REVIEWER_DECIDE', rentalId: 'RF-1001', outcome: { kind: 'reject' } });
    expect(again).toBe(decided);
    expect(reducer(decided, { type: 'REOPEN_CASE', rentalId: 'RF-1001', reason: ' ' })).toBe(decided);
    const reopened = reducer(decided, { type: 'REOPEN_CASE', rentalId: 'RF-1001', reason: 'معلومة جديدة' });
    expect(rental(reopened).status).toBe('under_review');
    expect(rental(reopened).decision).toBeNull();
    expect(reopened.audit[reopened.audit.length - 1].action).toBe('REOPEN_CASE');
  });
});

describe('reducer - locking', () => {
  const pickupSteps: Action[] = [
    { type: 'RECORD_PICKUP_STEP', rentalId: 'RF-1002', patch: { videoCaptured: true } },
    { type: 'RECORD_PICKUP_STEP', rentalId: 'RF-1002', patch: { renterInFrame: true } },
    { type: 'RECORD_PICKUP_STEP', rentalId: 'RF-1002', patch: { odometer: 12000 } },
    { type: 'RECORD_PICKUP_STEP', rentalId: 'RF-1002', patch: { fuel: 'full' } },
    { type: 'RECORD_PICKUP_STEP', rentalId: 'RF-1002', patch: { licenseVerified: true } },
  ];

  it('cannot approve an incomplete pickup', () => {
    const s = createSeedState();
    expect(reducer(s, { type: 'APPROVE_PICKUP', rentalId: 'RF-1002' })).toBe(s);
  });

  it('locks an approved pickup and requires an audited edit with a reason', () => {
    const approved = run(createSeedState(), [...pickupSteps, { type: 'APPROVE_PICKUP', rentalId: 'RF-1002' }]);
    const r = rental(approved, 'RF-1002');
    expect(r.pickup.approved).toBe(true);
    expect(r.status).toBe('in_progress');

    const blocked = reducer(approved, { type: 'RECORD_PICKUP_STEP', rentalId: 'RF-1002', patch: { odometer: 1 } });
    expect(blocked).toBe(approved);
    expect(reducer(approved, { type: 'EDIT_AFTER_APPROVAL', rentalId: 'RF-1002', record: 'pickup', reason: '' })).toBe(approved);

    const unlocked = reducer(approved, { type: 'EDIT_AFTER_APPROVAL', rentalId: 'RF-1002', record: 'pickup', reason: 'خطأ في قراءة العداد' });
    const u = rental(unlocked, 'RF-1002').pickup;
    expect(u.approved).toBe(false);
    expect(u.editedAfterApproval).toBe(true);
    expect(u.editReason).toBe('خطأ في قراءة العداد');
    expect(unlocked.audit[unlocked.audit.length - 1].action).toBe('EDIT_AFTER_APPROVAL');
  });

  it('rejects a return odometer lower than the pickup odometer', () => {
    const s = run(createSeedState(), [
      { type: 'RECORD_RETURN_STEP', rentalId: 'RF-1001', patch: { videoCaptured: true, renterInFrame: true, odometer: 44000, fuel: 'half' } },
    ]);
    expect(reducer(s, { type: 'COMPLETE_RETURN', rentalId: 'RF-1001' })).toBe(s);
  });
});

describe('persistence', () => {
  it('loads saved state and falls back to seed on corrupt data', () => {
    const saved = run(createSeedState(), [{ type: 'SWITCH_ROLE', role: 'office' }]);
    const store = new Map([[STORAGE_KEY, JSON.stringify(saved)]]);
    expect(loadState({ getItem: (k) => store.get(k) ?? null }).role).toBe('office');
    expect(loadState({ getItem: () => '{not json' }).rentals).toHaveLength(2);
    expect(loadState(undefined).role).toBeNull();
  });
});

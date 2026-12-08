import { createContext, useContext, useEffect, useMemo, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import { createSeedState, STATE_VERSION } from '../data/seed';
import { resolveReview, type ReviewOutcome } from '../domain/deposit';
import { breakdownOf, FUEL_LABELS, formatAmount } from '../domain/status';
import type { AppState, AuditEntry, InspectionPatch, InspectionRecord, RentalFile, Role } from '../domain/types';

export type Action =
  | { type: 'SWITCH_ROLE'; role: Role | null }
  | { type: 'ACCEPT_CONTRACT'; rentalId: string }
  | { type: 'RECORD_PICKUP_STEP'; rentalId: string; patch: InspectionPatch }
  | { type: 'APPROVE_PICKUP'; rentalId: string }
  | { type: 'RECORD_RETURN_STEP'; rentalId: string; patch: InspectionPatch }
  | { type: 'SET_RETURN_CHARGES'; rentalId: string; lateDays: number; fuelDifference: number }
  | { type: 'COMPLETE_RETURN'; rentalId: string }
  | { type: 'EDIT_AFTER_APPROVAL'; rentalId: string; record: 'pickup' | 'return'; reason: string }
  | { type: 'OPEN_CLAIM'; rentalId: string; amount: number; description: string; expertNote: string }
  | { type: 'REFER_INSURANCE'; rentalId: string }
  | { type: 'SUBMIT_TO_REVIEWER'; rentalId: string }
  | { type: 'RENTER_RESPOND'; rentalId: string; text: string }
  | { type: 'OFFICE_RESPOND'; rentalId: string; text: string }
  | { type: 'REVIEWER_DECIDE'; rentalId: string; outcome: ReviewOutcome; reason?: string }
  | { type: 'REOPEN_CASE'; rentalId: string; reason: string }
  | { type: 'RESET_DEMO' };

const isWholeAmount = (n: number) => Number.isInteger(n) && n >= 0;

/** Fields an inspection needs before it can be approved. */
export function missingInspectionFields(record: InspectionRecord, requireLicense: boolean): string[] {
  const missing: string[] = [];
  if (!record.videoCaptured) missing.push('فيديو السيارة');
  if (!record.renterInFrame) missing.push('ظهور المستأجر في الإطار');
  if (record.odometer === null) missing.push('قراءة العداد');
  if (record.fuel === null) missing.push('مستوى الوقود');
  if (requireLicense && !record.licenseVerified) missing.push('التحقق من شهادة القيادة');
  return missing;
}

function describePatch(patch: InspectionPatch, stage: string): string {
  const parts: string[] = [];
  if (patch.videoCaptured !== undefined) parts.push(patch.videoCaptured ? 'تسجيل فيديو السيارة (محاكاة)' : 'إلغاء فيديو السيارة');
  if (patch.renterInFrame !== undefined) parts.push(patch.renterInFrame ? 'تأكيد ظهور المستأجر في الإطار' : 'إلغاء تأكيد ظهور المستأجر');
  if (patch.odometer !== undefined) parts.push(`قراءة العداد ${patch.odometer ?? '-'} كم`);
  if (patch.fuel !== undefined) parts.push(`مستوى الوقود: ${patch.fuel ? FUEL_LABELS[patch.fuel] : '-'}`);
  if (patch.damageNote !== undefined) parts.push('ملاحظة الأضرار');
  if (patch.driveNote !== undefined) parts.push('ملاحظة التجربة القصيرة');
  if (patch.licenseVerified !== undefined) parts.push(patch.licenseVerified ? 'التحقق من شهادة القيادة' : 'إلغاء التحقق من شهادة القيادة');
  return `سجّل المكتب في ${stage}: ${parts.join('، ')}.`;
}

function applyPatch<T extends InspectionRecord>(record: T, patch: InspectionPatch): T | null {
  if (patch.odometer !== undefined && patch.odometer !== null && !isWholeAmount(patch.odometer)) return null;
  const next = { ...record, ...patch };
  const changed = (Object.keys(patch) as (keyof InspectionPatch)[]).some((k) => record[k] !== next[k]);
  return changed ? next : null;
}

function withRental(
  state: AppState,
  rentalId: string,
  update: (rental: RentalFile) => { rental: RentalFile; actor: Role; action: string; description: string } | null,
  at: string,
): AppState {
  const current = state.rentals.find((r) => r.id === rentalId);
  if (!current) return state;
  const result = update(current);
  if (!result) return state;
  const entry: AuditEntry = {
    id: `A-${state.audit.length + 1}`,
    at,
    actor: result.actor,
    rentalId,
    action: result.action,
    description: result.description,
  };
  return {
    ...state,
    rentals: state.rentals.map((r) => (r.id === rentalId ? result.rental : r)),
    audit: [...state.audit, entry],
  };
}

const closedForOffice = (r: RentalFile) => r.status === 'under_review' || r.status === 'completed';

export function reducer(state: AppState, action: Action): AppState {
  const at = new Date().toISOString();

  switch (action.type) {
    case 'SWITCH_ROLE':
      return state.role === action.role ? state : { ...state, role: action.role };

    case 'RESET_DEMO':
      return createSeedState(new Date());

    case 'ACCEPT_CONTRACT':
      return withRental(state, action.rentalId, (r) => {
        if (r.contractAccepted) return null;
        return {
          rental: { ...r, contractAccepted: true, contractAcceptedAt: at },
          actor: 'renter',
          action: action.type,
          description: 'وافق المستأجر على شروط العقد.',
        };
      }, at);

    case 'RECORD_PICKUP_STEP':
      return withRental(state, action.rentalId, (r) => {
        if (r.pickup.approved || closedForOffice(r)) return null;
        const pickup = applyPatch(r.pickup, action.patch);
        if (!pickup) return null;
        return {
          rental: { ...r, pickup },
          actor: 'office',
          action: action.type,
          description: describePatch(action.patch, 'محضر الاستلام'),
        };
      }, at);

    case 'APPROVE_PICKUP':
      return withRental(state, action.rentalId, (r) => {
        if (r.pickup.approved) return null;
        if (missingInspectionFields(r.pickup, r.terms.licenseRequired).length > 0) return null;
        return {
          rental: {
            ...r,
            status: r.status === 'new' ? 'in_progress' : r.status,
            pickup: { ...r.pickup, approved: true, approvedAt: at },
          },
          actor: 'office',
          action: action.type,
          description: r.pickup.editedAfterApproval
            ? 'أعاد المكتب اعتماد محضر الاستلام بعد التعديل وأُقفل السجل.'
            : 'اعتمد المكتب محضر الاستلام وأُقفل السجل.',
        };
      }, at);

    case 'RECORD_RETURN_STEP':
      return withRental(state, action.rentalId, (r) => {
        if (!r.pickup.approved || r.returnRecord.approved || closedForOffice(r)) return null;
        const returnRecord = applyPatch(r.returnRecord, action.patch);
        if (!returnRecord) return null;
        return {
          rental: { ...r, returnRecord },
          actor: 'office',
          action: action.type,
          description: describePatch(action.patch, 'محضر الإرجاع'),
        };
      }, at);

    case 'SET_RETURN_CHARGES':
      return withRental(state, action.rentalId, (r) => {
        if (!r.pickup.approved || r.returnRecord.approved || closedForOffice(r)) return null;
        if (!isWholeAmount(action.lateDays) || !isWholeAmount(action.fuelDifference)) return null;
        const { lateDays, fuelDifference } = r.returnRecord;
        if (lateDays === action.lateDays && fuelDifference === action.fuelDifference) return null;
        return {
          rental: {
            ...r,
            returnRecord: { ...r.returnRecord, lateDays: action.lateDays, fuelDifference: action.fuelDifference },
          },
          actor: 'office',
          action: action.type,
          description: `أدخل المكتب أيام التأخير (${action.lateDays}) وفرق الوقود (${formatAmount(action.fuelDifference)}).`,
        };
      }, at);

    case 'COMPLETE_RETURN':
      return withRental(state, action.rentalId, (r) => {
        const rec = r.returnRecord;
        if (!r.pickup.approved || rec.approved || closedForOffice(r)) return null;
        if (missingInspectionFields(rec, false).length > 0) return null;
        if (rec.odometer !== null && r.pickup.odometer !== null && rec.odometer < r.pickup.odometer) return null;
        return {
          rental: { ...r, returnRecord: { ...rec, approved: true, approvedAt: at } },
          actor: 'office',
          action: action.type,
          description: rec.editedAfterApproval
            ? 'أعاد المكتب اعتماد محضر الإرجاع بعد التعديل وأُقفل السجل.'
            : 'اعتمد المكتب محضر الإرجاع وأُقفل السجل.',
        };
      }, at);

    case 'EDIT_AFTER_APPROVAL':
      return withRental(state, action.rentalId, (r) => {
        const reason = action.reason.trim();
        if (!reason || closedForOffice(r)) return null;
        const key = action.record === 'pickup' ? 'pickup' : 'returnRecord';
        const record = r[key];
        if (!record.approved) return null;
        const stage = action.record === 'pickup' ? 'محضر الاستلام' : 'محضر الإرجاع';
        return {
          rental: { ...r, [key]: { ...record, approved: false, editedAfterApproval: true, editReason: reason } },
          actor: 'office',
          action: action.type,
          description: `تعديل بعد الاعتماد على ${stage}. السبب: ${reason}`,
        };
      }, at);

    case 'OPEN_CLAIM':
      return withRental(state, action.rentalId, (r) => {
        const description = action.description.trim();
        if (!r.returnRecord.approved || r.status !== 'in_progress') return null;
        if (!isWholeAmount(action.amount) || action.amount === 0 || !description) return null;
        return {
          rental: {
            ...r,
            claim: { amount: action.amount, description, expertNote: action.expertNote.trim(), openedAt: at },
          },
          actor: 'office',
          action: action.type,
          description: r.claim
            ? `عدّل المكتب مطالبة الأضرار إلى ${formatAmount(action.amount)}.`
            : `فتح المكتب مطالبة أضرار بمبلغ ${formatAmount(action.amount)}.`,
        };
      }, at);

    case 'REFER_INSURANCE':
      return withRental(state, action.rentalId, (r) => {
        if (!r.claim || r.insuranceReferred) return null;
        return {
          rental: { ...r, insuranceReferred: true },
          actor: 'office',
          action: action.type,
          description: 'إحالة للتأمين - محاكاة (تغيير حالة فقط، دون أي اتصال حقيقي).',
        };
      }, at);

    case 'SUBMIT_TO_REVIEWER':
      return withRental(state, action.rentalId, (r) => {
        if (r.status !== 'in_progress' || !r.returnRecord.approved || !r.claim) return null;
        const b = breakdownOf(r);
        return {
          rental: { ...r, status: 'under_review', submittedAt: at },
          actor: 'office',
          action: action.type,
          description: `أرسل المكتب الملف للمراجع البشري. مبلغ قيد المراجعة: ${formatAmount(b.heldAmount)}.`,
        };
      }, at);

    case 'RENTER_RESPOND':
      return withRental(state, action.rentalId, (r) => {
        const text = action.text.trim();
        if (r.status !== 'under_review' || r.renterResponse || !text) return null;
        return {
          rental: { ...r, renterResponse: { text, at } },
          actor: 'renter',
          action: action.type,
          description: 'أرسل المستأجر رده على المطالبة.',
        };
      }, at);

    case 'OFFICE_RESPOND':
      return withRental(state, action.rentalId, (r) => {
        const text = action.text.trim();
        if (r.status !== 'under_review' || r.officeResponse || !text) return null;
        return {
          rental: { ...r, officeResponse: { text, at } },
          actor: 'office',
          action: action.type,
          description: 'أرسل المكتب رده على رد المستأجر.',
        };
      }, at);

    case 'REVIEWER_DECIDE':
      return withRental(state, action.rentalId, (r) => {
        if (r.status !== 'under_review' || r.decision) return null;
        const b = breakdownOf(r);
        const result = resolveReview(b, action.outcome);
        if (!result.ok) return null;
        const reason = (action.outcome.kind === 'acceptPartial' ? action.outcome.reason : action.reason ?? '').trim();
        const labels = { reject: 'رفض المطالبة', acceptFull: 'قبول المطالبة كاملة', acceptPartial: 'قبول جزئي' };
        return {
          rental: {
            ...r,
            status: 'completed',
            decision: {
              outcome: action.outcome.kind,
              acceptedAmount: result.acceptedAmount,
              reason,
              at,
              heldAmount: b.heldAmount,
              refundedAfterReview: result.refundedAfterReview,
              totalRefund: result.totalRefund,
            },
          },
          actor: 'reviewer',
          action: action.type,
          description: `قرار المراجع: ${labels[action.outcome.kind]}. المبلغ الذي سيعاد بعد القرار: ${formatAmount(result.refundedAfterReview)}.${reason ? ` السبب: ${reason}` : ''}`,
        };
      }, at);

    case 'REOPEN_CASE':
      return withRental(state, action.rentalId, (r) => {
        const reason = action.reason.trim();
        if (r.status !== 'completed' || !r.decision || !reason) return null;
        return {
          rental: { ...r, status: 'under_review', decision: null },
          actor: 'reviewer',
          action: action.type,
          description: `إعادة فتح القضية وإلغاء القرار السابق. السبب: ${reason}`,
        };
      }, at);

    default:
      return state;
  }
}

export const STORAGE_KEY = 'withaq-demo-state';

export function loadState(storage: Pick<Storage, 'getItem'> | undefined, now: Date = new Date()): AppState {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.version === STATE_VERSION && Array.isArray(parsed.rentals) && Array.isArray(parsed.audit)) {
        return parsed;
      }
    }
  } catch {
    // Unreadable or unavailable storage: fall back to fresh seed data.
  }
  return createSeedState(now);
}

export type Persistence = 'saved' | 'unavailable';

interface StoreValue {
  state: AppState;
  dispatch: Dispatch<Action>;
  persistence: Persistence;
}

const StoreContext = createContext<StoreValue | null>(null);

function browserStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => loadState(browserStorage()));
  const [persistence, setPersistence] = useState<Persistence>('unavailable');

  useEffect(() => {
    try {
      const storage = browserStorage();
      if (!storage) throw new Error('no storage');
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
      setPersistence('saved');
    } catch {
      setPersistence('unavailable');
    }
  }, [state]);

  const value = useMemo(() => ({ state, dispatch, persistence }), [state, persistence]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside StoreProvider');
  return value;
}

export function useRental(id: string | undefined): RentalFile | undefined {
  const { state } = useStore();
  return state.rentals.find((r) => r.id === id);
}

export function auditFor(state: AppState, rentalId: string): AuditEntry[] {
  return state.audit.filter((e) => e.rentalId === rentalId);
}

import { computeBreakdown, type DepositBreakdown } from './deposit';
import type { FuelLevel, GuaranteeType, RentalFile, Role, WorkflowStatus } from './types';

export const STATUS_LABELS: Record<WorkflowStatus, string> = {
  new: 'جديد',
  in_progress: 'قيد التنفيذ',
  under_review: 'قيد المراجعة',
  completed: 'مكتمل',
};

export const LATE_LABEL = 'متأخر';

export function statusLabel(status: WorkflowStatus): string {
  return STATUS_LABELS[status];
}

/** "late" is derived, never stored: due date passed and return inspection not completed. */
export function isLate(rental: RentalFile, now: Date = new Date()): boolean {
  return now.getTime() > new Date(rental.dueAt).getTime() && !rental.returnRecord.approved;
}

export const ROLE_LABELS: Record<Role, string> = {
  renter: 'المستأجر',
  office: 'مكتب التأجير',
  reviewer: 'المراجع البشري',
};

export const FUEL_LABELS: Record<FuelLevel, string> = {
  empty: 'فارغ',
  quarter: 'ربع الخزان',
  half: 'نصف الخزان',
  three_quarters: 'ثلاثة أرباع الخزان',
  full: 'ممتلئ',
};

export const FUEL_ORDER: FuelLevel[] = ['empty', 'quarter', 'half', 'three_quarters', 'full'];

export const GUARANTEE_LABELS: Record<GuaranteeType, string> = {
  cash: 'وديعة نقدية',
  guarantor: 'كفيل',
  bond: 'سند لأمر',
};

export function lateFeeOf(rental: RentalFile): number {
  return rental.returnRecord.lateDays * rental.terms.lateFeePerDay;
}

export function breakdownOf(rental: RentalFile): DepositBreakdown {
  return computeBreakdown({
    deposit: rental.terms.deposit,
    lateFee: lateFeeOf(rental),
    fuelDifference: rental.returnRecord.fuelDifference,
    disputedAmount: rental.claim?.amount ?? 0,
  });
}

export function formatAmount(value: number): string {
  return `${new Intl.NumberFormat('en-US').format(value)} وحدة`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('ar', {
    dateStyle: 'medium',
    timeStyle: 'short',
    numberingSystem: 'latn',
  }).format(new Date(iso));
}

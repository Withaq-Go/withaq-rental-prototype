import type { AppState, InspectionRecord, RentalFile, ReturnRecord } from '../domain/types';

export const STATE_VERSION = 1;

/** The demo renter portal shows this file. */
export const RENTER_FILE_ID = 'RF-1001';

/** Values of the synthetic demo scenario on RF-1001 (entered manually during the flow). */
export const DEMO_SCENARIO = {
  lateFee: 30,
  lateDays: 1,
  fuelDifference: 20,
  disputedDamageClaim: 120,
  returnOdometer: 45250,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export function emptyInspection(): InspectionRecord {
  return {
    videoCaptured: false,
    renterInFrame: false,
    odometer: null,
    fuel: null,
    damageNote: '',
    driveNote: '',
    licenseVerified: false,
    approved: false,
    approvedAt: null,
    editedAfterApproval: false,
    editReason: null,
  };
}

export function emptyReturn(): ReturnRecord {
  return { ...emptyInspection(), lateDays: 0, fuelDifference: 0 };
}

export function createSeedState(now: Date = new Date()): AppState {
  const t = now.getTime();
  const pickup1001 = new Date(t - 4 * DAY_MS);
  const accepted1001 = new Date(pickup1001.getTime() - 60 * 60 * 1000);
  const due1001 = new Date(pickup1001.getTime() + 3 * DAY_MS);
  const pickup1002 = new Date(t + 2 * 60 * 60 * 1000);
  const due1002 = new Date(pickup1002.getTime() + 2 * DAY_MS);

  const rf1001: RentalFile = {
    id: 'RF-1001',
    renterName: 'مستأجر تجريبي',
    car: 'سيارة تجريبية - فئة اقتصادية',
    terms: {
      rent: 500,
      durationDays: 3,
      deposit: 300,
      guaranteeType: 'cash',
      lateFeePerDay: DEMO_SCENARIO.lateFee,
      licenseRequired: true,
    },
    contractAccepted: true,
    contractAcceptedAt: accepted1001.toISOString(),
    status: 'in_progress',
    pickupAt: pickup1001.toISOString(),
    dueAt: due1001.toISOString(),
    pickup: {
      videoCaptured: true,
      renterInFrame: true,
      odometer: 45000,
      fuel: 'three_quarters',
      damageNote: 'خدش سابق، مسجّل قبل التسليم - المصد الخلفي',
      driveNote: 'مسافة قصيرة - محاكاة',
      licenseVerified: true,
      approved: true,
      approvedAt: pickup1001.toISOString(),
      editedAfterApproval: false,
      editReason: null,
    },
    returnRecord: emptyReturn(),
    claim: null,
    insuranceReferred: false,
    submittedAt: null,
    renterResponse: null,
    officeResponse: null,
    decision: null,
  };

  const rf1002: RentalFile = {
    id: 'RF-1002',
    renterName: 'مستأجر تجريبي (ملف ثانٍ)',
    car: 'سيارة تجريبية - فئة متوسطة',
    terms: {
      rent: 400,
      durationDays: 2,
      deposit: 250,
      guaranteeType: 'cash',
      lateFeePerDay: 25,
      licenseRequired: true,
    },
    contractAccepted: false,
    contractAcceptedAt: null,
    status: 'new',
    pickupAt: pickup1002.toISOString(),
    dueAt: due1002.toISOString(),
    pickup: emptyInspection(),
    returnRecord: emptyReturn(),
    claim: null,
    insuranceReferred: false,
    submittedAt: null,
    renterResponse: null,
    officeResponse: null,
    decision: null,
  };

  return {
    version: STATE_VERSION,
    role: null,
    rentals: [rf1001, rf1002],
    audit: [
      {
        id: 'A-1',
        at: accepted1001.toISOString(),
        actor: 'renter',
        rentalId: 'RF-1001',
        action: 'ACCEPT_CONTRACT',
        description: 'وافق المستأجر على شروط العقد.',
      },
      {
        id: 'A-2',
        at: pickup1001.toISOString(),
        actor: 'office',
        rentalId: 'RF-1001',
        action: 'APPROVE_PICKUP',
        description: 'اعتمد المكتب محضر الاستلام وأُقفل السجل.',
      },
    ],
  };
}

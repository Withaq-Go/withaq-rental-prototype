export type Role = 'renter' | 'office' | 'reviewer';

export type WorkflowStatus = 'new' | 'in_progress' | 'under_review' | 'completed';

export type GuaranteeType = 'cash' | 'guarantor' | 'bond';

export type FuelLevel = 'empty' | 'quarter' | 'half' | 'three_quarters' | 'full';

export interface ContractTerms {
  rent: number;
  durationDays: number;
  deposit: number;
  guaranteeType: GuaranteeType;
  lateFeePerDay: number;
  licenseRequired: boolean;
}

export interface InspectionRecord {
  videoCaptured: boolean;
  renterInFrame: boolean;
  odometer: number | null;
  fuel: FuelLevel | null;
  damageNote: string;
  driveNote: string;
  licenseVerified: boolean;
  approved: boolean;
  approvedAt: string | null;
  editedAfterApproval: boolean;
  editReason: string | null;
}

export interface ReturnRecord extends InspectionRecord {
  lateDays: number;
  fuelDifference: number;
}

export type InspectionPatch = Partial<
  Pick<
    InspectionRecord,
    'videoCaptured' | 'renterInFrame' | 'odometer' | 'fuel' | 'damageNote' | 'driveNote' | 'licenseVerified'
  >
>;

export interface DamageClaim {
  amount: number;
  description: string;
  expertNote: string;
  openedAt: string;
}

export interface PartyResponse {
  text: string;
  at: string;
}

export type ReviewOutcomeKind = 'reject' | 'acceptFull' | 'acceptPartial';

export interface ReviewDecision {
  outcome: ReviewOutcomeKind;
  acceptedAmount: number;
  reason: string;
  at: string;
  heldAmount: number;
  refundedAfterReview: number;
  totalRefund: number;
}

export interface RentalFile {
  id: string;
  renterName: string;
  car: string;
  terms: ContractTerms;
  contractAccepted: boolean;
  contractAcceptedAt: string | null;
  status: WorkflowStatus;
  pickupAt: string;
  dueAt: string;
  pickup: InspectionRecord;
  returnRecord: ReturnRecord;
  claim: DamageClaim | null;
  insuranceReferred: boolean;
  submittedAt: string | null;
  renterResponse: PartyResponse | null;
  officeResponse: PartyResponse | null;
  decision: ReviewDecision | null;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: Role;
  rentalId: string;
  action: string;
  description: string;
}

export interface AppState {
  version: number;
  role: Role | null;
  rentals: RentalFile[];
  audit: AuditEntry[];
}

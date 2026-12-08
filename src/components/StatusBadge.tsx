import { LATE_LABEL, statusLabel } from '../domain/status';
import type { WorkflowStatus } from '../domain/types';

type BadgeKind = WorkflowStatus | 'late';

function Shape({ kind }: { kind: BadgeKind }) {
  const common = { viewBox: '0 0 16 16', 'aria-hidden': true, focusable: false } as const;
  switch (kind) {
    case 'new':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6" fill="currentColor" />
        </svg>
      );
    case 'in_progress':
      return (
        <svg {...common}>
          <rect x="2.5" y="2.5" width="11" height="11" fill="currentColor" />
        </svg>
      );
    case 'under_review':
      return (
        <svg {...common}>
          <path d="M8 1.5 14.5 8 8 14.5 1.5 8Z" fill="currentColor" />
        </svg>
      );
    case 'completed':
      return (
        <svg {...common}>
          <path d="M2.5 8.5 6.5 12.5 13.5 4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'late':
      return (
        <svg {...common}>
          <path d="M8 1.5 15 14H1Z" fill="currentColor" />
        </svg>
      );
  }
}

export function StatusBadge({ status }: { status: WorkflowStatus }) {
  return (
    <span className={`badge badge--${status}`} data-status={status}>
      <Shape kind={status} />
      {statusLabel(status)}
    </span>
  );
}

export function ApprovalBadge({ approved }: { approved: boolean }) {
  return approved ? (
    <span className="badge badge--in_progress" data-testid="approved-badge">
      <Shape kind="completed" />
      معتمد ومقفل
    </span>
  ) : (
    <span className="badge badge--new">
      <Shape kind="new" />
      غير معتمد بعد
    </span>
  );
}

export function EditedBadge() {
  return (
    <span className="badge badge--late">
      <Shape kind="late" />
      معدّل بعد الاعتماد
    </span>
  );
}

export function LateBadge() {
  return (
    <span className="badge badge--late" data-status="late">
      <Shape kind="late" />
      {LATE_LABEL}
    </span>
  );
}

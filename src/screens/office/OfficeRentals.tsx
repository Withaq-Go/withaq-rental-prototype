import { Link } from 'react-router-dom';
import { ButtonLink } from '../../components/Button';
import { LateBadge, StatusBadge } from '../../components/StatusBadge';
import { formatDateTime, isLate } from '../../domain/status';
import type { RentalFile } from '../../domain/types';
import { useStore } from '../../state/store';

export function officeNextAction(r: RentalFile): { label: string; to: string } {
  if (!r.pickup.approved && r.status !== 'under_review' && r.status !== 'completed') {
    return { label: r.pickup.editedAfterApproval ? 'متابعة تعديل محضر الاستلام' : 'بدء فحص الاستلام', to: `/office/rentals/${r.id}/pickup` };
  }
  if (r.status === 'in_progress' && !r.returnRecord.approved) {
    return { label: 'فحص الإرجاع', to: `/office/rentals/${r.id}/return` };
  }
  if (r.status === 'in_progress') return { label: 'التسوية', to: `/office/settlement/${r.id}` };
  if (r.status === 'under_review' && r.renterResponse && !r.officeResponse) {
    return { label: 'الرد على رد المستأجر', to: `/office/settlement/${r.id}` };
  }
  if (r.status === 'under_review') return { label: 'متابعة الملف', to: `/office/settlement/${r.id}` };
  return { label: 'عرض التسوية', to: `/office/settlement/${r.id}` };
}

export function RentalCard({ rental }: { rental: RentalFile }) {
  const action = officeNextAction(rental);
  return (
    <li className="card" data-testid={`rental-${rental.id}`}>
      <div className="card__head">
        <h2 className="card__title">{rental.id}</h2>
        <div className="badges">
          <StatusBadge status={rental.status} />
          {isLate(rental) && <LateBadge />}
        </div>
      </div>
      <dl className="rows">
        <div className="row">
          <dt>المستأجر</dt>
          <dd>{rental.renterName}</dd>
        </div>
        <div className="row">
          <dt>السيارة</dt>
          <dd>{rental.car}</dd>
        </div>
        <div className="row">
          <dt>موعد الإرجاع</dt>
          <dd>{formatDateTime(rental.dueAt)}</dd>
        </div>
      </dl>
      <ButtonLink to={action.to}>{action.label}</ButtonLink>
      {rental.pickup.approved && (
        <Link className="btn btn--secondary" to={`/office/rentals/${rental.id}/pickup`}>
          محضر الاستلام
        </Link>
      )}
    </li>
  );
}

export function OfficeRentals() {
  const { state } = useStore();
  return (
    <>
      <div className="screen-title">
        <h1>ملفات التأجير</h1>
        <p>{state.rentals.length} ملفات تجريبية</p>
      </div>
      <ul className="stack">
        {state.rentals.map((r) => (
          <RentalCard key={r.id} rental={r} />
        ))}
      </ul>
    </>
  );
}

import { ButtonLink } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { LateBadge, StatusBadge } from '../../components/StatusBadge';
import { RENTER_FILE_ID } from '../../data/seed';
import { formatAmount, formatDateTime, isLate } from '../../domain/status';
import type { RentalFile } from '../../domain/types';
import { useRental } from '../../state/store';

function nextAction(r: RentalFile): { label: string; to: string } {
  if (!r.contractAccepted) return { label: 'مراجعة العقد والموافقة', to: '/renter/contract' };
  if (r.status === 'under_review' && !r.renterResponse) return { label: 'الرد على المطالبة', to: '/renter/dispute' };
  if (r.status === 'completed') return { label: 'عرض المبلغ النهائي المعاد', to: '/renter/deposit' };
  if (r.returnRecord.approved) return { label: 'عرض تفصيل الوديعة', to: '/renter/deposit' };
  return { label: 'عرض محضر الاستلام', to: '/renter/pickup' };
}

export function RenterHome() {
  const rental = useRental(RENTER_FILE_ID);
  if (!rental) return <Notice tone="warning">الملف غير موجود.</Notice>;
  const late = isLate(rental);
  const action = nextAction(rental);

  return (
    <>
      <div className="screen-title">
        <h1>مرحبًا بك</h1>
        <p>{rental.renterName}</p>
      </div>

      <section className="card card--accent" aria-labelledby="file-title">
        <div className="card__head">
          <h2 id="file-title" className="card__title">
            ملف التأجير {rental.id}
          </h2>
          <div className="badges">
            <StatusBadge status={rental.status} />
            {late && <LateBadge />}
          </div>
        </div>
        <dl className="rows">
          <div className="row">
            <dt>السيارة</dt>
            <dd>{rental.car}</dd>
          </div>
          <div className="row">
            <dt>موعد الإرجاع</dt>
            <dd>{formatDateTime(rental.dueAt)}</dd>
          </div>
          <div className="row">
            <dt>الوديعة</dt>
            <dd>{formatAmount(rental.terms.deposit)}</dd>
          </div>
          {rental.decision && (
            <div className="row">
              <dt>إجمالي المبلغ المعاد</dt>
              <dd data-testid="home-final-total">{formatAmount(rental.decision.totalRefund)}</dd>
            </div>
          )}
        </dl>
        {late && (
          <Notice tone="warning">تجاوز الملف موعد الإرجاع المتفق عليه. تُحتسب رسوم التأخير يدويًا عند فحص الإرجاع.</Notice>
        )}
        <ButtonLink to={action.to}>{action.label}</ButtonLink>
      </section>

      <div className="btn-row">
        <ButtonLink to="/renter/pickup" variant="secondary">
          محضر الاستلام
        </ButtonLink>
        <ButtonLink to="/renter/contract" variant="secondary">
          شروط العقد
        </ButtonLink>
      </div>
    </>
  );
}

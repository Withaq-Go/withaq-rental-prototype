import { ButtonLink } from '../../components/Button';
import { MoneyBreakdown } from '../../components/MoneyBreakdown';
import { Notice } from '../../components/Notice';
import { StatusBadge } from '../../components/StatusBadge';
import { RENTER_FILE_ID } from '../../data/seed';
import { breakdownOf, formatAmount, formatDateTime } from '../../domain/status';
import { useRental } from '../../state/store';

export function RenterDeposit() {
  const rental = useRental(RENTER_FILE_ID);
  if (!rental) return <Notice tone="warning">الملف غير موجود.</Notice>;

  if (!rental.returnRecord.approved) {
    return (
      <>
        <div className="screen-title">
          <h1>الوديعة</h1>
          <p>ملف {rental.id}</p>
        </div>
        <section className="card">
          <dl className="rows">
            <div className="row">
              <dt>الوديعة المدفوعة</dt>
              <dd>{formatAmount(rental.terms.deposit)}</dd>
            </div>
          </dl>
          <Notice>لم يكتمل فحص الإرجاع بعد. يظهر تفصيل الوديعة بعد اعتماد محضر الإرجاع.</Notice>
        </section>
      </>
    );
  }

  const b = breakdownOf(rental);
  return (
    <>
      <div className="screen-title">
        <h1>الوديعة</h1>
        <p>ملف {rental.id}</p>
      </div>
      <div className="badges">
        <StatusBadge status={rental.status} />
      </div>

      {rental.decision ? (
        <Notice tone="success" title="صدر قرار المراجع البشري">
          وقت القرار: {formatDateTime(rental.decision.at)}
        </Notice>
      ) : rental.status === 'under_review' ? (
        <Notice title="مبلغ قيد المراجعة">
          جزء من الوديعة محجوز مؤقتًا إلى أن يتخذ المراجع البشري قراره. لم يُخصم هذا المبلغ.
        </Notice>
      ) : null}

      <MoneyBreakdown breakdown={b} claimAmount={rental.claim?.amount ?? 0} decision={rental.decision} />

      {rental.status === 'under_review' && !rental.renterResponse && (
        <ButtonLink to="/renter/dispute">الرد على المطالبة</ButtonLink>
      )}
    </>
  );
}

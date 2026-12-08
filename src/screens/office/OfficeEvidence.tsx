import { Link } from 'react-router-dom';
import { InspectionSummary } from '../../components/InspectionSummary';
import { Notice } from '../../components/Notice';
import { StatusBadge } from '../../components/StatusBadge';
import { useStore } from '../../state/store';

export function OfficeEvidence() {
  const { state } = useStore();
  return (
    <>
      <div className="screen-title">
        <h1>الفحص والأدلة</h1>
        <p>محاضر الاستلام والإرجاع لكل ملف</p>
      </div>
      <Notice tone="demo">سجل أدلة - للمراجعة فقط. جميع الوسائط محاكاة، والسجل غير ملزم قانونيًا.</Notice>

      {state.rentals.map((r) => {
        const canReturn = r.pickup.approved && r.status === 'in_progress';
        return (
          <section key={r.id} className="stack" aria-labelledby={`ev-${r.id}`}>
            <div className="card__head">
              <h2 id={`ev-${r.id}`} className="section-title">
                {r.id}
              </h2>
              <StatusBadge status={r.status} />
            </div>
            <div className="btn-row">
              <Link className="btn btn--secondary" to={`/office/rentals/${r.id}/pickup`}>
                {r.pickup.approved ? 'محضر الاستلام' : 'بدء فحص الاستلام'}
              </Link>
              {(canReturn || r.returnRecord.approved) && (
                <Link className="btn btn--secondary" to={`/office/rentals/${r.id}/return`}>
                  {r.returnRecord.approved ? 'محضر الإرجاع' : 'فحص الإرجاع'}
                </Link>
              )}
            </div>
            <InspectionSummary stage="pickup" record={r.pickup} />
            {r.pickup.approved && (
              <InspectionSummary stage="return" record={r.returnRecord} lateFeePerDay={r.terms.lateFeePerDay} />
            )}
          </section>
        );
      })}
    </>
  );
}

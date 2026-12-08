import { Link } from 'react-router-dom';
import { OUTCOME_LABELS } from '../../components/CaseCards';
import { Notice } from '../../components/Notice';
import { StatusBadge } from '../../components/StatusBadge';
import { breakdownOf, formatAmount, formatDateTime } from '../../domain/status';
import { useStore } from '../../state/store';

export function ReviewerQueue({ mode }: { mode: 'queue' | 'summary' }) {
  const { state } = useStore();
  const queue = state.rentals.filter((r) => r.status === 'under_review');
  const decided = state.rentals.filter((r) => r.status === 'completed' && r.decision);

  if (mode === 'summary') {
    return (
      <>
        <div className="screen-title">
          <h1>الملخص</h1>
          <p>نظرة عامة على القضايا</p>
        </div>
        <ul className="stack">
          <li className="card card--accent">
            <span className="muted">قضايا قيد المراجعة</span>
            <span className="stat">{queue.length}</span>
          </li>
          <li className="card card--accent">
            <span className="muted">قرارات مكتملة</span>
            <span className="stat">{decided.length}</span>
          </li>
        </ul>
        <h2 className="section-title">القرارات المكتملة</h2>
        {decided.length === 0 ? (
          <p className="muted">لا توجد قرارات بعد.</p>
        ) : (
          <ul className="stack">
            {decided.map((r) => (
              <li key={r.id} className="card">
                <div className="card__head">
                  <h3 className="card__title">{r.id}</h3>
                  <StatusBadge status={r.status} />
                </div>
                <dl className="rows">
                  <div className="row">
                    <dt>القرار</dt>
                    <dd>{r.decision && OUTCOME_LABELS[r.decision.outcome]}</dd>
                  </div>
                  <div className="row">
                    <dt>إجمالي المبلغ المعاد</dt>
                    <dd>{r.decision && formatAmount(r.decision.totalRefund)}</dd>
                  </div>
                  <div className="row">
                    <dt>وقت القرار</dt>
                    <dd>{r.decision && formatDateTime(r.decision.at)}</dd>
                  </div>
                </dl>
                <Link className="btn btn--secondary" to={`/reviewer/cases/${r.id}`}>
                  عرض القضية
                </Link>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <>
      <div className="screen-title">
        <h1>القضايا قيد المراجعة</h1>
        <p>القرار يدوي بالكامل. لا توجد قرارات تلقائية.</p>
      </div>
      {queue.length === 0 ? (
        <Notice>لا توجد قضايا قيد المراجعة حاليًا.</Notice>
      ) : (
        <ul className="stack">
          {queue.map((r) => {
            const b = breakdownOf(r);
            return (
              <li key={r.id} className="card" data-testid={`case-${r.id}`}>
                <div className="card__head">
                  <h2 className="card__title">{r.id}</h2>
                  <StatusBadge status={r.status} />
                </div>
                <dl className="rows">
                  <div className="row">
                    <dt>مبلغ قيد المراجعة</dt>
                    <dd>{formatAmount(b.heldAmount)}</dd>
                  </div>
                  <div className="row">
                    <dt>رد المستأجر</dt>
                    <dd>{r.renterResponse ? 'وصل' : 'لم يصل بعد'}</dd>
                  </div>
                  <div className="row">
                    <dt>رد المكتب</dt>
                    <dd>{r.officeResponse ? 'وصل' : 'لم يصل بعد'}</dd>
                  </div>
                </dl>
                <Link className="btn btn--primary" to={`/reviewer/cases/${r.id}`}>
                  فتح القضية
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

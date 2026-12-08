import { Link } from 'react-router-dom';
import { isLate } from '../../domain/status';
import { useStore } from '../../state/store';
import { officeNextAction } from './OfficeRentals';

export function OfficeDashboard() {
  const { state } = useStore();
  const now = new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  const active = state.rentals.filter((r) => r.status === 'in_progress').length;
  const dueToday = state.rentals.filter(
    (r) => r.status === 'in_progress' && !r.returnRecord.approved && new Date(r.dueAt) <= endOfToday,
  ).length;
  const lateCount = state.rentals.filter((r) => isLate(r, now)).length;
  const openClaims = state.rentals.filter((r) => r.claim && r.status !== 'completed').length;
  const underReview = state.rentals.filter((r) => r.status === 'under_review').length;

  const stats = [
    { label: 'تأجير نشط', value: active },
    { label: 'إرجاع مستحق اليوم', value: dueToday, note: lateCount > 0 ? `منها ${lateCount} متأخر` : undefined },
    { label: 'مطالبات مفتوحة', value: openClaims },
    { label: 'قيد المراجعة', value: underReview },
  ];

  return (
    <>
      <div className="screen-title">
        <h1>لوحة المكتب</h1>
        <p>مكتب تأجير تجريبي</p>
      </div>

      <ul className="stack" aria-label="ملخص">
        {stats.map((s) => (
          <li key={s.label} className="card card--accent">
            <span className="muted">{s.label}</span>
            <span className="stat">{s.value}</span>
            {s.note && <span className="field__error">{s.note}</span>}
          </li>
        ))}
      </ul>

      <section className="stack" aria-labelledby="quick-title">
        <h2 id="quick-title" className="section-title">
          إجراءات سريعة
        </h2>
        <ul className="btn-row">
          {state.rentals.map((r) => {
            const a = officeNextAction(r);
            return (
              <li key={r.id}>
                <Link className="btn btn--secondary" to={a.to}>
                  {a.label} - {r.id}
                </Link>
              </li>
            );
          })}
          <li>
            <Link className="btn btn--secondary" to="/office/evidence">
              سجل الأدلة
            </Link>
          </li>
        </ul>
      </section>
    </>
  );
}

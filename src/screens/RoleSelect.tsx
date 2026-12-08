import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { DISCLAIMER, Notice } from '../components/Notice';
import { Logo } from '../components/PhoneFrame';
import type { Role } from '../domain/types';
import { useStore } from '../state/store';

const ENTRIES: { role: Role; label: string; to: string }[] = [
  { role: 'renter', label: 'دخول كمستأجر', to: '/renter' },
  { role: 'office', label: 'دخول كمكتب تأجير', to: '/office' },
  { role: 'reviewer', label: 'دخول كمراجع بشري', to: '/reviewer/cases' },
];

export function RoleSelect() {
  const { dispatch } = useStore();
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const enter = (role: Role, to: string) => {
    dispatch({ type: 'SWITCH_ROLE', role });
    navigate(to);
  };

  const reset = () => {
    dispatch({ type: 'RESET_DEMO' });
    setConfirmReset(false);
    setResetDone(true);
  };

  return (
    <>
      <section className="hero">
        <Logo className="hero__logo" />
        <h1 className="hero__title">
          وثاق <span>/ Withaq</span>
        </h1>
        <p className="hero__team">فريق ميدان / Maydan</p>
        <p className="muted">نموذج تجريبي لتوثيق استلام السيارة وإرجاعها وتسوية الوديعة بشفافية.</p>
      </section>

      <nav aria-label="اختيار الدور" className="btn-row">
        {ENTRIES.map((entry) => (
          <Button key={entry.role} large onClick={() => enter(entry.role, entry.to)}>
            {entry.label}
          </Button>
        ))}
      </nav>

      <Notice tone="demo" title="تنبيه">
        {DISCLAIMER}
      </Notice>

      <section className="card" aria-labelledby="reset-title">
        <h2 id="reset-title" className="card__title">
          البيانات التجريبية
        </h2>
        <p className="muted">تعيد هذه العملية جميع الملفات وسجل الأحداث إلى حالتها الأولى.</p>
        {resetDone && <Notice tone="success">تمت إعادة ضبط البيانات التجريبية.</Notice>}
        {confirmReset ? (
          <div className="btn-row">
            <Button variant="important" onClick={reset}>
              تأكيد إعادة الضبط
            </Button>
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>
              إلغاء
            </Button>
          </div>
        ) : (
          <Button
            variant="secondary"
            onClick={() => {
              setResetDone(false);
              setConfirmReset(true);
            }}
          >
            إعادة ضبط البيانات التجريبية
          </Button>
        )}
      </section>
    </>
  );
}

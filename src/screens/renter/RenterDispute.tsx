import { useState } from 'react';
import { Button } from '../../components/Button';
import { ClaimCard, DecisionCard, ResponseCard } from '../../components/CaseCards';
import { Notice } from '../../components/Notice';
import { StatusBadge } from '../../components/StatusBadge';
import { Timeline } from '../../components/Timeline';
import { RENTER_FILE_ID } from '../../data/seed';
import { auditFor, useRental, useStore } from '../../state/store';

export function RenterDispute() {
  const rental = useRental(RENTER_FILE_ID);
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!rental) return <Notice tone="warning">الملف غير موجود.</Notice>;

  const submitted = rental.status === 'under_review' || rental.status === 'completed';

  const send = () => {
    if (!text.trim()) {
      setError('اكتب ردك قبل الإرسال.');
      return;
    }
    dispatch({ type: 'RENTER_RESPOND', rentalId: rental.id, text });
    setText('');
    setError(null);
  };

  return (
    <>
      <div className="screen-title">
        <h1>الرد على المطالبة</h1>
        <p>ملف {rental.id}</p>
      </div>

      {!rental.claim || !submitted ? (
        <Notice>لا توجد مطالبة مرسلة للمراجعة على هذا الملف حاليًا.</Notice>
      ) : (
        <>
          <div className="badges">
            <StatusBadge status={rental.status} />
          </div>
          <ClaimCard claim={rental.claim} />

          {rental.renterResponse ? (
            <ResponseCard title="ردك على المطالبة" response={rental.renterResponse} />
          ) : rental.status === 'under_review' ? (
            <section className="card" aria-label="إرسال الرد">
              <div className="field">
                <label className="field__label" htmlFor="renter-reply">
                  ردك على المطالبة
                </label>
                <textarea
                  id="renter-reply"
                  className="input"
                  value={text}
                  aria-invalid={error ? true : undefined}
                  onChange={(e) => setText(e.target.value)}
                />
                <span className="field__hint">يصل ردك إلى المكتب والمراجع البشري.</span>
              </div>
              {error && (
                <p className="field__error" role="alert">
                  {error}
                </p>
              )}
              <Button onClick={send}>إرسال الرد</Button>
            </section>
          ) : null}

          {rental.renterResponse && rental.status === 'under_review' && (
            <Notice tone="success" title="تم إرسال ردك">
              الملف الآن قيد المراجعة لدى المراجع البشري.
            </Notice>
          )}

          {rental.officeResponse && <ResponseCard title="رد المكتب" response={rental.officeResponse} />}
          {rental.decision && <DecisionCard decision={rental.decision} />}
        </>
      )}

      <section className="card" aria-labelledby="timeline-title">
        <h2 id="timeline-title" className="card__title">
          سجل الأحداث
        </h2>
        <Timeline entries={auditFor(state, rental.id)} />
      </section>
    </>
  );
}

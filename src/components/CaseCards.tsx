import { formatAmount, formatDateTime } from '../domain/status';
import type { DamageClaim, PartyResponse, ReviewDecision } from '../domain/types';
import { MediaPlaceholder } from './MediaPlaceholder';

export const OUTCOME_LABELS: Record<ReviewDecision['outcome'], string> = {
  reject: 'رفض المطالبة',
  acceptFull: 'قبول المطالبة كاملة',
  acceptPartial: 'قبول جزئي',
};

export function ClaimCard({ claim }: { claim: DamageClaim }) {
  return (
    <section className="card card--warning" aria-label="مطالبة الأضرار">
      <div className="card__head">
        <h3 className="card__title">مطالبة أضرار</h3>
        <strong>{formatAmount(claim.amount)}</strong>
      </div>
      <p>{claim.description}</p>
      <MediaPlaceholder kind="photo" caption="صورة تجريبية للضرر المطالب به" />
      <div className="stack">
        <span className="field__label">ملاحظة الخبير (نص تجريبي)</span>
        <p className="quote">{claim.expertNote || 'تقرير خبير - محاكاة. لم تُضف ملاحظة.'}</p>
      </div>
      <p className="muted">فُتحت المطالبة: {formatDateTime(claim.openedAt)}</p>
    </section>
  );
}

export function ResponseCard({ title, response }: { title: string; response: PartyResponse | null }) {
  return (
    <section className="card" aria-label={title}>
      <h3 className="card__title">{title}</h3>
      {response ? (
        <>
          <p className="quote">{response.text}</p>
          <p className="muted">{formatDateTime(response.at)}</p>
        </>
      ) : (
        <p className="muted">لم يصل رد بعد.</p>
      )}
    </section>
  );
}

export function DecisionCard({ decision }: { decision: ReviewDecision }) {
  return (
    <section className="card card--accent" aria-label="قرار المراجع البشري" data-testid="decision-card">
      <h3 className="card__title">قرار المراجع البشري</h3>
      <dl className="rows">
        <div className="row">
          <dt>القرار</dt>
          <dd>{OUTCOME_LABELS[decision.outcome]}</dd>
        </div>
        {decision.outcome === 'acceptPartial' && (
          <div className="row">
            <dt>المبلغ المقبول من المطالبة</dt>
            <dd>{formatAmount(decision.acceptedAmount)}</dd>
          </div>
        )}
        <div className="row">
          <dt>المبلغ الذي سيعاد بعد القرار</dt>
          <dd>{formatAmount(decision.refundedAfterReview)}</dd>
        </div>
        <div className="row">
          <dt>إجمالي المبلغ المعاد للمستأجر</dt>
          <dd>{formatAmount(decision.totalRefund)}</dd>
        </div>
        <div className="row">
          <dt>السبب</dt>
          <dd>{decision.reason || 'لم يُذكر سبب'}</dd>
        </div>
        <div className="row">
          <dt>وقت القرار</dt>
          <dd>{formatDateTime(decision.at)}</dd>
        </div>
      </dl>
    </section>
  );
}

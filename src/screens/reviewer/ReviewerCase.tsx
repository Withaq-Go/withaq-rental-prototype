import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import { ClaimCard, DecisionCard, OUTCOME_LABELS, ResponseCard } from '../../components/CaseCards';
import { InspectionSummary } from '../../components/InspectionSummary';
import { MoneyBreakdown } from '../../components/MoneyBreakdown';
import { Notice } from '../../components/Notice';
import { StatusBadge } from '../../components/StatusBadge';
import { Timeline } from '../../components/Timeline';
import { resolveReview, type DepositBreakdown, type ReviewOutcome } from '../../domain/deposit';
import { breakdownOf, formatAmount } from '../../domain/status';
import type { RentalFile, ReviewOutcomeKind } from '../../domain/types';
import { auditFor, useRental, useStore } from '../../state/store';
import { ContractRows } from '../renter/RenterContract';

const WHOLE = /^\d+$/;

function DecisionArea({ rental, breakdown }: { rental: RentalFile; breakdown: DepositBreakdown }) {
  const { dispatch } = useStore();
  const [kind, setKind] = useState<ReviewOutcomeKind | null>(null);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);

  const outcome: ReviewOutcome | null =
    kind === 'acceptPartial'
      ? { kind, acceptedAmount: WHOLE.test(amount) ? Number(amount) : Number.NaN, reason }
      : kind
        ? { kind }
        : null;
  const preview = outcome ? resolveReview(breakdown, outcome) : null;

  const choose = (k: ReviewOutcomeKind) => {
    setKind(k);
    setConfirming(false);
  };

  return (
    <section className="card card--accent" aria-labelledby="decision-title">
      <h2 id="decision-title" className="card__title">
        القرار
      </h2>
      <p className="muted">
        المبلغ قيد المراجعة: {formatAmount(breakdown.heldAmount)}. اختر القرار يدويًا ثم أكّده.
      </p>
      <div className="btn-row" role="group" aria-label="خيارات القرار">
        {(['reject', 'acceptFull', 'acceptPartial'] as ReviewOutcomeKind[]).map((k) => (
          <Button key={k} variant="secondary" aria-pressed={kind === k} onClick={() => choose(k)}>
            {OUTCOME_LABELS[k]}
          </Button>
        ))}
      </div>

      {kind === 'acceptPartial' && (
        <div className="field">
          <label className="field__label" htmlFor="partial-amount">
            المبلغ المقبول من المطالبة (من 0 إلى {breakdown.heldAmount})
          </label>
          <input
            id="partial-amount"
            className="input"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value.trim());
              setConfirming(false);
            }}
          />
        </div>
      )}

      {kind && (
        <div className="field">
          <label className="field__label" htmlFor="decision-reason">
            {kind === 'acceptPartial' ? 'سبب القرار (مطلوب)' : 'سبب القرار (اختياري)'}
          </label>
          <textarea
            id="decision-reason"
            className="input"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setConfirming(false);
            }}
          />
        </div>
      )}

      {preview && !preview.ok && (kind !== 'acceptPartial' || amount !== '' || reason !== '') && (
        <p className="field__error" role="alert">
          {preview.error}
        </p>
      )}

      {preview?.ok && (
        <Notice title={`المبلغ الذي سيعاد بعد القرار: ${preview.refundedAfterReview} وحدة`}>
          إجمالي ما يُعاد للمستأجر: {formatAmount(preview.totalRefund)} (منها {formatAmount(breakdown.immediateRefund)} معاد مباشرة).
        </Notice>
      )}

      {kind && !confirming && (
        <Button disabled={!preview?.ok} onClick={() => setConfirming(true)}>
          متابعة إلى التأكيد
        </Button>
      )}

      {confirming && preview?.ok && outcome && kind && (
        <div className="stack" role="group" aria-label="تأكيد القرار">
          <Notice tone="warning" title="تأكيد القرار">
            القرار «{OUTCOME_LABELS[kind]}» نهائي ولا يتغير إلا عبر «إعادة فتح» مسجّلة.
          </Notice>
          <Button
            variant="important"
            onClick={() => dispatch({ type: 'REVIEWER_DECIDE', rentalId: rental.id, outcome, reason })}
          >
            تأكيد القرار
          </Button>
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            رجوع
          </Button>
        </div>
      )}
    </section>
  );
}

function ReopenArea({ rental }: { rental: RentalFile }) {
  const { dispatch } = useStore();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        إعادة فتح
      </Button>
    );
  }
  return (
    <section className="card card--warning" aria-label="إعادة فتح القضية">
      <div className="field">
        <label className="field__label" htmlFor="reopen-reason">
          سبب إعادة الفتح
        </label>
        <textarea id="reopen-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
        <span className="field__hint">يُلغى القرار الحالي ويعود الملف «قيد المراجعة»، ويُسجّل ذلك في سجل الأحداث.</span>
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      <div className="btn-row">
        <Button
          variant="important"
          onClick={() => {
            if (!reason.trim()) return setError('سبب إعادة الفتح مطلوب.');
            dispatch({ type: 'REOPEN_CASE', rentalId: rental.id, reason });
          }}
        >
          تأكيد إعادة الفتح
        </Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          إلغاء
        </Button>
      </div>
    </section>
  );
}

export function ReviewerCase() {
  const { id } = useParams();
  const rental = useRental(id);
  const { state } = useStore();
  if (!rental) return <Notice tone="warning">القضية غير موجودة.</Notice>;
  const b = breakdownOf(rental);

  return (
    <>
      <div className="screen-title">
        <h1>القضية {rental.id}</h1>
        <p>{rental.car}</p>
      </div>

      <section className="card" aria-labelledby="sum-title">
        <div className="card__head">
          <h2 id="sum-title" className="card__title">
            الملخص
          </h2>
          <StatusBadge status={rental.status} />
        </div>
        <dl className="rows">
          <div className="row">
            <dt>المستأجر</dt>
            <dd>{rental.renterName}</dd>
          </div>
          <div className="row">
            <dt>الوديعة</dt>
            <dd>{formatAmount(rental.terms.deposit)}</dd>
          </div>
          <div className="row">
            <dt>مبلغ المطالبة</dt>
            <dd>{rental.claim ? formatAmount(rental.claim.amount) : 'لا توجد مطالبة'}</dd>
          </div>
          <div className="row">
            <dt>مبلغ قيد المراجعة</dt>
            <dd>{formatAmount(b.heldAmount)}</dd>
          </div>
        </dl>
        <Notice>المراجع البشري يقرر في تسوية الوديعة ضمن هذا النموذج التجريبي فقط، وليس جهة قانونية.</Notice>
      </section>

      <section className="card" aria-labelledby="tl-title">
        <h2 id="tl-title" className="card__title">
          سجل الأحداث
        </h2>
        <Timeline entries={auditFor(state, rental.id)} />
      </section>

      <section className="card" aria-labelledby="contract-title">
        <h2 id="contract-title" className="card__title">
          العقد
        </h2>
        <ContractRows rental={rental} />
      </section>

      <Notice tone="demo">سجل أدلة - للمراجعة فقط.</Notice>
      <InspectionSummary stage="pickup" record={rental.pickup} />
      <InspectionSummary stage="return" record={rental.returnRecord} lateFeePerDay={rental.terms.lateFeePerDay} />
      {rental.claim && <ClaimCard claim={rental.claim} />}

      <ResponseCard title="رد المستأجر" response={rental.renterResponse} />
      <ResponseCard title="رد المكتب" response={rental.officeResponse} />

      <section className="stack" aria-labelledby="money-title">
        <h2 id="money-title" className="section-title">
          تفصيل الوديعة
        </h2>
        <MoneyBreakdown breakdown={b} claimAmount={rental.claim?.amount ?? 0} decision={rental.decision} />
      </section>

      {rental.status === 'under_review' && <DecisionArea rental={rental} breakdown={b} />}
      {rental.status === 'completed' && rental.decision && (
        <>
          <Notice tone="success" title="القرار مسجّل والحالة: مكتمل" />
          <DecisionCard decision={rental.decision} />
          <ReopenArea rental={rental} />
        </>
      )}
      {rental.status !== 'under_review' && rental.status !== 'completed' && (
        <Notice>لم يُرسل هذا الملف للمراجعة بعد.</Notice>
      )}
    </>
  );
}

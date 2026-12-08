import type { DepositBreakdown } from '../domain/deposit';
import { formatAmount } from '../domain/status';
import type { ReviewDecision } from '../domain/types';

interface Props {
  breakdown: DepositBreakdown;
  claimAmount?: number;
  decision?: ReviewDecision | null;
}

export function MoneyBreakdown({ breakdown, claimAmount = 0, decision }: Props) {
  const excess = claimAmount - breakdown.heldAmount;
  return (
    <section className="money" aria-label="تفصيل الوديعة">
      <div className="money__total">
        <span>الوديعة</span>
        <strong data-testid="money-deposit">{formatAmount(breakdown.deposit)}</strong>
      </div>

      <div className="money__block money__block--agreed" data-testid="money-agreed">
        <span className="money__label">
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <circle cx="10" cy="10" r="7" fill="currentColor" />
          </svg>
          رسوم متفق عليها
        </span>
        <span className="money__amount">{formatAmount(breakdown.agreedCharges)}</span>
        <span className="money__note">رسوم التأخير وفرق الوقود حسب شروط العقد.</span>
      </div>

      <div className="money__block money__block--refund" data-testid="money-refund">
        <span className="money__label">
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M4 10.5 8 14.5 16 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          مبلغ معاد مباشرة
        </span>
        <span className="money__amount">{formatAmount(breakdown.immediateRefund)}</span>
        <span className="money__note">يُعاد للمستأجر دون انتظار المراجعة.</span>
      </div>

      <div className="money__block money__block--held" data-testid="money-held">
        <span className="money__label">
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M10 2 18 10 10 18 2 10Z" fill="currentColor" />
          </svg>
          مبلغ قيد المراجعة
        </span>
        <span className="money__amount">{formatAmount(breakdown.heldAmount)}</span>
        <span className="money__note">محجوز مؤقتًا إلى أن يتخذ المراجع البشري قراره.</span>
        {excess > 0 && (
          <span className="money__note">
            جزء المطالبة الذي يتجاوز المتاح من الوديعة ({formatAmount(excess)}) لا يُحتجز من الوديعة.
          </span>
        )}
      </div>

      {breakdown.receivableFromRenter > 0 && (
        <div className="money__block money__block--receivable" data-testid="money-receivable">
          <span className="money__label">مبلغ مستحق على المستأجر</span>
          <span className="money__amount">{formatAmount(breakdown.receivableFromRenter)}</span>
          <span className="money__note">للعلم فقط. لا يُخصم تلقائيًا من أي حساب.</span>
        </div>
      )}

      {decision && (
        <div className="money__block money__block--final" data-testid="money-final">
          <span className="money__label">إجمالي المبلغ المعاد للمستأجر</span>
          <span className="money__amount" data-testid="money-final-total">
            {formatAmount(decision.totalRefund)}
          </span>
          <span className="money__note">
            المبلغ الذي سيعاد بعد القرار: {formatAmount(decision.refundedAfterReview)} (إضافة إلى المبلغ المعاد مباشرة).
          </span>
        </div>
      )}
    </section>
  );
}

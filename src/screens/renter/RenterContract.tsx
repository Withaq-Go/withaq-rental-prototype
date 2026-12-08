import { useState } from 'react';
import { Button } from '../../components/Button';
import { InspectionSummary } from '../../components/InspectionSummary';
import { Notice } from '../../components/Notice';
import { RENTER_FILE_ID } from '../../data/seed';
import { formatAmount, formatDateTime, GUARANTEE_LABELS } from '../../domain/status';
import type { RentalFile } from '../../domain/types';
import { useRental, useStore } from '../../state/store';

export function ContractRows({ rental }: { rental: RentalFile }) {
  const t = rental.terms;
  return (
    <dl className="rows">
      <div className="row">
        <dt>قيمة الإيجار</dt>
        <dd>{formatAmount(t.rent)}</dd>
      </div>
      <div className="row">
        <dt>مدة الإيجار</dt>
        <dd>{t.durationDays} أيام</dd>
      </div>
      <div className="row">
        <dt>الوديعة</dt>
        <dd>{formatAmount(t.deposit)}</dd>
      </div>
      <div className="row">
        <dt>نوع الضمان</dt>
        <dd>{GUARANTEE_LABELS[t.guaranteeType]}</dd>
      </div>
      <div className="row">
        <dt>رسوم التأخير</dt>
        <dd>{formatAmount(t.lateFeePerDay)} عن كل يوم تأخير</dd>
      </div>
      <div className="row">
        <dt>الوقود</dt>
        <dd>تُعاد السيارة بمستوى الاستلام، ويُحتسب الفرق يدويًا عند الإرجاع</dd>
      </div>
      <div className="row">
        <dt>التغطية التأمينية</dt>
        <dd>تغطية أساسية - محاكاة فقط، دون جهة تأمين حقيقية</dd>
      </div>
      <div className="row">
        <dt>شرط القيادة</dt>
        <dd>{t.licenseRequired ? 'شهادة قيادة سارية' : 'غير مطلوب'}</dd>
      </div>
    </dl>
  );
}

export function RenterContract() {
  const rental = useRental(RENTER_FILE_ID);
  const { dispatch } = useStore();
  const [agreed, setAgreed] = useState(false);
  if (!rental) return <Notice tone="warning">الملف غير موجود.</Notice>;

  return (
    <>
      <div className="screen-title">
        <h1>العقد</h1>
        <p>ملف {rental.id} - {rental.car}</p>
      </div>

      <section className="card" aria-labelledby="terms-title">
        <h2 id="terms-title" className="card__title">
          شروط التأجير
        </h2>
        <ContractRows rental={rental} />
      </section>

      {rental.contractAccepted ? (
        <Notice tone="success" title="تمت الموافقة على العقد">
          {rental.contractAcceptedAt && `وقت الموافقة: ${formatDateTime(rental.contractAcceptedAt)}`}
        </Notice>
      ) : (
        <section className="card" aria-label="الموافقة على العقد">
          <label className="check">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            قرأت الشروط ووافقت
          </label>
          <Button disabled={!agreed} onClick={() => dispatch({ type: 'ACCEPT_CONTRACT', rentalId: rental.id })}>
            موافقة
          </Button>
        </section>
      )}

      <h2 className="section-title">ملخص أدلة الاستلام</h2>
      <InspectionSummary stage="pickup" record={rental.pickup} showMedia={false} />
    </>
  );
}

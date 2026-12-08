import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../components/Button';
import { ClaimCard, DecisionCard, ResponseCard } from '../../components/CaseCards';
import { MediaPlaceholder } from '../../components/MediaPlaceholder';
import { MoneyBreakdown } from '../../components/MoneyBreakdown';
import { Notice } from '../../components/Notice';
import { StatusBadge } from '../../components/StatusBadge';
import { breakdownOf, formatAmount, GUARANTEE_LABELS, lateFeeOf } from '../../domain/status';
import type { GuaranteeType, RentalFile } from '../../domain/types';
import { useRental, useStore } from '../../state/store';

const WHOLE = /^\d+$/;
const GUARANTEES: GuaranteeType[] = ['cash', 'guarantor', 'bond'];

function SettlementList() {
  const { state } = useStore();
  const eligible = state.rentals.filter((r) => r.pickup.approved);
  return (
    <>
      <div className="screen-title">
        <h1>التسوية</h1>
        <p>اختر ملفًا لعرض تسوية الوديعة</p>
      </div>
      {eligible.length === 0 ? (
        <Notice>لا توجد ملفات جاهزة للتسوية.</Notice>
      ) : (
        <ul className="stack">
          {eligible.map((r) => (
            <li key={r.id} className="card">
              <div className="card__head">
                <h2 className="card__title">{r.id}</h2>
                <StatusBadge status={r.status} />
              </div>
              <p className="muted">{r.returnRecord.approved ? 'محضر الإرجاع معتمد' : 'بانتظار فحص الإرجاع'}</p>
              <Link className="btn btn--primary" to={`/office/settlement/${r.id}`}>
                فتح التسوية
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ClaimForm({ rental }: { rental: RentalFile }) {
  const { dispatch } = useStore();
  const [amount, setAmount] = useState(rental.claim ? String(rental.claim.amount) : '');
  const [description, setDescription] = useState(rental.claim?.description ?? '');
  const [expertNote, setExpertNote] = useState(rental.claim?.expertNote ?? 'تقرير خبير - محاكاة');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const submit = () => {
    if (!WHOLE.test(amount) || Number(amount) <= 0) return setError('أدخل مبلغ المطالبة بالأرقام، وأكبر من صفر.');
    if (!description.trim()) return setError('وصف الضرر مطلوب.');
    dispatch({ type: 'OPEN_CLAIM', rentalId: rental.id, amount: Number(amount), description, expertNote });
    setError(null);
    setSaved(true);
  };

  return (
    <section className="card card--warning" aria-labelledby="claim-form-title">
      <h2 id="claim-form-title" className="card__title">
        {rental.claim ? 'تعديل مطالبة الأضرار' : 'فتح مطالبة أضرار'}
      </h2>
      <div className="field">
        <label className="field__label" htmlFor="claim-amount">
          مبلغ المطالبة (وحدة)
        </label>
        <input
          id="claim-amount"
          className="input"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value.trim());
            setSaved(false);
          }}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="claim-desc">
          وصف الضرر
        </label>
        <textarea
          id="claim-desc"
          className="input"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            setSaved(false);
          }}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="claim-expert">
          ملاحظة الخبير (نص تجريبي)
        </label>
        <textarea
          id="claim-expert"
          className="input"
          value={expertNote}
          onChange={(e) => {
            setExpertNote(e.target.value);
            setSaved(false);
          }}
        />
      </div>
      <MediaPlaceholder kind="photo" caption="تقرير خبير - محاكاة" />
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      {saved && rental.claim && <Notice tone="success">سُجّلت المطالبة في الملف.</Notice>}
      <Button variant="important" onClick={submit}>
        {rental.claim ? 'تحديث المطالبة' : 'فتح مطالبة أضرار'}
      </Button>
    </section>
  );
}

function OfficeReply({ rental }: { rental: RentalFile }) {
  const { dispatch } = useStore();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <section className="card" aria-label="رد المكتب">
      <div className="field">
        <label className="field__label" htmlFor="office-reply">
          رد المكتب على رد المستأجر
        </label>
        <textarea id="office-reply" className="input" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      <Button
        onClick={() => {
          if (!text.trim()) return setError('اكتب رد المكتب قبل الإرسال.');
          dispatch({ type: 'OFFICE_RESPOND', rentalId: rental.id, text });
          setError(null);
        }}
      >
        إرسال رد المكتب
      </Button>
    </section>
  );
}

export function OfficeSettlement() {
  const { id } = useParams();
  const rental = useRental(id);
  const { dispatch } = useStore();
  if (!id) return <SettlementList />;
  if (!rental) return <Notice tone="warning">الملف غير موجود.</Notice>;

  const header = (
    <>
      <div className="screen-title">
        <h1>تسوية الوديعة</h1>
        <p>
          ملف {rental.id} - {rental.renterName}
        </p>
      </div>
      <div className="badges">
        <StatusBadge status={rental.status} />
        {rental.insuranceReferred && <span className="badge badge--new">محال للتأمين - محاكاة</span>}
      </div>
    </>
  );

  if (!rental.returnRecord.approved) {
    return (
      <>
        {header}
        <Notice>أكمل فحص الإرجاع واعتمد المحضر قبل التسوية.</Notice>
        {rental.pickup.approved && rental.status === 'in_progress' && (
          <ButtonLink to={`/office/rentals/${rental.id}/return`}>فحص الإرجاع</ButtonLink>
        )}
      </>
    );
  }

  const b = breakdownOf(rental);
  const editable = rental.status === 'in_progress';
  const lateFee = lateFeeOf(rental);

  return (
    <>
      {header}

      <section className="card" aria-labelledby="charges-title">
        <h2 id="charges-title" className="card__title">
          الرسوم المتفق عليها
        </h2>
        <dl className="rows">
          <div className="row">
            <dt>رسوم التأخير ({rental.returnRecord.lateDays} يوم)</dt>
            <dd>{formatAmount(lateFee)}</dd>
          </div>
          <div className="row">
            <dt>فرق الوقود</dt>
            <dd>{formatAmount(rental.returnRecord.fuelDifference)}</dd>
          </div>
          <div className="row">
            <dt>المجموع</dt>
            <dd>{formatAmount(b.agreedCharges)}</dd>
          </div>
        </dl>
      </section>

      {editable ? <ClaimForm rental={rental} /> : rental.claim && <ClaimCard claim={rental.claim} />}

      <fieldset className="card choice-list" aria-describedby="guarantee-note">
        <legend className="card__title">نوع الضمان</legend>
        {GUARANTEES.map((g) => {
          const active = g === 'cash';
          return (
            <label key={g} className={`check${active ? '' : ' check--disabled'}`}>
              <input type="radio" name="guarantee" value={g} checked={rental.terms.guaranteeType === g} disabled={!active} readOnly />
              {GUARANTEE_LABELS[g]}
              {!active && ' (للعرض فقط)'}
            </label>
          );
        })}
        <div id="guarantee-note">
          <Notice tone="warning">الكفيل والسند: تحتاج مراجعة قانونية قبل الاستخدام.</Notice>
        </div>
      </fieldset>

      <section className="stack" aria-labelledby="preview-title">
        <h2 id="preview-title" className="section-title">
          {editable ? 'معاينة تفصيل الوديعة' : 'تفصيل الوديعة'}
        </h2>
        <MoneyBreakdown breakdown={b} claimAmount={rental.claim?.amount ?? 0} decision={rental.decision} />
      </section>

      {rental.claim && !rental.insuranceReferred && rental.status !== 'completed' && (
        <Button variant="secondary" onClick={() => dispatch({ type: 'REFER_INSURANCE', rentalId: rental.id })}>
          إحالة للتأمين - محاكاة
        </Button>
      )}
      {rental.insuranceReferred && <Notice tone="demo">إحالة للتأمين - محاكاة: تغيّرت الحالة فقط، ولم يُرسل أي شيء لأي جهة.</Notice>}

      {editable &&
        (rental.claim ? (
          <Button onClick={() => dispatch({ type: 'SUBMIT_TO_REVIEWER', rentalId: rental.id })}>إرسال الملف للمراجع البشري</Button>
        ) : (
          <Notice>لإرسال الملف للمراجع البشري يلزم فتح مطالبة أضرار.</Notice>
        ))}

      {!editable && (
        <>
          {rental.status === 'under_review' && (
            <Notice title="الملف قيد المراجعة">لا يتخذ النظام أي قرار تلقائي. القرار للمراجع البشري فقط.</Notice>
          )}
          <ResponseCard title="رد المستأجر" response={rental.renterResponse} />
          {rental.officeResponse ? (
            <ResponseCard title="رد المكتب" response={rental.officeResponse} />
          ) : rental.status === 'under_review' && rental.renterResponse ? (
            <OfficeReply rental={rental} />
          ) : rental.status === 'under_review' ? (
            <p className="muted">يمكن للمكتب الرد بعد وصول رد المستأجر.</p>
          ) : null}
          {rental.decision && <DecisionCard decision={rental.decision} />}
        </>
      )}
    </>
  );
}

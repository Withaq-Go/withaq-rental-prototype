import { useState } from 'react';
import { FUEL_LABELS, FUEL_ORDER, formatAmount, formatDateTime } from '../domain/status';
import type { FuelLevel, InspectionPatch, RentalFile } from '../domain/types';
import { missingInspectionFields, useStore } from '../state/store';
import { Button, ButtonLink } from './Button';
import { ChecklistStep } from './ChecklistStep';
import { InspectionSummary } from './InspectionSummary';
import { MediaPlaceholder } from './MediaPlaceholder';
import { Notice } from './Notice';

type Stage = 'pickup' | 'return';
type StepId = 'video' | 'inFrame' | 'odometer' | 'fuel' | 'damage' | 'drive' | 'license' | 'lateDays' | 'fuelDiff' | 'approve';

const STEPS: Record<Stage, StepId[]> = {
  pickup: ['video', 'inFrame', 'odometer', 'fuel', 'damage', 'drive', 'license', 'approve'],
  return: ['video', 'inFrame', 'odometer', 'fuel', 'damage', 'lateDays', 'fuelDiff', 'approve'],
};

const TITLES: Record<StepId, string> = {
  video: 'تصوير السيارة بالفيديو',
  inFrame: 'ظهور المستأجر في الإطار',
  odometer: 'قراءة العداد',
  fuel: 'مستوى الوقود',
  damage: 'ملاحظات الأضرار',
  drive: 'تجربة قيادة قصيرة',
  license: 'التحقق من شهادة القيادة',
  lateDays: 'أيام التأخير',
  fuelDiff: 'فرق الوقود',
  approve: 'اعتماد المحضر',
};

const WHOLE = /^\d+$/;

export function InspectionWizard({ rental, stage }: { rental: RentalFile; stage: Stage }) {
  const { dispatch } = useStore();
  const isPickup = stage === 'pickup';
  const rec = isPickup ? rental.pickup : rental.returnRecord;
  const stageName = isPickup ? 'محضر الاستلام' : 'محضر الإرجاع';
  const closed = rental.status === 'under_review' || rental.status === 'completed';
  const steps = STEPS[stage];

  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [justApproved, setJustApproved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editReason, setEditReason] = useState('');
  const [draft, setDraft] = useState(() => ({
    videoCaptured: rec.videoCaptured,
    renterInFrame: rec.renterInFrame,
    odometer: rec.odometer !== null ? String(rec.odometer) : '',
    fuel: rec.fuel as FuelLevel | null,
    damageNote: rec.damageNote,
    driveNote: rec.driveNote || (isPickup ? 'مسافة قصيرة - محاكاة' : ''),
    licenseVerified: rec.licenseVerified,
    lateDays: rental.returnRecord.lateDays ? String(rental.returnRecord.lateDays) : '',
    fuelDifference: rental.returnRecord.fuelDifference ? String(rental.returnRecord.fuelDifference) : '',
  }));

  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setError(null);
  };

  const record = (patch: InspectionPatch) =>
    dispatch({ type: isPickup ? 'RECORD_PICKUP_STEP' : 'RECORD_RETURN_STEP', rentalId: rental.id, patch });

  if (!isPickup && !rental.pickup.approved) {
    return <Notice tone="warning">لا يمكن بدء فحص الإرجاع قبل اعتماد محضر الاستلام.</Notice>;
  }

  if (rec.approved) {
    return (
      <>
        {justApproved && (
          <Notice tone="success" title={`تم اعتماد ${stageName} وإقفاله`}>
            سُجّل الاعتماد في سجل الأحداث. أي تعديل لاحق يحتاج إلى سبب ويُسجّل.
          </Notice>
        )}
        <Notice title="المحضر مقفل">
          {rec.approvedAt && `اعتُمد في ${formatDateTime(rec.approvedAt)}. `}لا يمكن تعديل الحقول إلا عبر «تعديل بعد الاعتماد».
        </Notice>
        <InspectionSummary stage={stage} record={rec} lateFeePerDay={rental.terms.lateFeePerDay} />
        {!isPickup && <ButtonLink to={`/office/settlement/${rental.id}`}>الانتقال إلى التسوية</ButtonLink>}
        {isPickup && (
          <ButtonLink to="/office/rentals" variant="secondary">
            العودة إلى الملفات
          </ButtonLink>
        )}
        {closed ? (
          <Notice>لا يمكن تعديل المحضر بعد إرسال الملف للمراجع البشري.</Notice>
        ) : editing ? (
          <section className="card card--warning" aria-label="تعديل بعد الاعتماد">
            <div className="field">
              <label className="field__label" htmlFor="edit-reason">
                سبب التعديل بعد الاعتماد
              </label>
              <textarea id="edit-reason" className="input" value={editReason} onChange={(e) => setEditReason(e.target.value)} />
              <span className="field__hint">سيُفتح المحضر للتعديل ويُوسم بـ«معدّل بعد الاعتماد» ثم يحتاج إلى اعتماد جديد.</span>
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
                  if (!editReason.trim()) {
                    setError('سبب التعديل مطلوب.');
                    return;
                  }
                  dispatch({ type: 'EDIT_AFTER_APPROVAL', rentalId: rental.id, record: stage, reason: editReason });
                  setEditing(false);
                  setEditReason('');
                  setJustApproved(false);
                  setIndex(0);
                  setError(null);
                }}
              >
                تأكيد فتح المحضر للتعديل
              </Button>
              <Button variant="secondary" onClick={() => setEditing(false)}>
                إلغاء
              </Button>
            </div>
          </section>
        ) : (
          <Button variant="secondary" onClick={() => setEditing(true)}>
            تعديل بعد الاعتماد
          </Button>
        )}
      </>
    );
  }

  if (closed) {
    return <Notice>الملف قيد المراجعة أو مكتمل، ولا يمكن تسجيل خطوات جديدة.</Notice>;
  }

  const stepId = steps[index];
  const goNext = () => {
    setError(null);
    setIndex((i) => Math.min(i + 1, steps.length - 1));
  };
  const goBack = index > 0 ? () => { setError(null); setIndex((i) => i - 1); } : undefined;

  const charges = (lateDays: number, fuelDifference: number) =>
    dispatch({ type: 'SET_RETURN_CHARGES', rentalId: rental.id, lateDays, fuelDifference });

  const handleNext = () => {
    switch (stepId) {
      case 'video':
        if (!draft.videoCaptured) return setError('سجّل فيديو السيارة (محاكاة) أولًا.');
        record({ videoCaptured: true });
        return goNext();
      case 'inFrame':
        if (!draft.renterInFrame) return setError('يجب تأكيد ظهور المستأجر في الإطار.');
        record({ renterInFrame: true });
        return goNext();
      case 'odometer': {
        if (!WHOLE.test(draft.odometer)) return setError('أدخل قراءة العداد بالأرقام فقط.');
        const value = Number(draft.odometer);
        const min = rental.pickup.odometer ?? 0;
        if (!isPickup && value < min) return setError(`قراءة الإرجاع لا يمكن أن تقل عن قراءة الاستلام (${min} كم).`);
        record({ odometer: value });
        return goNext();
      }
      case 'fuel':
        if (!draft.fuel) return setError('اختر مستوى الوقود.');
        record({ fuel: draft.fuel });
        return goNext();
      case 'damage':
        record({ damageNote: draft.damageNote.trim() });
        return goNext();
      case 'drive':
        record({ driveNote: draft.driveNote.trim() });
        return goNext();
      case 'license':
        if (rental.terms.licenseRequired && !draft.licenseVerified) return setError('يجب التحقق من شهادة القيادة.');
        record({ licenseVerified: draft.licenseVerified });
        return goNext();
      case 'lateDays':
        if (!WHOLE.test(draft.lateDays)) return setError('أدخل عدد أيام التأخير بالأرقام (صفر إن لم يوجد تأخير).');
        charges(Number(draft.lateDays), rental.returnRecord.fuelDifference);
        return goNext();
      case 'fuelDiff':
        if (!WHOLE.test(draft.fuelDifference)) return setError('أدخل فرق الوقود بالأرقام (صفر إن لم يوجد فرق).');
        charges(rental.returnRecord.lateDays, Number(draft.fuelDifference));
        return goNext();
      case 'approve':
        return;
    }
  };

  const missing = missingInspectionFields(rec, isPickup && rental.terms.licenseRequired);

  return (
    <>
      {rec.editedAfterApproval && (
        <Notice tone="warning" title="معدّل بعد الاعتماد">
          السبب: {rec.editReason}
        </Notice>
      )}
      <ChecklistStep
        step={index + 1}
        total={steps.length}
        title={TITLES[stepId]}
        onBack={goBack}
        onNext={stepId === 'approve' ? undefined : handleNext}
        error={error}
      >
        {stepId === 'video' && (
          <>
            <MediaPlaceholder
              kind="video"
              captured={draft.videoCaptured}
              caption={isPickup ? 'فيديو الاستلام - محاكاة' : 'فيديو الإرجاع - محاكاة'}
            />
            <Button variant="secondary" aria-pressed={draft.videoCaptured} onClick={() => set('videoCaptured', true)}>
              {draft.videoCaptured ? 'تم تسجيل الفيديو (محاكاة)' : 'تسجيل الفيديو (محاكاة)'}
            </Button>
            <p className="muted">لا تُستخدم الكاميرا فعليًا. هذا تسجيل محاكاة فقط.</p>
          </>
        )}

        {stepId === 'inFrame' && (
          <label className="check">
            <input type="checkbox" checked={draft.renterInFrame} onChange={(e) => set('renterInFrame', e.target.checked)} />
            المستأجر ظاهر في إطار الفيديو
          </label>
        )}

        {stepId === 'odometer' && (
          <div className="field">
            <label className="field__label" htmlFor="odometer">
              قراءة العداد (كم)
            </label>
            <input
              id="odometer"
              className="input"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              value={draft.odometer}
              aria-invalid={error ? true : undefined}
              onChange={(e) => set('odometer', e.target.value.trim())}
            />
            {!isPickup && <span className="field__hint">قراءة الاستلام: {rental.pickup.odometer} كم</span>}
          </div>
        )}

        {stepId === 'fuel' && (
          <fieldset className="choice-list">
            <legend className="field__label">اختر مستوى الوقود الحالي</legend>
            {FUEL_ORDER.map((level) => (
              <label key={level} className="check">
                <input type="radio" name="fuel" value={level} checked={draft.fuel === level} onChange={() => set('fuel', level)} />
                {FUEL_LABELS[level]}
              </label>
            ))}
            {!isPickup && rental.pickup.fuel && (
              <span className="field__hint">مستوى الاستلام: {FUEL_LABELS[rental.pickup.fuel]}</span>
            )}
          </fieldset>
        )}

        {stepId === 'damage' && (
          <>
            <div className="field">
              <label className="field__label" htmlFor="damage">
                {isPickup ? 'ملاحظات الأضرار السابقة' : 'ملاحظات الأضرار الجديدة'}
              </label>
              <textarea id="damage" className="input" value={draft.damageNote} onChange={(e) => set('damageNote', e.target.value)} />
              <span className="field__hint">اتركه فارغًا إن لم توجد أضرار.</span>
            </div>
            <MediaPlaceholder kind="photo" caption="صورة تجريبية للأضرار" />
          </>
        )}

        {stepId === 'drive' && (
          <div className="field">
            <label className="field__label" htmlFor="drive">
              ملاحظة التجربة القصيرة (محاكاة)
            </label>
            <textarea id="drive" className="input" value={draft.driveNote} onChange={(e) => set('driveNote', e.target.value)} />
          </div>
        )}

        {stepId === 'license' && (
          <label className="check">
            <input type="checkbox" checked={draft.licenseVerified} onChange={(e) => set('licenseVerified', e.target.checked)} />
            شهادة القيادة سارية
          </label>
        )}

        {stepId === 'lateDays' && (
          <div className="field">
            <label className="field__label" htmlFor="late-days">
              عدد أيام التأخير
            </label>
            <input
              id="late-days"
              className="input"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              value={draft.lateDays}
              aria-invalid={error ? true : undefined}
              onChange={(e) => set('lateDays', e.target.value.trim())}
            />
            <span className="field__hint">
              موعد الإرجاع المتفق عليه: {formatDateTime(rental.dueAt)}. رسوم التأخير {formatAmount(rental.terms.lateFeePerDay)} لكل يوم.
            </span>
            {WHOLE.test(draft.lateDays) && (
              <span className="field__hint">رسوم التأخير: {formatAmount(Number(draft.lateDays) * rental.terms.lateFeePerDay)}</span>
            )}
          </div>
        )}

        {stepId === 'fuelDiff' && (
          <div className="field">
            <label className="field__label" htmlFor="fuel-diff">
              فرق الوقود (وحدة)
            </label>
            <input
              id="fuel-diff"
              className="input"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              value={draft.fuelDifference}
              aria-invalid={error ? true : undefined}
              onChange={(e) => set('fuelDifference', e.target.value.trim())}
            />
            <span className="field__hint">يُدخل يدويًا حسب الفرق بين مستوى الاستلام ومستوى الإرجاع.</span>
          </div>
        )}

        {stepId === 'approve' && (
          <>
            <InspectionSummary stage={stage} record={rec} lateFeePerDay={rental.terms.lateFeePerDay} showMedia={false} />
            {missing.length > 0 ? (
              <Notice tone="warning" title="خطوات ناقصة">
                {missing.join('، ')}
              </Notice>
            ) : (
              <Notice>بعد الاعتماد يُقفل المحضر ويُسجّل في سجل الأحداث.</Notice>
            )}
            <Button
              disabled={missing.length > 0}
              onClick={() => {
                dispatch({ type: isPickup ? 'APPROVE_PICKUP' : 'COMPLETE_RETURN', rentalId: rental.id });
                setJustApproved(true);
              }}
            >
              {isPickup ? 'اعتماد محضر الاستلام' : 'اعتماد محضر الإرجاع'}
            </Button>
          </>
        )}
      </ChecklistStep>
    </>
  );
}

import { FUEL_LABELS, formatAmount, formatDateTime } from '../domain/status';
import type { InspectionRecord, ReturnRecord } from '../domain/types';
import { MediaPlaceholder } from './MediaPlaceholder';
import { ApprovalBadge, EditedBadge } from './StatusBadge';

interface Props {
  stage: 'pickup' | 'return';
  record: InspectionRecord | ReturnRecord;
  lateFeePerDay?: number;
  showMedia?: boolean;
}

const yesNo = (value: boolean, yes: string, no: string) => (value ? yes : no);

export function InspectionSummary({ stage, record, lateFeePerDay = 0, showMedia = true }: Props) {
  const isPickup = stage === 'pickup';
  const title = isPickup ? 'محضر الاستلام' : 'محضر الإرجاع';
  const ret = !isPickup ? (record as ReturnRecord) : null;

  return (
    <section className="card" aria-label={title}>
      <div className="card__head">
        <h3 className="card__title">{title}</h3>
        <div className="badges">
          <ApprovalBadge approved={record.approved} />
          {record.editedAfterApproval && <EditedBadge />}
        </div>
      </div>
      {record.editedAfterApproval && record.editReason && <p className="muted">سبب التعديل: {record.editReason}</p>}
      {showMedia && (
        <MediaPlaceholder
          kind="video"
          captured={record.videoCaptured}
          caption={isPickup ? 'فيديو الاستلام - محاكاة' : 'فيديو الإرجاع - محاكاة'}
        />
      )}
      <dl className="rows">
        <div className="row">
          <dt>ظهور المستأجر في الإطار</dt>
          <dd>{yesNo(record.renterInFrame, 'مؤكد', 'غير مؤكد')}</dd>
        </div>
        <div className="row">
          <dt>قراءة العداد</dt>
          <dd>{record.odometer !== null ? `${record.odometer} كم` : 'لم تُسجّل'}</dd>
        </div>
        <div className="row">
          <dt>مستوى الوقود</dt>
          <dd>{record.fuel ? FUEL_LABELS[record.fuel] : 'لم يُسجّل'}</dd>
        </div>
        <div className="row">
          <dt>{isPickup ? 'أضرار سابقة' : 'أضرار جديدة'}</dt>
          <dd>{record.damageNote || 'لا توجد ملاحظات'}</dd>
        </div>
        {isPickup && (
          <>
            <div className="row">
              <dt>تجربة قصيرة</dt>
              <dd>{record.driveNote || 'لم تُسجّل'}</dd>
            </div>
            <div className="row">
              <dt>شهادة القيادة سارية</dt>
              <dd>{yesNo(record.licenseVerified, 'تم التحقق', 'لم يتم التحقق')}</dd>
            </div>
          </>
        )}
        {ret && (
          <>
            <div className="row">
              <dt>أيام التأخير</dt>
              <dd>
                {ret.lateDays} ({formatAmount(ret.lateDays * lateFeePerDay)})
              </dd>
            </div>
            <div className="row">
              <dt>فرق الوقود</dt>
              <dd>{formatAmount(ret.fuelDifference)}</dd>
            </div>
          </>
        )}
        {record.approvedAt && record.approved && (
          <div className="row">
            <dt>وقت الاعتماد</dt>
            <dd>{formatDateTime(record.approvedAt)}</dd>
          </div>
        )}
      </dl>
      {showMedia && record.damageNote && (
        <MediaPlaceholder kind="photo" caption={isPickup ? 'صورة الضرر السابق' : 'صورة الضرر عند الإرجاع'} />
      )}
    </section>
  );
}

import { InspectionSummary } from '../../components/InspectionSummary';
import { Notice } from '../../components/Notice';
import { RENTER_FILE_ID } from '../../data/seed';
import { useRental } from '../../state/store';

export function RenterPickup() {
  const rental = useRental(RENTER_FILE_ID);
  if (!rental) return <Notice tone="warning">الملف غير موجود.</Notice>;

  return (
    <>
      <div className="screen-title">
        <h1>محضر الاستلام</h1>
        <p>للاطلاع فقط. لا يمكن تعديل المحضر من بوابة المستأجر.</p>
      </div>
      <Notice tone="demo">سجل أدلة - للمراجعة فقط. جميع الوسائط صور ومقاطع محاكاة.</Notice>
      <InspectionSummary stage="pickup" record={rental.pickup} />
      {rental.returnRecord.approved && (
        <InspectionSummary stage="return" record={rental.returnRecord} lateFeePerDay={rental.terms.lateFeePerDay} />
      )}
    </>
  );
}

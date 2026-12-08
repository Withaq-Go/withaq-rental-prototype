import { useParams } from 'react-router-dom';
import { InspectionWizard } from '../../components/InspectionWizard';
import { Notice } from '../../components/Notice';
import { StatusBadge } from '../../components/StatusBadge';
import { useRental } from '../../state/store';

export function OfficePickupInspection() {
  const { id } = useParams();
  const rental = useRental(id);
  if (!rental) return <Notice tone="warning">الملف غير موجود.</Notice>;

  return (
    <>
      <div className="screen-title">
        <h1>فحص الاستلام</h1>
        <p>
          ملف {rental.id} - {rental.car}
        </p>
      </div>
      <div className="badges">
        <StatusBadge status={rental.status} />
      </div>
      <InspectionWizard key={`${rental.id}-pickup`} rental={rental} stage="pickup" />
    </>
  );
}
